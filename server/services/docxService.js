import { Document, Packer, Paragraph, TextRun } from 'docx';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Generates a formatted Microsoft Word (.docx) buffer from extracted text.
 */
export async function generateDocxBuffer({ text, filename = 'SmartWrite_Extracted_Notes' }) {
  const cleanedText = (text || '').trim();
  if (!cleanedText) {
    throw new AppError('No text provided to export.', 400);
  }

  const wordCount = cleanedText.split(/\s+/).length;
  const formattedDate = new Date().toLocaleString('en-US', {
    dateStyle: 'long',
    timeStyle: 'short',
  });

  const bodyParagraphs = cleanedText.split(/\r?\n/).map(
    (line) =>
      new Paragraph({
        spacing: { after: 120, line: 300 },
        children: [
          new TextRun({
            text: line,
            font: 'Calibri',
            size: 22, // 11pt
            color: '1E293B',
          }),
        ],
      })
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440,
              right: 1440,
              bottom: 1440,
              left: 1440,
            },
          },
        },
        children: [
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: 'SmartWrite Pro — Extracted Notes',
                font: 'Calibri',
                size: 40, // 20pt
                bold: true,
                color: '4F46E5',
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 320 },
            children: [
              new TextRun({
                text: `Extracted on ${formattedDate} • ${cleanedText.length.toLocaleString()} characters • ${wordCount.toLocaleString()} words`,
                font: 'Calibri',
                size: 19, // 9.5pt
                color: '94A3B8',
              }),
            ],
          }),
          ...bodyParagraphs,
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  const safeBase = filename.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 50) || 'SmartWrite_Notes';
  const downloadFilename = `${safeBase}_${Date.now()}.docx`;

  return { buffer, downloadFilename };
}
