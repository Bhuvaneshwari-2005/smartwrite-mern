import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import PDFDocument from 'pdfkit';
import { fileURLToPath } from 'url';
import { AppError } from '../middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const FONTS_DIR = path.resolve(__dirname, '..', 'fonts');
export const OUTPUTS_DIR = path.resolve(__dirname, '..', 'outputs');
fs.mkdirSync(FONTS_DIR, { recursive: true });
fs.mkdirSync(OUTPUTS_DIR, { recursive: true });

export const HANDWRITING_FONTS = {
  Caveat: {
    file: 'Caveat-Regular.ttf',
    cssFamily: "'Caveat', cursive",
    label: 'Caveat',
    tagline: 'Natural Casual Script',
  },
  'Indie Flower': {
    file: 'IndieFlower-Regular.ttf',
    cssFamily: "'Indie Flower', cursive",
    label: 'Indie Flower',
    tagline: 'Airy Student Penmanship',
  },
  'Dancing Script': {
    file: 'DancingScript-Regular.ttf',
    cssFamily: "'Dancing Script', cursive",
    label: 'Dancing Script',
    tagline: 'Flowing Cursive',
  },
  'Patrick Hand': {
    file: 'PatrickHand-Regular.ttf',
    cssFamily: "'Patrick Hand', cursive",
    label: 'Patrick Hand',
    tagline: 'Neat Notebook Print',
  },
};

export const INK_COLORS = {
  blue: { hex: '#18348A', label: 'Blue Ballpoint' },
  black: { hex: '#1C1C1E', label: 'Midnight Black' },
  gel_blue: { hex: '#2062D8', label: 'Vibrant Gel Pen' },
  dark_green: { hex: '#165C3C', label: 'Vintage Green' },
  purple: { hex: '#5A228B', label: 'Elegant Purple' },
};

export const PAPER_STYLES = {
  lined: {
    bg: '#FDFDFE',
    lineColor: '#D2E1F5',
    marginColor: '#F5AFAF',
    hasLines: true,
    hasGrid: false,
    label: 'Lined Notebook Paper',
  },
  blank: {
    bg: '#FFFFFF',
    hasLines: false,
    hasGrid: false,
    label: 'Clean Blank Paper',
  },
  parchment: {
    bg: '#FCF8EB',
    lineColor: '#E5DCBE',
    marginColor: '#FCA5A5',
    hasLines: true,
    hasGrid: false,
    label: 'Vintage Warm Parchment',
  },
  grid: {
    bg: '#FEFEFF',
    gridColor: '#EBEEF5',
    hasLines: false,
    hasGrid: true,
    label: 'Grid / Math Paper',
  },
};

export function getAvailableFonts() {
  return Object.entries(HANDWRITING_FONTS).map(([name, cfg]) => ({
    name,
    label: cfg.label,
    tagline: cfg.tagline,
    cssFamily: cfg.cssFamily,
    installed: fs.existsSync(path.join(FONTS_DIR, cfg.file)),
  }));
}

function resolveFontPath(fontName) {
  const entry = HANDWRITING_FONTS[fontName] || HANDWRITING_FONTS.Caveat;
  const candidate = path.join(FONTS_DIR, entry.file);
  if (fs.existsSync(candidate)) {
    return candidate;
  }

  for (const cfg of Object.values(HANDWRITING_FONTS)) {
    const fallback = path.join(FONTS_DIR, cfg.file);
    if (fs.existsSync(fallback)) {
      return fallback;
    }
  }

  return null;
}

function drawPaperBackground(doc, pageWidth, pageHeight, paperCfg) {
  doc.save();
  doc.rect(0, 0, pageWidth, pageHeight).fill(paperCfg.bg);

  if (paperCfg.hasLines) {
    // Red vertical margin line
    doc
      .lineWidth(1)
      .strokeColor(paperCfg.marginColor)
      .moveTo(72, 0)
      .lineTo(72, pageHeight)
      .stroke();

    // Horizontal notebook ruling lines
    doc.lineWidth(0.6).strokeColor(paperCfg.lineColor);
    const lineSpacing = 28;
    for (let y = 76; y <= pageHeight - 52; y += lineSpacing) {
      doc.moveTo(0, y).lineTo(pageWidth, y).stroke();
    }
  } else if (paperCfg.hasGrid) {
    doc.lineWidth(0.5).strokeColor(paperCfg.gridColor);
    const step = 20;
    for (let x = 0; x <= pageWidth; x += step) {
      doc.moveTo(x, 0).lineTo(x, pageHeight).stroke();
    }
    for (let y = 0; y <= pageHeight; y += step) {
      doc.moveTo(0, y).lineTo(pageWidth, y).stroke();
    }
  }

  doc.restore();
}

