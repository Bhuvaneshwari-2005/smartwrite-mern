import fs from 'fs';
import fsPromises from 'fs/promises';
import path from 'path';
import mongoose from 'mongoose';
import Conversion, {
  CONVERSION_TYPES,
  INK_COLOR_KEYS,
  PAPER_STYLE_KEYS,
} from '../models/Conversion.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { extractTextWithOCR } from '../services/ocrService.js';
import { extractTextFromDocument } from '../services/textExtractService.js';
import {
  generateHandwritingPdf,
  getAvailableFonts,
  HANDWRITING_FONTS,
  INK_COLORS,
  OUTPUTS_DIR,
  PAPER_STYLES,
} from '../services/pdfService.js';
import { generateDocxBuffer } from '../services/docxService.js';

function validateObjectId(id) {
  if (typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid conversion ID.', 400);
  }
}

function validateOptionalStringField(body, field, maxLength) {
  if (!Object.prototype.hasOwnProperty.call(body, field)) return;
  const value = body[field];
  if (value !== null && typeof value !== 'string') {
    throw new AppError(`${field} must be a string.`, 400);
  }
  if (typeof value === 'string' && value.trim().length > maxLength) {
    throw new AppError(`${field} cannot exceed ${maxLength} characters.`, 400);
  }
}

async function safeUnlink(filePath) {
  if (!filePath) return;
  try {
    await fsPromises.unlink(filePath);
  } catch {
    // Ignore cleanup errors for already-removed temp files
  }
}

export const getStudioOptions = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    fonts: getAvailableFonts(),
    inkColors: Object.entries(INK_COLORS).map(([key, val]) => ({
      key,
      label: val.label,
      hex: val.hex,
    })),
    paperStyles: Object.entries(PAPER_STYLES).map(([key, val]) => ({
      key,
      label: val.label,
    })),
  });
});

export const runOcr = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please upload an image file (.png, .jpg, .jpeg, .webp).', 400);
  }

  try {
    const { text, confidence, engine } = await extractTextWithOCR(req.file.path);

    const conversion = await Conversion.create({
      type: 'handwriting_to_digital',
      text,
      sourceFilename: req.file.originalname,
      meta: {
        ...(confidence !== null ? { confidence } : {}),
        ...(engine ? { engine } : {}),
      },
    });

    res.status(201).json({
      success: true,
      text,
      confidence,
      engine,
      filename: req.file.originalname,
      conversion,
    });
  } finally {
    await safeUnlink(req.file.path);
  }
});

export const extractDocumentText = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please upload a .txt or .pdf document.', 400);
  }

  try {
    const text = await extractTextFromDocument(req.file.path, req.file.originalname);
    res.json({
      success: true,
      text,
      filename: req.file.originalname,
    });
  } finally {
    await safeUnlink(req.file.path);
  }
});

export const createHandwritingPdf = asyncHandler(async (req, res) => {
  const {
    text = '',
    font = 'Caveat',
    fontSize = 34,
    inkColor = 'blue',
    paperStyle = 'lined',
  } = req.body || {};

  if (typeof text !== 'string') {
    throw new AppError('Text must be a string.', 400);
  }
  if (!text.trim()) {
    throw new AppError('Text cannot be empty.', 400);
  }
  if (text.trim().length > 100000) {
    throw new AppError('Text exceeds the 100,000 character limit.', 400);
  }
  if (typeof font !== 'string') {
    throw new AppError('Font must be a string.', 400);
  }

  if (!HANDWRITING_FONTS[font]) {
    throw new AppError(`Unsupported font '${font}'.`, 400);
  }
  if (typeof inkColor !== 'string') {
    throw new AppError('Ink color must be a string.', 400);
  }
  if (!INK_COLOR_KEYS.includes(inkColor)) {
    throw new AppError(`Unsupported ink color '${inkColor}'.`, 400);
  }
  if (typeof paperStyle !== 'string') {
    throw new AppError('Paper style must be a string.', 400);
  }
  if (!PAPER_STYLE_KEYS.includes(paperStyle)) {
    throw new AppError(`Unsupported paper style '${paperStyle}'.`, 400);
  }

  if (
    (typeof fontSize !== 'number' && typeof fontSize !== 'string') ||
    (typeof fontSize === 'string' && !fontSize.trim())
  ) {
    throw new AppError('Font size must be between 16 and 64.', 400);
  }
  const parsedSize = Number(fontSize);
  if (!Number.isInteger(parsedSize) || parsedSize < 16 || parsedSize > 64) {
    throw new AppError('Font size must be between 16 and 64.', 400);
  }

  const { pdfFilename, pageCount, pages } = await generateHandwritingPdf({
    text,
    font,
    fontSize: parsedSize,
    inkColor,
    paperStyle,
  });

  const conversion = await Conversion.create({
    type: 'digital_to_handwriting',
    text: text.trim(),
    pdfFilename,
    meta: {
      font,
      fontSize: parsedSize,
      inkColor,
      paperStyle,
      pageCount,
    },
  });

  res.status(201).json({
    success: true,
    pdfFilename,
    pdfUrl: `/api/downloads/${pdfFilename}`,
    pageCount,
    pages,
    conversion,
  });
});

