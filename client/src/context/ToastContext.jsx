import { createContext, useCallback, useContext, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, Loader2, X } from 'lucide-react';

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: { bg: 'bg-emerald-600 text-white', Icon: CheckCircle2, spin: false },
  error: { bg: 'bg-rose-600 text-white', Icon: AlertTriangle, spin: false },
  info: { bg: 'bg-slate-900 text-white', Icon: Info, spin: false },
  loading: { bg: 'bg-brand-600 text-white', Icon: Loader2, spin: true },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);

      if (type !== 'loading') {
        setTimeout(() => {
          removeToast(id);
        }, 4000);
      }

      return id;
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, removeToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-6 right-6 z-50 flex flex-col gap-2.5 max-w-md pointer-events-none"
      >
        {toasts.map(({ id, message, type }) => {
          const cfg = TOAST_STYLES[type] || TOAST_STYLES.info;
          const IconComponent = cfg.Icon;
          return (
            <div
              key={id}
              className={`${cfg.bg} shadow-xl px-4 py-3 rounded-2xl flex items-center gap-3 text-xs font-semibold pointer-events-auto border border-white/20 transition-all duration-300`}
            >
              <IconComponent className={`w-4 h-4 flex-shrink-0 ${cfg.spin ? 'animate-spin' : ''}`} />
              <span className="flex-1">{message}</span>
              {type !== 'loading' && (
                <button
                  type="button"
                  onClick={() => removeToast(id)}
                  className="opacity-70 hover:opacity-100 transition-opacity"
                  aria-label="Dismiss notification"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