function wrapTextToLines(doc, text, maxWidth) {
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  const lines = [];

  for (const rawParagraph of paragraphs) {
    const paragraph = rawParagraph.trimEnd();
    if (!paragraph) {
      lines.push('');
      continue;
    }

    const words = paragraph.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (doc.widthOfString(testLine) <= maxWidth) {
        currentLine = testLine;
      } else {
        if (currentLine) {
          lines.push(currentLine);
        }
        // Break extra-long single tokens if needed
        if (doc.widthOfString(word) > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (doc.widthOfString(chunk + ch) <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          currentLine = chunk;
        } else {
          currentLine = word;
        }
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines;
}

/**
 * Generates a multi-page A4 handwriting PDF using PDFKit and bundled TTF fonts.
 */
export async function generateHandwritingPdf({
  text,
  font = 'Caveat',
  fontSize = 34,
  inkColor = 'blue',
  paperStyle = 'lined',
}) {
  const cleanedText = (text || '').trim();
  if (!cleanedText) {
    throw new AppError('Text cannot be empty.', 400);
  }

  const fontPath = resolveFontPath(font);
  if (!fontPath) {
    throw new AppError(
      'No bundled TrueType handwriting fonts found in server/fonts/.',
      500
    );
  }

  const inkCfg = INK_COLORS[inkColor] || INK_COLORS.blue;
  const paperCfg = PAPER_STYLES[paperStyle] || PAPER_STYLES.lined;

  const PAGE_WIDTH = 595.28; // A4 width in pt
  const PAGE_HEIGHT = 841.89; // A4 height in pt
  const leftMargin = paperCfg.hasLines ? 88 : 48;
  const rightMargin = PAGE_WIDTH - 44;
  const topMargin = 54;
  const bottomMargin = PAGE_HEIGHT - 60;
  const lineSpacing = 28;
  const maxTextWidth = rightMargin - leftMargin;

  // Map UI pixel size (28 / 34 / 40) to crisp A4 PDF point size
  const ptSize = Math.max(12, Math.min(28, Math.round(Number(fontSize || 34) * 0.54)));

  const pdfFilename = `SmartWrite_${crypto.randomBytes(4).toString('hex')}.pdf`;
  const outputPath = path.join(OUTPUTS_DIR, pdfFilename);

  const doc = new PDFDocument({
    size: 'A4',
    margin: 0,
    info: {
      Title: 'SmartWrite Pro - Handwritten Notes',
      Author: 'SmartWrite MERN Studio',
    },
  });

  doc.registerFont('HandwritingFont', fontPath);
  doc.font('HandwritingFont').fontSize(ptSize);

  const wrappedLines = wrapTextToLines(doc, cleanedText, maxTextWidth);
  const linesPerPage = Math.max(10, Math.floor((bottomMargin - topMargin) / lineSpacing));

  const pageChunks = [];
  for (let i = 0; i < Math.max(1, wrappedLines.length); i += linesPerPage) {
    pageChunks.push(wrappedLines.slice(i, i + linesPerPage));
  }

  await new Promise((resolve, reject) => {
    const stream = fs.createWriteStream(outputPath);
    stream.on('finish', resolve);
    stream.on('error', reject);
    doc.on('error', reject);

    doc.pipe(stream);

    pageChunks.forEach((lines, pageIndex) => {
      if (pageIndex > 0) {
        doc.addPage({ size: 'A4', margin: 0 });
      }

      drawPaperBackground(doc, PAGE_WIDTH, PAGE_HEIGHT, paperCfg);

      doc.font('HandwritingFont').fontSize(ptSize).fillColor(inkCfg.hex);

      let currentY = topMargin;
      for (const line of lines) {
        if (line) {
          const jitterX = (Math.random() - 0.5) * 1.8;
          const jitterY = (Math.random() - 0.5) * 1.2;
          doc.text(line, leftMargin + jitterX, currentY + jitterY, {
            lineBreak: false,
          });
        }
        currentY += lineSpacing;
      }

      // Subtle footer page number
      doc
        .font('HandwritingFont')
        .fontSize(12)
        .fillColor('#94A3B8')
        .text(`- ${pageIndex + 1} -`, 0, PAGE_HEIGHT - 34, {
          width: PAGE_WIDTH,
          align: 'center',
        });
    });

    doc.end();
  });

  return {
    pdfFilename,
    outputPath,
    pageCount: pageChunks.length,
    pages: pageChunks,
  };
}