export const exportDocx = asyncHandler(async (req, res) => {
  const { text = '', filename = 'SmartWrite_Extracted_Notes' } = req.body || {};
  if (typeof text !== 'string') {
    throw new AppError('Text must be a string.', 400);
  }
  if (!text.trim()) {
    throw new AppError('No text provided to export.', 400);
  }
  if (text.trim().length > 100000) {
    throw new AppError('Text exceeds the 100,000 character limit.', 400);
  }
  if (typeof filename !== 'string') {
    throw new AppError('Filename must be a string.', 400);
  }
  if (!filename.trim()) {
    throw new AppError('Filename cannot be empty.', 400);
  }
  const { buffer, downloadFilename } = await generateDocxBuffer({ text, filename });

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );
  res.setHeader('Content-Disposition', `attachment; filename="${downloadFilename}"`);
  res.send(buffer);
});

export const downloadPdf = asyncHandler(async (req, res) => {
  const requestedName =
    typeof req.params.filename === 'string' ? req.params.filename.trim() : '';
  const cleanName = path.basename(requestedName);
  if (!cleanName || !cleanName.toLowerCase().endsWith('.pdf')) {
    throw new AppError('Invalid PDF filename.', 400);
  }

  const filePath = path.join(OUTPUTS_DIR, cleanName);
  if (!fs.existsSync(filePath)) {
    throw new AppError('Generated PDF file not found.', 404);
  }

  const disposition = req.query.inline === 'true' ? 'inline' : 'attachment';
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `${disposition}; filename="${cleanName}"`);
  fs.createReadStream(filePath).pipe(res);
});

// ===================== CONVERSION CRUD =====================

export const getConversions = asyncHandler(async (req, res) => {
  const { type, search, limit = '100' } = req.query;
  if (type !== undefined && (typeof type !== 'string' || !['all', ...CONVERSION_TYPES].includes(type))) {
    throw new AppError('Invalid conversion type.', 400);
  }
  if (search !== undefined && typeof search !== 'string') {
    throw new AppError('Search must be a string.', 400);
  }
  if (typeof limit !== 'string' || !/^\d+$/.test(limit.trim())) {
    throw new AppError('Limit must be an integer between 1 and 200.', 400);
  }
  const parsedLimit = Number(limit);
  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 200) {
    throw new AppError('Limit must be an integer between 1 and 200.', 400);
  }

  const filter = {};
  if (type && type !== 'all') {
    filter.type = type;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ text: regex }, { title: regex }, { sourceFilename: regex }];
  }

  const [conversions, total, ocrCount, handwritingCount] = await Promise.all([
    Conversion.find(filter).sort({ isPinned: -1, createdAt: -1 }).limit(parsedLimit),
    Conversion.countDocuments(),
    Conversion.countDocuments({ type: 'handwriting_to_digital' }),
    Conversion.countDocuments({ type: 'digital_to_handwriting' }),
  ]);

  res.json({
    success: true,
    conversions,
    stats: {
      total,
      ocrCount,
      handwritingCount,
    },
  });
});

export const getConversionById = asyncHandler(async (req, res) => {
  validateObjectId(req.params.id);
  const conversion = await Conversion.findById(req.params.id);
  if (!conversion) {
    throw new AppError('Conversion record not found.', 404);
  }
  res.json({ success: true, conversion });
});

