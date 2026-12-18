import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileEdit,
  FileText,
  Loader2,
  PenTool,
  Sliders,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  extractDocumentText,
  generateHandwritingPdf,
  getDownloadUrl,
  getStudioOptions,
} from '../api/client';
import { useToast } from '../context/ToastContext';

const DEFAULT_FONTS = [
  { name: 'Caveat', label: 'Caveat', tagline: 'Natural Casual Script', cssFamily: "'Caveat', cursive" },
  { name: 'Indie Flower', label: 'Indie Flower', tagline: 'Airy Student Penmanship', cssFamily: "'Indie Flower', cursive" },
  { name: 'Dancing Script', label: 'Dancing Script', tagline: 'Flowing Cursive', cssFamily: "'Dancing Script', cursive" },
  { name: 'Patrick Hand', label: 'Patrick Hand', tagline: 'Neat Notebook Print', cssFamily: "'Patrick Hand', cursive" },
];

const DEFAULT_INKS = [
  { key: 'blue', label: 'Blue Ballpoint', hex: '#18348A' },
  { key: 'black', label: 'Midnight Black', hex: '#1C1C1E' },
  { key: 'gel_blue', label: 'Vibrant Gel Pen', hex: '#2062D8' },
  { key: 'dark_green', label: 'Vintage Green', hex: '#165C3C' },
  { key: 'purple', label: 'Elegant Purple', hex: '#5A228B' },
];

const PAPER_CLASS_MAP = {
  lined: 'paper-lined-realistic',
  blank: 'paper-blank-realistic',
  parchment: 'paper-parchment-realistic',
  grid: 'paper-grid-realistic',
};

const SAMPLE_LETTER = `Dear Professor Mitchell,

I am writing to submit my research summary regarding Artificial Intelligence and Neural Handwriting Synthesis. Recent breakthroughs in optical character recognition and glyph alignment have bridged the gap between physical notebook penmanship and digital text processing.

By computing precise TrueType font metrics and line wrapping across fixed A4 standard geometries, modern algorithms can faithfully recreate the subtle beauty of human handwriting without memory constraints.

Thank you for your guidance throughout this semester.

Sincerely,
Alex Morgan`;

