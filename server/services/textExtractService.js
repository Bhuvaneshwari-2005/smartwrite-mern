import fs from 'fs/promises';
import path from 'path';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Extracts plain text from an uploaded .txt or .pdf file.
 */
export async function extractTextFromDocument(filePath, originalName = '') {
  const ext = path.extname(originalName || filePath).toLowerCase();

  if (ext === '.txt') {
    const content = await fs.readFile(filePath, 'utf-8');
    const trimmed = content.trim();
    if (!trimmed) {
      throw new AppError('The uploaded text file is empty.', 422);
    }
    return trimmed;
  }

  if (ext === '.pdf') {
    const buffer = await fs.readFile(filePath);
    const parsed = await pdfParse(buffer);
    const trimmed = (parsed?.text || '').trim();
    if (!trimmed) {
      throw new AppError(
        'Could not extract selectable text from this PDF. If it is a scanned image PDF, please upload an image in OCR Studio.',
        422
      );
    }
    return trimmed;
  }

  throw new AppError('Unsupported document format. Please upload a .txt or .pdf file.', 400);
}