export const createConversion = asyncHandler(async (req, res) => {
  const { type, title, text, sourceFilename, pdfFilename, isPinned, meta } = req.body || {};
  if (typeof type !== 'string' || !CONVERSION_TYPES.includes(type)) {
    throw new AppError('Type must be handwriting_to_digital or digital_to_handwriting.', 400);
  }
  if (typeof text !== 'string' || !text.trim()) {
    throw new AppError('Conversion text cannot be empty.', 400);
  }
  if (text.trim().length > 100000) {
    throw new AppError('Text exceeds the 100,000 character limit.', 400);
  }
  if (title !== undefined && typeof title !== 'string') {
    throw new AppError('title must be a string.', 400);
  }
  if (typeof title === 'string' && title.trim().length > 120) {
    throw new AppError('title cannot exceed 120 characters.', 400);
  }
  validateOptionalStringField(req.body || {}, 'sourceFilename', 255);
  validateOptionalStringField(req.body || {}, 'pdfFilename', 255);
  if (isPinned !== undefined && typeof isPinned !== 'boolean') {
    throw new AppError('isPinned must be a boolean.', 400);
  }
  if (meta !== undefined && (meta === null || typeof meta !== 'object' || Array.isArray(meta))) {
    throw new AppError('meta must be an object.', 400);
  }

  const conversion = await Conversion.create({
    type,
    title,
    text,
    sourceFilename,
    pdfFilename,
    isPinned,
    meta,
  });

  res.status(201).json({
    success: true,
    conversion,
  });
});

export const updateConversion = asyncHandler(async (req, res) => {
  validateObjectId(req.params.id);
  const body = req.body || {};
  const allowedUpdates = ['title', 'text', 'isPinned'];
  const unknownUpdates = Object.keys(body).filter((field) => !allowedUpdates.includes(field));
  if (unknownUpdates.length > 0) {
    throw new AppError(`Unsupported update field: ${unknownUpdates[0]}.`, 400);
  }
  const updateFields = allowedUpdates.filter((field) =>
    Object.prototype.hasOwnProperty.call(body, field)
  );
  if (updateFields.length === 0) {
    throw new AppError('Provide at least one allowed field: title, text, or isPinned.', 400);
  }

  if (Object.prototype.hasOwnProperty.call(body, 'title')) {
    if (typeof body.title !== 'string') {
      throw new AppError('title must be a string.', 400);
    }
    if (body.title.trim().length > 120) {
      throw new AppError('title cannot exceed 120 characters.', 400);
    }
  }
  if (Object.prototype.hasOwnProperty.call(body, 'text')) {
    if (typeof body.text !== 'string' || !body.text.trim()) {
      throw new AppError('Conversion text cannot be empty.', 400);
    }
    if (body.text.trim().length > 100000) {
      throw new AppError('Text exceeds the 100,000 character limit.', 400);
    }
  }
  if (Object.prototype.hasOwnProperty.call(body, 'isPinned') && typeof body.isPinned !== 'boolean') {
    throw new AppError('isPinned must be a boolean.', 400);
  }

  const conversion = await Conversion.findById(req.params.id);
  if (!conversion) {
    throw new AppError('Conversion record not found.', 404);
  }

  for (const field of allowedUpdates) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      conversion[field] = body[field];
    }
  }

  await conversion.save();

  res.json({
    success: true,
    conversion,
  });
});

export const deleteConversion = asyncHandler(async (req, res) => {
  validateObjectId(req.params.id);
  const conversion = await Conversion.findByIdAndDelete(req.params.id);
  if (!conversion) {
    throw new AppError('Conversion record not found.', 404);
  }

  if (conversion.pdfFilename) {
    await safeUnlink(path.join(OUTPUTS_DIR, path.basename(conversion.pdfFilename)));
  }

  res.json({
    success: true,
    message: 'Conversion deleted successfully.',
    deletedId: conversion._id,
  });
});

export const clearConversions = asyncHandler(async (_req, res) => {
  const result = await Conversion.deleteMany({});

  try {
    const files = await fsPromises.readdir(OUTPUTS_DIR);
    await Promise.all(
      files
        .filter((f) => f.endsWith('.pdf'))
        .map((f) => safeUnlink(path.join(OUTPUTS_DIR, f)))
    );
  } catch {
    // Ignore directory read errors
  }

  res.json({
    success: true,
    message: 'All conversion history cleared.',
    deletedCount: result.deletedCount,
  });
});

export const getHealth = asyncHandler(async (_req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    success: true,
    status: 'healthy',
    database: dbStates[mongoose.connection.readyState] || 'unknown',
    fonts: getAvailableFonts(),
    uptimeSeconds: Math.round(process.uptime()),
  });
});
