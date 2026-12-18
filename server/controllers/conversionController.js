import fs from 'fs';
import fsPromises from 'fs/promises';
import path from 'path';
import mongoose from 'mongoose';
import Conversion, { INK_COLOR_KEYS, PAPER_STYLE_KEYS } from '../models/Conversion.js';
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

  if (!text.trim()) {
    throw new AppError('Text cannot be empty.', 400);
  }

  if (!HANDWRITING_FONTS[font]) {
    throw new AppError(`Unsupported font '${font}'.`, 400);
  }
  if (!INK_COLOR_KEYS.includes(inkColor)) {
    throw new AppError(`Unsupported ink color '${inkColor}'.`, 400);
  }
  if (!PAPER_STYLE_KEYS.includes(paperStyle)) {
    throw new AppError(`Unsupported paper style '${paperStyle}'.`, 400);
  }

  const parsedSize = Number(fontSize);
  if (Number.isNaN(parsedSize) || parsedSize < 16 || parsedSize > 64) {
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
  const { buffer, downloadFilename } = await generateDocxBuffer({ text, filename });

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );
  res.setHeader('Content-Disposition', `attachment; filename="${downloadFilename}"`);
  res.send(buffer);
});

export const downloadPdf = asyncHandler(async (req, res) => {
  const cleanName = path.basename(req.params.filename || '');
  if (!cleanName || !cleanName.endsWith('.pdf')) {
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
  const parsedLimit = Math.min(200, Math.max(1, parseInt(limit, 10) || 100));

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
  const conversion = await Conversion.findById(req.params.id);
  if (!conversion) {
    throw new AppError('Conversion record not found.', 404);
  }
  res.json({ success: true, conversion });
});

export const createConversion = asyncHandler(async (req, res) => {
  const { type, title, text, sourceFilename, pdfFilename, isPinned, meta } = req.body || {};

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
  const conversion = await Conversion.findById(req.params.id);
  if (!conversion) {
    throw new AppError('Conversion record not found.', 404);
  }

  const allowedUpdates = ['title', 'text', 'isPinned'];
  for (const field of allowedUpdates) {
    if (req.body && Object.prototype.hasOwnProperty.call(req.body, field)) {
      conversion[field] = req.body[field];
    }
  }

  await conversion.save();

  res.json({
    success: true,
    conversion,
  });
});

export const deleteConversion = asyncHandler(async (req, res) => {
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
