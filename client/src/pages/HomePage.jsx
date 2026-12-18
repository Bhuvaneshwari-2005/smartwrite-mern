import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ChevronRight,
  Database,
  Layers,
  PenTool,
  ScanText,
  ShieldCheck,
  Type,
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="flex flex-col items-center text-center mt-4 mb-20">
      {/* Pill Announcement in Frosted Crystal Glass */}
      <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full glass-panel-subtle text-slate-700 text-xs font-semibold shadow-sm mb-8 border border-white/80 hover:border-brand-300 transition-colors">
        <span className="flex h-2 w-2 rounded-full bg-brand-500 animate-ping" />
        <span className="text-brand-600 font-bold">New in MERN Edition:</span>
        <span className="text-slate-600">Tesseract.js OCR, PDFKit A4 Engine &amp; MongoDB History</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
      </div>

      {/* Hero Headline */}
      <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-slate-900 tracking-tight leading-[1.12] mb-6 max-w-4xl">
        Transform Handwriting <br />
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 via-indigo-600 to-violet-600">
          Into Clean Digital Text
        </span>
        <br className="hidden sm:inline" />
        <span className="text-slate-800">&amp; Vice-Versa.</span>
      </h1>

      <p className="max-w-2xl text-base sm:text-lg text-slate-600 leading-relaxed mb-10 font-normal">
        Extract digital text from handwritten lecture notes with neural OCR, or render digital text into authentic cursive penmanship on lined A4 notebook paper.
      </p>

      {/* CTA Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-4 mb-16">
        <Link
          to="/to-handwriting"
          className="inline-flex items-center gap-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-sm font-bold px-6 py-3.5 rounded-2xl shadow-lg shadow-amber-500/25 transition-all hover:scale-[1.02] border border-white/40 active:scale-[0.98]"
        >
          <PenTool className="w-4 h-4" />
          <span>Generate Handwriting PDF</span>
        </Link>
        <Link
          to="/to-digital"
          className="inline-flex items-center gap-2.5 glass-panel hover:bg-white text-slate-800 border border-white/90 text-sm font-bold px-6 py-3.5 rounded-2xl shadow-sm transition-all hover:scale-[1.02]"
        >
          <ScanText className="w-4 h-4 text-brand-600" />
          <span>Scan Handwriting (OCR)</span>
        </Link>
      </div>

      {/* Live Visual Comparison Card Showcase */}
      <div className="w-full max-w-5xl rounded-3xl glass-panel shadow-xl p-6 sm:p-8 text-left mb-20 relative overflow-hidden border border-white/80">
        <div className="flex items-center justify-between border-b border-slate-200/60 pb-4 mb-6">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-rose-400" />
            <span className="w-3 h-3 rounded-full bg-amber-400" />
            <span className="w-3 h-3 rounded-full bg-emerald-400" />
            <span className="ml-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
              Live Conversion Simulation
            </span>
          </div>
          <span className="text-xs font-semibold text-brand-600 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
            Two-Way Engine
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-8 items-center">
          {/* Simulated Handwritten Note */}
          <div className="bg-white paper-lined-realistic rounded-2xl p-6 pl-16 border border-slate-200 shadow-md h-64 flex flex-col justify-between">
            <div>
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                Simulated Handwritten Input:
              </div>
              <p className="font-handwriting text-2xl text-blue-900 leading-[32px] pt-1">
                &ldquo;The quick brown fox jumps over the lazy dog. SmartWrite preserves natural pen strokes and line flow.&rdquo;
              </p>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Ink: Blue Ballpoint</span>
              <span>Paper: Lined Ruling</span>
            </div>
          </div>

          {/* Simulated Clean Digital Output */}
          <div className="glass-input rounded-2xl p-6 shadow-md h-64 flex flex-col justify-between font-mono border border-slate-200">
            <div>
              <div className="text-[11px] font-bold text-brand-600 uppercase tracking-wider mb-2">
                Extracted Digital Text:
              </div>
              <p className="text-sm leading-relaxed text-slate-800">
                The quick brown fox jumps over the lazy dog. SmartWrite preserves natural pen strokes and line flow.
              </p>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-400 border-t border-slate-100 pt-3">
              <span className="text-emerald-600 flex items-center gap-1 font-semibold">
                <Check className="w-3.5 h-3.5" /> High Accuracy
              </span>
              <span className="text-slate-400">Pure Node.js WASM OCR</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2 Primary Interactive Navigation Cards */}
      <div className="grid md:grid-cols-2 gap-8 w-full max-w-5xl text-left mb-20">
        {/* Card 1: OCR */}
        <Link
          to="/to-digital"
          className="group relative glass-panel rounded-3xl p-8 hover-lift flex flex-col justify-between overflow-hidden border border-white/80"
        >
          <div className="absolute -right-8 -top-8 w-36 h-36 bg-brand-100/40 rounded-full group-hover:scale-150 transition-transform duration-500 blur-xl" />

          <div className="relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-500 text-white flex items-center justify-center mb-6 shadow-md shadow-brand-500/25 group-hover:scale-105 transition-transform border border-white/40">
              <ScanText className="w-7 h-7" />
            </div>
            <div className="inline-block px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-bold mb-3 border border-brand-200">
              Tesseract.js Neural OCR
            </div>
            <h3 className="text-2xl font-extrabold text-slate-900 mb-2 group-hover:text-brand-600 transition-colors">
              Handwriting &rarr; Digital Text
            </h3>
            <p className="text-slate-500 text-sm leading-relaxed mb-8">
              Upload any photo (PNG, JPG, JPEG, WEBP) up to 10 MB. Pure Node.js OCR extracts clean, editable text ready for .TXT or .DOCX export.
            </p>
          </div>

          <div className="relative z-10 flex items-center text-xs font-bold text-brand-600 gap-1.5 group-hover:translate-x-1.5 transition-transform">
            <span>Launch Optical Character Recognition</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </Link>

        {/* Card 2: Digital to Handwriting */}
        <Link
          to="/to-handwriting"
          className="group relative glass-panel rounded-3xl p-8 hover-lift flex flex-col justify-between overflow-hidden border border-white/80"
        >
          <div className="absolute -right-8 -top-8 w-36 h-36 bg-amber-100/40 rounded-full group-hover:scale-150 transition-transform duration-500 blur-xl" />

          <div className="relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center mb-6 shadow-md shadow-amber-500/25 group-hover:scale-105 transition-transform border border-white/40">
              <PenTool className="w-7 h-7" />
            </div>
            <div className="inline-block px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold mb-3 border border-amber-200">
              PDFKit + Bundled TrueType Fonts
            </div>
            <h3 className="text-2xl font-extrabold text-slate-900 mb-2 group-hover:text-amber-600 transition-colors">
              Digital Text &rarr; Handwriting PDF
            </h3>
            <p className="text-slate-500 text-sm leading-relaxed mb-8">
              Paste text or upload .txt and .pdf documents. Customize pen ink color, notebook ruling, and bundled cursive fonts with multi-page A4 PDF output.
            </p>
          </div>

          <div className="relative z-10 flex items-center text-xs font-bold text-amber-600 gap-1.5 group-hover:translate-x-1.5 transition-transform">
            <span>Launch Handwriting PDF Studio</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </Link>
      </div>

      {/* Architecture Badges */}
      <div className="w-full max-w-5xl text-left border-t border-slate-200/80 pt-16">
        <div className="text-center mb-10">
          <h3 className="text-2xl font-extrabold text-slate-900">Engineered on the MERN Stack</h3>
          <p className="text-sm text-slate-500 mt-1">
            Zero native system binary dependencies across MongoDB, Express, React, and Node.js.
          </p>
        </div>

        <div className="grid sm:grid-cols-4 gap-6">
          <div className="glass-panel p-6 rounded-2xl border border-white/80 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-3 border border-brand-200">
              <Layers className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-slate-900 text-sm mb-1">A4 Smart Pagination</h4>
            <p className="text-xs text-slate-500">
              Computes exact TrueType font metrics with PDFKit for crisp multi-page A4 exports.
            </p>
          </div>

          <div className="glass-panel p-6 rounded-2xl border border-white/80 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3 border border-emerald-200">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-slate-900 text-sm mb-1">Pure Node.js OCR</h4>
            <p className="text-xs text-slate-500">
              Powered by Tesseract.js with Multer upload validation and automatic temp cleanup.
            </p>
          </div>

          <div className="glass-panel p-6 rounded-2xl border border-white/80 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3 border border-amber-200">
              <Type className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-slate-900 text-sm mb-1">Bundled Cursive TTFs</h4>
            <p className="text-xs text-slate-500">
              Ships Caveat, Indie Flower, Dancing Script, and Patrick Hand inside the server.
            </p>
          </div>

          <div className="glass-panel p-6 rounded-2xl border border-white/80 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center mb-3 border border-sky-200">
              <Database className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-slate-900 text-sm mb-1">MongoDB CRUD Logs</h4>
            <p className="text-xs text-slate-500">
              Search, edit, pin, re-download, or delete conversion records stored in Mongoose.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
