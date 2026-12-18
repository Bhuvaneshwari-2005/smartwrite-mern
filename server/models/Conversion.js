import mongoose from 'mongoose';

export const CONVERSION_TYPES = ['handwriting_to_digital', 'digital_to_handwriting'];
export const INK_COLOR_KEYS = ['blue', 'black', 'gel_blue', 'dark_green', 'purple'];
export const PAPER_STYLE_KEYS = ['lined', 'blank', 'parchment', 'grid'];

const conversionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: [true, 'Conversion type is required.'],
      enum: {
        values: CONVERSION_TYPES,
        message: 'Type must be handwriting_to_digital or digital_to_handwriting.',
      },
      index: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters.'],
      default: '',
    },
    text: {
      type: String,
      required: [true, 'Conversion text cannot be empty.'],
      trim: true,
      minlength: [1, 'Conversion text cannot be empty.'],
      maxlength: [100000, 'Text exceeds the 100,000 character limit.'],
    },
    preview: {
      type: String,
      default: '',
    },
    charCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    wordCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    sourceFilename: {
      type: String,
      trim: true,
      default: null,
    },
    pdfFilename: {
      type: String,
      trim: true,
      default: null,
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
    meta: {
      font: {
        type: String,
        trim: true,
      },
      fontSize: {
        type: Number,
        min: [16, 'Font size must be at least 16.'],
        max: [64, 'Font size cannot exceed 64.'],
      },
      inkColor: {
        type: String,
        enum: {
          values: INK_COLOR_KEYS,
          message: 'Unsupported ink color.',
        },
      },
      paperStyle: {
        type: String,
        enum: {
          values: PAPER_STYLE_KEYS,
          message: 'Unsupported paper style.',
        },
      },
      pageCount: {
        type: Number,
        min: 1,
      },
      confidence: {
        type: Number,
        min: 0,
        max: 100,
      },
      engine: {
        type: String,
        trim: true,
      },
    },
  },
  {
    timestamps: true,
  }
);

conversionSchema.pre('validate', function deriveStats(next) {
  if (typeof this.text === 'string') {
    const cleaned = this.text.trim();
    this.charCount = cleaned.length;
    this.wordCount = cleaned ? cleaned.split(/\s+/).length : 0;
    this.preview = cleaned.length > 180 ? `${cleaned.slice(0, 180)}...` : cleaned;

    if (!this.title) {
      const firstLine = cleaned.split(/\r?\n/)[0] || '';
      this.title = firstLine.length > 60 ? `${firstLine.slice(0, 60)}...` : firstLine;
    }
  }
  next();
});

const Conversion = mongoose.model('Conversion', conversionSchema);

export default Conversion;