export default function HandwritingStudioPage() {
  const location = useLocation();
  const { showToast, removeToast } = useToast();
  const docInputRef = useRef(null);

  const [fonts, setFonts] = useState(DEFAULT_FONTS);
  const [inkColors, setInkColors] = useState(DEFAULT_INKS);

  const [inputText, setInputText] = useState('');
  const [selectedFont, setSelectedFont] = useState('Caveat');
  const [selectedInk, setSelectedInk] = useState('blue');
  const [paperStyle, setPaperStyle] = useState('lined');
  const [fontSize, setFontSize] = useState(34);

  const [isExtracting, setIsExtracting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [generatedResult, setGeneratedResult] = useState(null);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [previewMode, setPreviewMode] = useState('notebook'); // 'notebook' | 'pdf'

  useEffect(() => {
    if (location.state?.transferredText) {
      setInputText(location.state.transferredText);
    }
  }, [location.state]);

  useEffect(() => {
    getStudioOptions()
      .then((data) => {
        if (data.fonts?.length) setFonts(data.fonts);
        if (data.inkColors?.length) setInkColors(data.inkColors);
      })
      .catch(() => {
        // Fallback defaults already loaded
      });
  }, []);

  const wordCount = inputText.trim() ? inputText.trim().split(/\s+/).length : 0;

  const handleLoadSample = () => {
    setInputText(SAMPLE_LETTER);
    setErrorMessage('');
    showToast('Loaded sample letter!', 'info');
  };

  const handleUploadDocument = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMessage('');
    setIsExtracting(true);
    const toastId = showToast(`Extracting text from ${file.name}...`, 'loading');

    try {
      const data = await extractDocumentText(file);
      setInputText(data.text || '');
      showToast(`Extracted ${data.text.length} characters from ${file.name}!`, 'success');
    } catch (err) {
      setErrorMessage(err.message);
      showToast(err.message, 'error');
    } finally {
      removeToast(toastId);
      setIsExtracting(false);
    }
  };

  const handleGenerate = async () => {
    const trimmed = inputText.trim();
    if (!trimmed) {
      const msg = 'Please type, paste, or upload some text first!';
      setErrorMessage(msg);
      showToast(msg, 'error');
      return;
    }

    setErrorMessage('');
    setIsGenerating(true);
    const toastId = showToast('Rendering handwriting and assembling A4 PDF...', 'loading');

    try {
      const data = await generateHandwritingPdf({
        text: trimmed,
        font: selectedFont,
        fontSize,
        inkColor: selectedInk,
        paperStyle,
      });

      setGeneratedResult({
        pdfFilename: data.pdfFilename,
        pageCount: data.pageCount,
        pages: data.pages || [],
        font: selectedFont,
        inkColor: selectedInk,
        paperStyle,
        fontSize,
      });
      setCurrentPageIndex(0);
      setPreviewMode('notebook');

      confetti({
        particleCount: 140,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#f59e0b', '#f97316', '#4f46e5', '#10b981'],
      });
      showToast(`Successfully created ${data.pageCount} page(s) PDF!`, 'success');
    } catch (err) {
      setErrorMessage(err.message);
      showToast(err.message, 'error');
    } finally {
      removeToast(toastId);
      setIsGenerating(false);
    }
  };

  const activeFontCfg = fonts.find((f) => f.name === (generatedResult?.font || selectedFont)) || fonts[0];
  const activeInkCfg = inkColors.find((c) => c.key === (generatedResult?.inkColor || selectedInk)) || inkColors[0];
  const activePaperClass = PAPER_CLASS_MAP[generatedResult?.paperStyle || paperStyle] || PAPER_CLASS_MAP.lined;
  const activePages = generatedResult?.pages || [];

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 font-bold text-xs mb-2 border border-amber-200">
            <PenTool className="w-3.5 h-3.5" /> Cursive Synthesis Studio
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Convert Digital Text to Handwriting
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Type, paste, or upload documents to generate authentic cursive handwriting on lined A4 notebook paper.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1 rounded-full glass-panel-subtle text-slate-600 border border-white/80">
            Engine: PDFKit A4 Multi-Page
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Text Input & Styling Controls */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Text Input Card */}
          <div className="glass-panel rounded-3xl border border-white/80 shadow-xl p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <label className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileEdit className="w-4 h-4 text-amber-500" /> Your Digital Content
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/80 hover:bg-white text-slate-700 text-xs font-semibold transition-colors border border-slate-200 shadow-sm"
                >
                  <Sparkles className="w-3 h-3 text-amber-500" /> Load Sample
                </button>

                <input
                  ref={docInputRef}
                  type="file"
                  className="hidden"
                  accept=".txt,.pdf"
                  onChange={handleUploadDocument}
                />
                <button
                  type="button"
                  disabled={isExtracting}
                  onClick={() => docInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold transition-colors border border-brand-200 disabled:opacity-60"
                >
                  {isExtracting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>Upload .txt / .pdf</span>
                </button>
              </div>
            </div>

            <textarea
              rows={9}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="w-full p-4 glass-input rounded-2xl text-slate-800 text-sm leading-relaxed focus:outline-none transition-all shadow-inner resize-y border border-slate-200 placeholder-slate-400"
              placeholder="Type or paste your text here to convert into beautiful handwriting, or upload an essay/document..."
            />

            <div className="flex items-center justify-between text-xs text-slate-400 mt-2">
              <div className="font-medium">
                <span className="font-bold text-slate-800">{inputText.length.toLocaleString()}</span>{' '}
                characters &bull;{' '}
                <span className="font-bold text-slate-800">{wordCount.toLocaleString()}</span> words
              </div>
              <button
                type="button"
                onClick={() => setInputText('')}
                className="text-slate-400 hover:text-rose-500 underline transition-colors"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Styling & Customization Studio */}
          <div className="glass-panel rounded-3xl border border-white/80 shadow-xl p-6 sm:p-7 flex flex-col gap-6">
            <h3 className="text-sm font-bold text-slate-900 flex items-center justify-between border-b border-slate-200/60 pb-3">
              <span className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-amber-500" /> Typography &amp; Paper Styling Studio
              </span>
              <span className="text-xs font-semibold text-slate-400">Bundled TTF Fonts</span>
            </h3>

            {/* 1. Font Selection */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                Select Handwriting Font Style
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {fonts.map((font) => {
                  const isChecked = selectedFont === font.name;
                  return (
                    <label
                      key={font.name}
                      className={`cursor-pointer border rounded-2xl p-3 flex flex-col items-center justify-center text-center transition-all hover-lift shadow-sm ${
                        isChecked
                          ? 'border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/20'
                          : 'border-slate-200/80 hover:border-amber-400 bg-white/60'
                      }`}
                    >
                      <input
                        type="radio"
                        name="font_style"
                        value={font.name}
                        checked={isChecked}
                        onChange={() => setSelectedFont(font.name)}
                        className="hidden"
                      />
                      <span
                        className="text-2xl text-slate-800 mb-1"
                        style={{ fontFamily: font.cssFamily }}
                      >
                        Aa Bb Cc
                      </span>
                      <span className="text-xs font-bold text-slate-800">{font.label}</span>
                      <span className="text-[10px] text-slate-400">{font.tagline}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* 2. Realistic Ink Color Palette */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                Pen Ink Palette
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {inkColors.map((ink) => {
                  const isChecked = selectedInk === ink.key;
                  return (
                    <label
                      key={ink.key}
                      className={`cursor-pointer flex min-h-16 flex-col items-center justify-center gap-1.5 px-2 py-2.5 border rounded-xl text-xs font-bold text-center transition-all shadow-sm ${
                        isChecked
                          ? 'border-brand-600 bg-brand-50/80 ring-2 ring-brand-500/15'
                          : 'border-slate-200/80 hover:border-slate-300 bg-white/60'
                      }`}
                    >
                      <input
                        type="radio"
                        name="ink_color"
                        value={ink.key}
                        checked={isChecked}
                        onChange={() => setSelectedInk(ink.key)}
                        className="hidden"
                      />
                      <span
                        className="w-4 h-4 rounded-full shadow-sm flex-shrink-0 border border-white/60"
                        style={{ backgroundColor: ink.hex }}
                      />
                      <span className="w-full whitespace-normal leading-tight text-slate-800">{ink.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* 3. Paper Background & Font Size */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Notebook Paper Style
                </label>
                <select
                  value={paperStyle}
                  onChange={(e) => setPaperStyle(e.target.value)}
                  className="w-full glass-input rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-700 focus:outline-none"
                >
                  <option value="lined">Lined Notebook Paper (Blue Ruling + Red Margin)</option>
                  <option value="blank">Clean Blank Paper</option>
                  <option value="parchment">Vintage Warm Parchment</option>
                  <option value="grid">Grid / Math Paper</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Handwriting Size
                </label>
                <select
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                  className="w-full glass-input rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-700 focus:outline-none"
                >
                  <option value={28}>Compact (28px - More words/page)</option>
                  <option value={34}>Normal (34px - Standard Notebook)</option>
                  <option value={40}>Large (40px - Bold Title Writing)</option>
                </select>
              </div>
            </div>

            {/* Inline Error */}
            {errorMessage && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Generate Button */}
            <div className="pt-2">
              <button
                type="button"
                disabled={isGenerating}
                onClick={handleGenerate}
                className="w-full flex items-center justify-center gap-2 px-6 py-4 rounded-2xl font-bold text-sm text-white bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 shadow-xl shadow-amber-500/25 transition-all hover:scale-[1.01] active:scale-[0.99] border border-white/40 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Synthesizing cursive PDF pages...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate Handwriting PDF</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Page Inspector */}
        <div className="lg:col-span-5 flex flex-col gap-6 lg:sticky lg:top-24">
          <div className="glass-panel rounded-3xl border border-white/80 shadow-xl p-6 sm:p-7 flex flex-col items-center justify-between min-h-[560px]">
            <div className="w-full">
              {/* Inspector Header */}
              <div className="flex items-center justify-between border-b border-slate-200/60 pb-3 mb-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Eye className="w-4 h-4 text-amber-500" /> Live PDF Page Inspector
                </h3>
                <div className="flex items-center gap-2">
                  {generatedResult && (
                    <div className="flex rounded-lg bg-slate-100 p-0.5 border border-slate-200 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setPreviewMode('notebook')}
                        className={`px-2 py-0.5 rounded-md transition-colors ${
                          previewMode === 'notebook'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-500'
                        }`}
                      >
                        Sheet
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewMode('pdf')}
                        className={`px-2 py-0.5 rounded-md transition-colors ${
                          previewMode === 'pdf'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-500'
                        }`}
                      >
                        PDF
                      </button>
                    </div>
                  )}
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                    {generatedResult ? `${generatedResult.pageCount} Page(s)` : 'No Document Yet'}
                  </span>
                </div>
              </div>

              {/* Empty State */}
              {!generatedResult ? (
                <div className="flex flex-col items-center justify-center py-24 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center mb-4 shadow-inner border border-amber-200">
                    <FileText className="w-8 h-8" />
                  </div>
                  <p className="text-sm font-bold text-slate-800 mb-1">Generated Pages Preview</p>
                  <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
                    Click &ldquo;Generate Handwriting PDF&rdquo; to render a multi-page A4 document using bundled TrueType fonts.
                  </p>
                </div>
              ) : previewMode === 'pdf' ? (
                <div className="flex flex-col items-center w-full mb-4">
                  <div className="w-full aspect-[1/1.414] rounded-2xl overflow-hidden border border-slate-200 shadow-xl bg-white">
                    <iframe
                      title="Generated Handwriting PDF Preview"
                      src={getDownloadUrl(generatedResult.pdfFilename, true)}
                      className="w-full h-full"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center w-full">
                  <div
                    className={`relative w-full max-w-[380px] aspect-[1/1.414] rounded-2xl shadow-xl shadow-slate-900/10 border border-slate-200 overflow-hidden mb-4 p-6 ${
                      generatedResult.paperStyle === 'lined' ||
                      generatedResult.paperStyle === 'parchment'
                        ? 'pl-16'
                        : 'pl-7'
                    } ${activePaperClass}`}
                  >
                    <div
                      className="h-full overflow-hidden flex flex-col justify-between"
                      style={{
                        fontFamily: activeFontCfg.cssFamily,
                        color: activeInkCfg.hex,
                        fontSize: `${Math.max(12, Math.round(generatedResult.fontSize * 0.44))}px`,
                        lineHeight: '22px',
                      }}
                    >
                      <div className="space-y-0.5 break-words">
                        {(activePages[currentPageIndex] || []).map((line, idx) => (
                          <div key={idx} className="min-h-[18px]">
                            {line || '\u00A0'}
                          </div>
                        ))}
                      </div>
                      <div className="text-center text-xs text-slate-400 pt-2">
                        - {currentPageIndex + 1} -
                      </div>
                    </div>

                    <div className="absolute top-3 right-3 bg-slate-900/70 backdrop-blur-md text-white text-[10px] font-bold px-2 py-1 rounded-md">
                      A4 Standard
                    </div>
                  </div>

                  {/* Carousel Pagination Controls */}
                  {activePages.length > 1 && (
                    <div className="flex items-center justify-center gap-3 mb-4">
                      <button
                        type="button"
                        disabled={currentPageIndex === 0}
                        onClick={() => setCurrentPageIndex((p) => Math.max(0, p - 1))}
                        className="p-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 transition-colors border border-slate-200 shadow-sm disabled:opacity-40"
                        title="Previous Page"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-xs font-bold text-slate-700 px-2">
                        Page {currentPageIndex + 1} of {activePages.length}
                      </span>
                      <button
                        type="button"
                        disabled={currentPageIndex >= activePages.length - 1}
                        onClick={() =>
                          setCurrentPageIndex((p) => Math.min(activePages.length - 1, p + 1))
                        }
                        className="p-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 transition-colors border border-slate-200 shadow-sm disabled:opacity-40"
                        title="Next Page"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Download PDF Action Bar */}
            {generatedResult && (
              <div className="w-full border-t border-slate-200/60 pt-4">
                <a
                  href={getDownloadUrl(generatedResult.pdfFilename)}
                  download={generatedResult.pdfFilename}
                  className="w-full flex items-center justify-center gap-2 px-6 py-4 rounded-2xl font-bold text-sm text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-xl shadow-emerald-600/25 transition-all hover:scale-[1.01] active:scale-[0.99] border border-white/40"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Multi-Page PDF</span>
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
