import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Edit3,
  FolderClock,
  History,
  Inbox,
  Loader2,
  PenTool,
  Pin,
  Plus,
  RefreshCw,
  ScanText,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  clearConversions,
  createConversion,
  deleteConversion,
  getConversions,
  getDownloadUrl,
  updateConversion,
} from '../api/client';
import { useToast } from '../context/ToastContext';

export default function HistoryPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [entries, setEntries] = useState([]);
  const [stats, setStats] = useState({ total: 0, ocrCount: 0, handwritingCount: 0 });
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [isClearing, setIsClearing] = useState(false);

  // Edit modal / inline state for PATCH
  const [editingEntry, setEditingEntry] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editText, setEditText] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Quick Add Note modal state for POST
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newText, setNewText] = useState('');
  const [newType, setNewType] = useState('handwriting_to_digital');
  const [isCreating, setIsCreating] = useState(false);

  const fetchHistory = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const data = await getConversions({
        type: activeFilter,
        search: searchQuery.trim() || undefined,
      });
      setEntries(data.conversions || []);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [activeFilter, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchHistory();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchHistory]);

  const handleCopy = async (text) => {
    await navigator.clipboard.writeText(text);
    showToast('Copied history text to clipboard!', 'success');
  };

  const handleTogglePin = async (entry) => {
    setBusyId(entry._id);
    try {
      const data = await updateConversion(entry._id, { isPinned: !entry.isPinned });
      setEntries((prev) =>
        prev
          .map((item) => (item._id === entry._id ? data.conversion : item))
          .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
      );
      showToast(data.conversion.isPinned ? 'Pinned record.' : 'Unpinned record.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteOne = async (id) => {
    setBusyId(id);
    try {
      await deleteConversion(id);
      showToast('Conversion record deleted.', 'success');
      await fetchHistory();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Are you sure you want to permanently clear all conversion history records?')) {
      return;
    }
    setIsClearing(true);
    try {
      await clearConversions();
      setEntries([]);
      setStats({ total: 0, ocrCount: 0, handwritingCount: 0 });
      showToast('All history logs cleared!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsClearing(false);
    }
  };

  const openEditModal = (entry) => {
    setEditingEntry(entry);
    setEditTitle(entry.title || '');
    setEditText(entry.text || '');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingEntry || !editText.trim()) {
      showToast('Text cannot be empty.', 'error');
      return;
    }

    setIsSavingEdit(true);
    try {
      const data = await updateConversion(editingEntry._id, {
        title: editTitle.trim(),
        text: editText.trim(),
      });
      setEntries((prev) =>
        prev.map((item) => (item._id === editingEntry._id ? data.conversion : item))
      );
      setEditingEntry(null);
      showToast('Conversion updated in MongoDB!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleCreateNote = async (e) => {
    e.preventDefault();
    if (!newText.trim()) {
      showToast('Note text cannot be empty.', 'error');
      return;
    }

    setIsCreating(true);
    try {
      await createConversion({
        type: newType,
        title: newTitle.trim(),
        text: newText.trim(),
      });
      setShowAddModal(false);
      setNewTitle('');
      setNewText('');
      showToast('Saved new note to MongoDB history!', 'success');
      await fetchHistory();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 text-brand-700 font-bold text-xs mb-2 border border-brand-200">
            <History className="w-3.5 h-3.5" /> MongoDB Persistent Audit Trail
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Conversion History &amp; Logs
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review, search, edit, pin, copy, delete, and re-download past OCR scans and handwriting PDFs.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-brand-700 bg-brand-50 hover:bg-brand-100 border border-brand-200 transition-all shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> New Note
          </button>

          {stats.total > 0 && (
            <button
              type="button"
              disabled={isClearing}
              onClick={handleClearAll}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-all shadow-sm disabled:opacity-60"
            >
              {isClearing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Trash2 className="w-3.5 h-3.5" />
              )}
              <span>Clear All History</span>
            </button>
          )}
        </div>
      </div>

      {/* Overview Metrics Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="glass-panel p-5 rounded-2xl border border-white/80 shadow-md flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Total Records
            </div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{stats.total}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center font-bold">
            <FolderClock className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-white/80 shadow-md flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-brand-600 uppercase tracking-wider">
              OCR Scans
            </div>
            <div className="text-2xl font-extrabold text-brand-700 mt-1">{stats.ocrCount}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center font-bold border border-brand-200">
            <ScanText className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-white/80 shadow-md flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-amber-600 uppercase tracking-wider">
              Handwriting PDFs
            </div>
            <div className="text-2xl font-extrabold text-amber-700 mt-1">
              {stats.handwritingCount}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold border border-amber-200">
            <PenTool className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="glass-panel rounded-2xl border border-white/80 shadow-md p-3 mb-6 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 w-full sm:w-auto flex-wrap">
          {[
            { key: 'all', label: `All (${stats.total})` },
            { key: 'handwriting_to_digital', label: 'OCR Scans' },
            { key: 'digital_to_handwriting', label: 'Handwriting PDFs' },
          ].map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => setActiveFilter(pill.key)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeFilter === pill.key
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white/80 text-slate-600 hover:bg-white border border-slate-200'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search history content..."
            className="w-full pl-9 pr-3 py-1.5 glass-input rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Inline Error State */}
      {errorMessage && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={fetchHistory}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-rose-700 border border-rose-200 font-bold hover:bg-rose-100"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {isLoading ? (
        <div className="glass-panel rounded-3xl border border-white/80 shadow-xl p-16 flex flex-col items-center justify-center text-center">
          <Loader2 className="w-8 h-8 text-brand-600 animate-spin mb-3" />
          <p className="text-xs font-semibold text-slate-500">Loading conversion logs from MongoDB...</p>
        </div>
      ) : entries.length === 0 ? (
        /* Empty State */
        <div className="glass-panel rounded-3xl border border-white/80 shadow-xl p-16 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-4 shadow-inner">
            <Inbox className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800 mb-1">
            {searchQuery || activeFilter !== 'all' ? 'No Matching Records' : 'No Activity Logged Yet'}
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mb-6">
            {searchQuery || activeFilter !== 'all'
              ? 'Try clearing your search filter or switching tabs.'
              : 'Conversions performed via the OCR studio or Cursive PDF studio will be preserved here.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/to-digital"
              className="px-5 py-2.5 bg-gradient-to-r from-brand-600 to-indigo-600 text-white rounded-xl text-xs font-bold hover:scale-[1.02] transition-all shadow-md shadow-brand-500/25 border border-white/40"
            >
              Run OCR Scan
            </Link>
            <Link
              to="/to-handwriting"
              className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl text-xs font-bold hover:scale-[1.02] transition-all shadow-md shadow-amber-500/25 border border-white/40"
            >
              Create Handwriting PDF
            </Link>
          </div>
        </div>
      ) : (
        /* History Items List */
        <div className="flex flex-col gap-4">
          {entries.map((entry) => {
            const isOcr = entry.type === 'handwriting_to_digital';
            const formattedTime = new Date(entry.createdAt).toLocaleString();
            const isBusy = busyId === entry._id;

            return (
              <div
                key={entry._id}
                className={`glass-panel rounded-2xl border shadow-md p-6 hover-lift flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 ${
                  entry.isPinned ? 'border-amber-300/90 ring-1 ring-amber-200' : 'border-white/80'
                }`}
              >
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 shadow-inner border ${
                      isOcr
                        ? 'bg-brand-50 text-brand-600 border-brand-200'
                        : 'bg-amber-50 text-amber-600 border-amber-200'
                    }`}
                  >
                    {isOcr ? <ScanText className="w-5 h-5" /> : <PenTool className="w-5 h-5" />}
                  </div>

                  <div className="flex flex-col flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                          isOcr
                            ? 'bg-brand-50 text-brand-700 border-brand-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {isOcr ? 'OCR Scan' : 'Handwriting PDF'}
                      </span>

                      {entry.isPinned && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                          Pinned
                        </span>
                      )}

                      {entry.title && (
                        <span className="text-xs font-bold text-slate-800 truncate max-w-xs">
                          {entry.title}
                        </span>
                      )}

                      <span className="text-xs text-slate-400">&bull; {formattedTime}</span>
                      <span className="text-xs text-slate-400">&bull; {entry.charCount} chars</span>
                      {entry.meta?.pageCount && (
                        <span className="text-xs text-slate-400">
                          &bull; {entry.meta.pageCount} page(s)
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-700 font-normal leading-relaxed line-clamp-2">
                      &ldquo;{entry.preview}&rdquo;
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-100 flex-shrink-0">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleTogglePin(entry)}
                    className={`p-2 rounded-xl text-xs font-bold transition-colors border shadow-sm ${
                      entry.isPinned
                        ? 'bg-amber-50 text-amber-600 border-amber-200'
                        : 'bg-white/90 hover:bg-white text-slate-500 border-slate-200'
                    }`}
                    title={entry.isPinned ? 'Unpin' : 'Pin to top'}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(entry)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-white/90 hover:bg-white text-slate-700 transition-colors border border-slate-200 shadow-sm"
                    title="Edit title or text"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopy(entry.text)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-white/90 hover:bg-white text-slate-700 transition-colors border border-slate-200 shadow-sm"
                    title="Copy Text"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      navigate('/to-handwriting', { state: { transferredText: entry.text } })
                    }
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-700 transition-colors border border-amber-200 shadow-sm"
                    title="Open in Handwriting Studio"
                  >
                    <PenTool className="w-3.5 h-3.5" /> Studio
                  </button>

                  {entry.pdfFilename && (
                    <a
                      href={getDownloadUrl(entry.pdfFilename)}
                      download={entry.pdfFilename}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-md shadow-emerald-600/20 transition-all hover:scale-105 border border-white/40"
                    >
                      <Download className="w-3.5 h-3.5" /> PDF
                    </a>
                  )}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDeleteOne(entry._id)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors disabled:opacity-50"
                    title="Delete record"
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Modal (PATCH) */}
      {editingEntry && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="glass-panel rounded-3xl border border-white/90 shadow-2xl max-w-lg w-full p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200/70 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Edit Conversion Record</h3>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">Title</label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                maxLength={120}
                className="w-full glass-input rounded-xl px-3.5 py-2 text-xs focus:outline-none"
                placeholder="Optional note title"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">Text Content</label>
              <textarea
                rows={7}
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="w-full glass-input rounded-xl p-3 text-xs font-mono leading-relaxed focus:outline-none"
                required
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-white/80 border border-slate-200 hover:bg-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingEdit}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white bg-brand-600 hover:bg-brand-500 shadow-md disabled:opacity-60"
              >
                {isSavingEdit ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Note Modal (POST) */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateNote}
            className="glass-panel rounded-3xl border border-white/90 shadow-2xl max-w-lg w-full p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200/70 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Create New Note Record</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">Record Type</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value)}
                className="w-full glass-input rounded-xl px-3.5 py-2 text-xs font-semibold focus:outline-none"
              >
                <option value="handwriting_to_digital">OCR / Digital Note</option>
                <option value="digital_to_handwriting">Handwriting Draft</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">Title</label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                maxLength={120}
                className="w-full glass-input rounded-xl px-3.5 py-2 text-xs focus:outline-none"
                placeholder="e.g., Physics Lecture Notes"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">Note Text</label>
              <textarea
                rows={6}
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                className="w-full glass-input rounded-xl p-3 text-xs font-mono leading-relaxed focus:outline-none"
                placeholder="Write or paste note content..."
                required
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-white/80 border border-slate-200 hover:bg-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isCreating}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white bg-brand-600 hover:bg-brand-500 shadow-md disabled:opacity-60"
              >
                {isCreating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                <span>Create Record</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
