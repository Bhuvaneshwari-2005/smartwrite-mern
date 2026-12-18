import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { createWorker, PSM } from 'tesseract.js';
import { AppError } from '../middleware/errorHandler.js';

const MIME_BY_EXT = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

/**
 * Removes watermarks, shadows, and uneven paper lighting via local background subtraction.
 * Weights the red channel higher so blue/dark pen ink stands out against neutral gray watermarks.
 */
async function preprocessHandwritingImage(imagePath) {
  const meta = await sharp(imagePath).metadata();
  const targetWidth = Math.min(2600, Math.max(1600, Math.round((meta.width || 1000) * 2)));

  const { data: srcRaw, info } = await sharp(imagePath)
    .rotate()
    .resize({ width: targetWidth, kernel: sharp.kernel.lanczos3 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const gray = new Uint8Array(width * height);

  if (channels >= 3) {
    for (let i = 0, p = 0; i < gray.length; i++, p += channels) {
      gray[i] = Math.round(0.6 * srcRaw[p] + 0.3 * srcRaw[p + 1] + 0.1 * srcRaw[p + 2]);
    }
  } else {
    for (let i = 0; i < gray.length; i++) {
      gray[i] = srcRaw[i];
    }
  }

  const { data: bgRaw } = await sharp(Buffer.from(gray), {
    raw: { width, height, channels: 1 },
  })
    .toColourspace('b-w')
    .blur(14)
    .raw()
    .toBuffer({ resolveWithObject: true });

  const out = new Uint8Array(width * height);
  for (let i = 0; i < gray.length; i++) {
    const diff = bgRaw[i] - gray[i];
    if (diff <= 10) {
      out[i] = 255;
    } else if (diff >= 32) {
      out[i] = 0;
    } else {
      out[i] = Math.round(255 * (1 - (diff - 10) / 22));
    }
  }

  return sharp(Buffer.from(out), { raw: { width, height, channels: 1 } })
    .toColourspace('b-w')
    .extend({ top: 60, bottom: 60, left: 60, right: 60, background: '#ffffff' })
    .withMetadata({ density: 300 })
    .png()
    .toBuffer();
}

async function runGeminiVisionOcr(imagePath) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  try {
    const ext = path.extname(imagePath).toLowerCase();
    const mimeType = MIME_BY_EXT[ext] || 'image/jpeg';
    const base64Data = (await fs.readFile(imagePath)).toString('base64');

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: 'Transcribe all handwritten or printed text in this image verbatim, preserving line breaks. Return only the transcribed text with no commentary or markdown.',
                },
                {
                  inlineData: {
                    mimeType,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: { temperature: 0 },
        }),
      }
    );

    if (!response.ok) return null;
    const payload = await response.json();
    const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text || null;
  } catch {
    return null;
  }
}

async function runTesseractOcr(imageBuffer) {
  let worker;
  try {
    worker = await createWorker('eng');
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
    const {
      data: { text, confidence },
    } = await worker.recognize(imageBuffer);

    return {
      text: (text || '').trim(),
      confidence: typeof confidence === 'number' ? Math.round(confidence * 10) / 10 : null,
    };
  } finally {
    if (worker) {
      await worker.terminate().catch(() => {});
    }
  }
}

async function runOcrSpaceFallback(imageBuffer) {
  try {
    const form = new FormData();
    form.append('apikey', process.env.OCR_SPACE_API_KEY?.trim() || 'helloworld');
    form.append('OCREngine', '2');
    form.append('language', 'eng');
    form.append('isOverlayRequired', 'false');
    form.append('file', new Blob([imageBuffer], { type: 'image/png' }), 'preprocessed.png');

    const response = await fetch('https://api.ocr.space/parse/image', {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) return null;
    const data = await response.json();
    if (data?.IsErroredOnProcessing || !data?.ParsedResults?.length) return null;

    const text = (data.ParsedResults[0].ParsedText || '').trim();
    return text || null;
  } catch {
    return null;
  }
}

/**
 * Extracts text from an image using preprocessing + Tesseract.js with deep-learning fallbacks.
 */
export async function extractTextWithOCR(imagePath) {
  try {
    const visionText = await runGeminiVisionOcr(imagePath);
    if (visionText) {
      return {
        text: visionText,
        confidence: 98,
        engine: 'gemini_vision',
      };
    }

    const preprocessedBuffer = await preprocessHandwritingImage(imagePath);
    const tesseractResult = await runTesseractOcr(preprocessedBuffer);

    const needsFallback =
      !tesseractResult.text ||
      tesseractResult.text.length < 15 ||
      (tesseractResult.confidence !== null && tesseractResult.confidence < 75);

    if (needsFallback) {
      const fallbackText = await runOcrSpaceFallback(preprocessedBuffer);
      if (fallbackText) {
        return {
          text: fallbackText,
          confidence: tesseractResult.confidence,
          engine: 'ocr_space_v2',
        };
      }
    }

    if (!tesseractResult.text) {
      throw new AppError(
        'Could not recognize any legible text from the image. Please ensure the handwriting is clear and well-lit.',
        422
      );
    }

    return {
      text: tesseractResult.text,
      confidence: tesseractResult.confidence,
      engine: 'tesseract',
    };
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError(`OCR processing failed: ${err.message}`, 500);
  }
}
