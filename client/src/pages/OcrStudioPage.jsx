import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  AlertCircle,
  AlignJustify,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  Lightbulb,
  Loader2,
  PenTool,
  ScanText,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { exportDocx, runOcr } from '../api/client';
import { useToast } from '../context/ToastContext';

const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export default function OcrStudioPage() {
  const navigate = useNavigate();
  const { showToast, removeToast } = useToast();
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [resultText, setResultText] = useState('');
  const [confidence, setConfidence] = useState(null);
  const [ocrEngine, setOcrEngine] = useState(null);

  const validateAndSelectFile = (file) => {
    setErrorMessage('');
    if (!file) return;

    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      const msg = `Unsupported format '${ext || 'unknown'}'. Please upload PNG, JPG, JPEG, or WEBP.`;
      setErrorMessage(msg);
      showToast(msg, 'error');
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      const msg = 'File size exceeds the 10 MB maximum upload limit.';
      setErrorMessage(msg);
      showToast(msg, 'error');
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setPreviewUrl(String(e.target?.result || ''));
    reader.readAsDataURL(file);
  };

  const handleClearFile = (e) => {
    e.stopPropagation();
    if (fileInputRef.current) fileInputRef.current.value = '';
    setSelectedFile(null);
    setPreviewUrl('');
    setErrorMessage('');
  };

  const handleExtractText = async () => {
    if (!selectedFile || isProcessing) return;

    setErrorMessage('');
    setIsProcessing(true);
    const toastId = showToast('Processing image through Tesseract.js OCR...', 'loading');

    try {
      const data = await runOcr(selectedFile);
      setResultText(data.text || '');
      setConfidence(data.confidence ?? null);
      setOcrEngine(data.engine ?? null);

      confetti({
        particleCount: 110,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#4f46e5', '#818cf8', '#38bdf8'],
      });
      showToast('Text extracted and saved to MongoDB history!', 'success');
    } catch (err) {
      setErrorMessage(err.message);
      showToast(err.message, 'error');
    } finally {
      removeToast(toastId);
      setIsProcessing(false);
    }
  };

  const charCount = resultText.length;
  const wordCount = resultText.trim() ? resultText.trim().split(/\s+/).length : 0;
  const readMinutes = Math.ceil(wordCount / 200);

  const handleCopy = async () => {
    if (!resultText.trim()) {
      showToast('No text to copy!', 'info');
      return;
    }
    await navigator.clipboard.writeText(resultText);
    showToast('Copied digital text to clipboard!', 'success');
  };

  const handleDownloadTxt = () => {
    if (!resultText.trim()) {
      showToast('No text to download!', 'info');
      return;
    }
    const blob = new Blob([resultText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SmartWrite_OCR_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Saved text file.', 'success');
  };

  const handleDownloadDocx = async () => {
    const trimmed = resultText.trim();
    if (!trimmed) {
      showToast('No text to export to Word!', 'info');
      return;
    }

    setIsExportingDocx(true);
    const toastId = showToast('Generating formatted Word document (.docx)...', 'loading');
    try {
      const baseName = selectedFile
        ? selectedFile.name.replace(/\.[^/.]+$/, '')
        : 'SmartWrite_Extracted_Notes';
      const blob = await exportDocx({ text: trimmed, filename: baseName });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${baseName}_${Date.now()}.docx`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Downloaded Word document (.docx)!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to export Word document.', 'error');
    } finally {
      removeToast(toastId);
      setIsExportingDocx(false);
    }
  };

  const handleSendToHandwriting = () => {
    if (!resultText.trim()) {
      showToast('Extract or type some text first!', 'info');
      return;
    }
    navigate('/to-handwriting', { state: { transferredText: resultText } });
  };

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 text-brand-700 font-bold text-xs mb-2 border border-brand-200">
            <ScanText className="w-3.5 h-3.5" /> Optical Character Recognition
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Convert Handwriting to Digital Text
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Upload scanned notes or photos of handwriting to extract clean, editable digital text.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1 rounded-full glass-panel-subtle text-slate-600 border border-white/80">
            Engine: Tesseract.js (WASM)
          </span>
        </div>
      </div>

      {/* Dual-Column Studio Workspace */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Upload & Image Inspection */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="glass-panel rounded-3xl border border-white/80 shadow-xl p-6 sm:p-7">
            <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-brand-600" /> Source Image
              </span>
              <span
                className={`text-[11px] font-semibold ${
                  selectedFile ? 'text-brand-600 font-bold' : 'text-slate-400'
                }`}
              >
                {selectedFile ? 'Ready to analyze' : 'Waiting for upload'}
              </span>
            </h3>

            {/* Drag & Drop Zone */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files?.length > 0) {
                  validateAndSelectFile(e.dataTransfer.files[0]);
                }
              }}
              className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 relative overflow-hidden group min-h-[260px] backdrop-blur-md ${
                isDragging
                  ? 'border-brand-500 bg-brand-50/40'
                  : 'border-slate-300 hover:border-brand-500 bg-white/40 hover:bg-brand-50/30'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".png,.jpg,.jpeg,.webp"
                onChange={(e) => {
                  if (e.target.files?.length > 0) {
                    validateAndSelectFile(e.target.files[0]);
                  }
                }}
              />

              {!selectedFile ? (
                <div className="flex flex-col items-center">
                  <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform shadow-inner border border-brand-200">
                    <UploadCloud className="w-7 h-7" />
                  </div>
                  <p className="text-sm font-bold text-slate-800 mb-1">
                    Drop handwriting image here
                  </p>
                  <p className="text-xs text-brand-600 font-semibold mb-2">
                    or browse from your computer
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Supports PNG, JPG, JPEG, and WEBP (Max 10 MB)
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center w-full">
                  <div className="relative w-full max-h-52 rounded-xl overflow-hidden mb-3 border border-slate-200 shadow-sm bg-slate-50 flex items-center justify-center">
                    <img
                      src={previewUrl}
                      alt="Uploaded handwriting preview"
                      className="w-full h-full object-contain max-h-48"
                    />
                  </div>
                  <div className="w-full flex items-center justify-between text-left">
                    <div className="min-w-0 flex-1 mr-2">
                      <p className="font-bold text-slate-900 text-xs truncate">
                        {selectedFile.name}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB &bull;{' '}
                        {selectedFile.type || 'Image'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearFile}
                      className="text-xs font-semibold text-rose-500 hover:text-rose-700 underline flex-shrink-0"
                    >
                      Change
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Inline Loading State */}
            {isProcessing && (
              <div className="mt-5 p-4 rounded-2xl bg-brand-50 border border-brand-200 text-xs text-brand-900">
                <div className="flex items-center justify-between font-bold mb-2">
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-600" />
                    <span>Running Tesseract.js Neural OCR...</span>
                  </span>
                  <span className="text-brand-600">Processing</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-brand-600 h-full w-2/3 animate-pulse rounded-full" />
                </div>
              </div>
            )}

            {/* Inline Error State */}
            {errorMessage && (
              <div className="mt-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Convert Trigger Button */}
            <div className="mt-6">
              <button
                type="button"
                disabled={!selectedFile || isProcessing}
                onClick={handleExtractText}
                className={`w-full flex items-center justify-center gap-2 px-6 py-4 rounded-2xl font-bold text-sm text-white transition-all duration-200 ${
                  !selectedFile || isProcessing
                    ? 'bg-slate-300 cursor-not-allowed shadow-sm'
                    : 'bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 cursor-pointer shadow-lg shadow-brand-500/25 hover:scale-[1.01] active:scale-[0.99] border border-white/40'
                }`}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Analyzing handwriting OCR...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Extract Digital Text</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Tips Card */}
          <div className="glass-panel-subtle rounded-3xl p-5 text-xs text-slate-500 border border-white/80">
            <div className="font-bold text-slate-700 flex items-center gap-1.5 mb-2">
              <Lightbulb className="w-4 h-4 text-amber-500" /> Tips for best OCR results
            </div>
            <ul className="list-disc list-inside space-y-1">
              <li>Ensure good contrast between ink and paper.</li>
              <li>Avoid heavy shadows across the handwriting lines.</li>
              <li>Images with crisp focus yield the highest character fidelity.</li>
            </ul>
          </div>
        </div>

        {/* Right Column: Extracted Text Editor & Actions */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="glass-panel rounded-3xl border border-white/80 shadow-xl p-6 sm:p-7 flex flex-col min-h-[560px]">
            {/* Editor Header & Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/60 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <h3 className="text-sm font-bold text-slate-900">Extracted Digital Text</h3>
                {ocrEngine && (
                  <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200 text-[11px] font-bold">
                    {ocrEngine === 'gemini_vision'
                      ? 'Gemini Vision'
                      : ocrEngine === 'ocr_space_v2'
                      ? 'Deep OCR V2'
                      : 'Tesseract.js'}
                  </span>
                )}
                {confidence !== null && ocrEngine === 'tesseract' && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                    {confidence}% confidence
                  </span>
                )}
              </div>

              {/* Quick Text Transforms */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setResultText((t) => t.toUpperCase())}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-white/80 hover:bg-white text-slate-700 rounded-lg transition-colors border border-slate-200 shadow-sm"
                  title="Convert to UPPERCASE"
                >
                  AA
                </button>
                <button
                  type="button"
                  onClick={() => setResultText((t) => t.toLowerCase())}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-white/80 hover:bg-white text-slate-700 rounded-lg transition-colors border border-slate-200 shadow-sm"
                  title="Convert to lowercase"
                >
                  aa
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResultText((t) =>
                      t
                        .split('\n')
                        .filter((l) => l.trim() !== '')
                        .join('\n')
                    );
                    showToast('Removed empty lines.', 'info');
                  }}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-white/80 hover:bg-white text-slate-700 rounded-lg transition-colors flex items-center gap-1 border border-slate-200 shadow-sm"
                  title="Remove blank lines"
                >
                  <AlignJustify className="w-3 h-3" /> Clean
                </button>
              </div>
            </div>

            {/* Editable Textarea */}
            <div className="flex-1 flex flex-col relative">
              <textarea
                value={resultText}
                onChange={(e) => setResultText(e.target.value)}
                className="flex-1 w-full min-h-[340px] p-4 glass-input rounded-2xl text-slate-800 font-mono text-sm leading-relaxed focus:outline-none transition-all resize-y shadow-inner border border-slate-200 placeholder-slate-400"
                placeholder="Extracted digital text will appear here once you click 'Extract Digital Text'. You can also edit and format it freely..."
              />
            </div>

            {/* Text Statistics Footnote */}
            <div className="flex items-center justify-between text-xs text-slate-500 py-3 border-b border-slate-200/60">
              <div className="font-medium">
                <span className="font-bold text-slate-800">{charCount.toLocaleString()}</span>{' '}
                characters &bull;{' '}
                <span className="font-bold text-slate-800">{wordCount.toLocaleString()}</span> words
              </div>
              <div className="hidden sm:inline font-medium">Est. read: ~{readMinutes} min</div>
            </div>

            {/* Primary Actions Bar */}
            <div className="pt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white/90 hover:bg-white text-slate-800 text-xs font-bold rounded-xl transition-all border border-slate-200 shadow-sm active:scale-95"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Text</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white/90 hover:bg-white text-slate-800 text-xs font-bold rounded-xl transition-all border border-slate-200 shadow-sm active:scale-95"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .TXT</span>
                </button>

                <button
                  type="button"
                  disabled={isExportingDocx}
                  onClick={handleDownloadDocx}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold rounded-xl transition-all active:scale-95 shadow-sm disabled:opacity-60"
                  title="Download Microsoft Word Document"
                >
                  {isExportingDocx ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileText className="w-3.5 h-3.5" />
                  )}
                  <span>Download .DOCX</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSendToHandwriting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-xs font-bold rounded-xl shadow-md shadow-amber-500/20 transition-all hover:scale-[1.02] border border-white/40 active:scale-95"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>Send to Handwriting PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setResultText('');
                    setConfidence(null);
                    setOcrEngine(null);
                  }}
                  className="p-2.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors border border-transparent hover:border-rose-100"
                  title="Clear Text"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
