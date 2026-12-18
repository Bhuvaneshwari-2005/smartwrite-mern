import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Feather, History, Home, Menu, PenTool, ScanText, Sparkles, X } from 'lucide-react';
import { API_BASE_URL, getHealth } from '../api/client';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, activeClass: 'bg-white text-slate-900 shadow-sm border border-slate-200/60', iconColor: 'text-slate-400', hoverClass: 'hover:text-slate-900' },
  { to: '/to-digital', label: 'OCR (H → Digital)', icon: ScanText, activeClass: 'bg-white text-brand-600 shadow-sm border border-brand-200/60', iconColor: 'text-brand-500', hoverClass: 'hover:text-brand-600' },
  { to: '/to-handwriting', label: 'Cursive PDF Studio', icon: PenTool, activeClass: 'bg-white text-amber-600 shadow-sm border border-amber-200/60', iconColor: 'text-amber-500', hoverClass: 'hover:text-amber-600' },
  { to: '/history', label: 'Logs', icon: History, activeClass: 'bg-white text-slate-900 shadow-sm border border-slate-200/60', iconColor: 'text-slate-400', hoverClass: 'hover:text-slate-900' },
];

export default function Layout() {
  const [engineOnline, setEngineOnline] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    getHealth()
      .then((res) => {
        if (active) setEngineOnline(res?.status === 'healthy');
      })
      .catch(() => {
        if (active) setEngineOnline(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="bg-[#f6f8fc] text-slate-800 min-h-screen flex flex-col antialiased bg-grid-pattern relative">
      {/* Ambient Luminous Pastel Aurora Mesh Orbs */}
      <div className="aurora-bg">
        <div className="orb-1" />
        <div className="orb-2" />
        <div className="orb-3" />
      </div>

      {/* Navigation Bar (Frosted Crystal Glassmorphism) */}
      <header className="sticky top-0 z-50 glass-panel border-b border-white/80 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center text-white font-bold shadow-md shadow-brand-500/20 group-hover:scale-105 transition-transform duration-200 border border-white/40">
              <Feather className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight text-slate-900 group-hover:text-brand-600 transition-colors">
                  SmartWrite
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
                  MERN Pro
                </span>
              </div>
              <span className="text-[11px] text-slate-500 font-medium hidden sm:inline">
                Handwriting &amp; Digital OCR Studio
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links in Frosted Capsule */}
          <nav className="hidden md:flex items-center gap-1.5 p-1 rounded-2xl glass-panel-subtle shadow-inner border border-white/60">
            {NAV_ITEMS.map(({ to, label, icon: Icon, activeClass, iconColor, hoverClass }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 ${
                    isActive
                      ? activeClass
                      : `text-slate-600 ${hoverClass} hover:bg-white/80`
                  }`
                }
              >
                <Icon className={`w-3.5 h-3.5 ${iconColor}`} />
                {label}
              </NavLink>
            ))}
          </nav>

          {/* Action & Engine Status Pill */}
          <div className="flex items-center gap-3">
            <div
              className={`hidden lg:flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-semibold ${
                engineOnline === false
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  engineOnline === false ? 'bg-rose-500' : 'bg-emerald-500 animate-pulse'
                }`}
              />
              <span>
                {engineOnline === null
                  ? 'Checking API...'
                  : engineOnline
                  ? 'Engine Online'
                  : 'API Offline'}
              </span>
            </div>

            <Link
              to="/to-handwriting"
              className="hidden sm:inline-flex items-center gap-2 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md shadow-brand-500/25 transition-all hover:scale-[1.02] border border-white/40"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Create PDF</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-xl glass-panel-subtle text-slate-700 border border-white/70"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden px-4 pb-4 pt-2 border-t border-white/60 flex flex-col gap-1.5">
            {NAV_ITEMS.map(({ to, label, icon: Icon, activeClass, iconColor }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `px-3.5 py-2.5 text-xs font-semibold rounded-xl transition-all flex items-center gap-2 ${
                    isActive ? activeClass : 'text-slate-600 hover:bg-white/70'
                  }`
                }
              >
                <Icon className={`w-4 h-4 ${iconColor}`} />
                {label}
              </NavLink>
            ))}
          </div>
        )}
      </header>

      {/* Main Body Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 relative z-10">
        <Outlet />
      </main>

      {/* Enterprise Glassmorphic Footer */}
      <footer className="glass-panel border-t border-white/80 mt-auto py-10 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-brand-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-sm">
              SW
            </div>
            <div>
              <span className="font-bold text-slate-800">SmartWrite MERN Pro</span>
              <span className="mx-2 text-slate-300">&bull;</span>
              <span>Crystal Glass Edition &bull; Node.js A4 PDFKit &amp; Tesseract.js Engine</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 font-medium text-slate-600">
            <Link to="/to-digital" className="hover:text-brand-600 transition-colors">
              Tesseract.js OCR
            </Link>
            <Link to="/to-handwriting" className="hover:text-amber-600 transition-colors">
              PDFKit Cursive Renderer
            </Link>
            <Link to="/history" className="hover:text-brand-600 transition-colors">
              MongoDB Audit History
            </Link>
            <a
              href={`${API_BASE_URL}/health`}
              target="_blank"
              rel="noreferrer"
              className="hover:text-emerald-600 transition-colors"
            >
              API Diagnostics
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
