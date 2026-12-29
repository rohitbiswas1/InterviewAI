import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../contexts/AppContext';
import {
  BarChart3,
  FileSearch,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Moon,
  Sparkles,
  Sun,
  Target,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';

interface NavLink {
  path: string;
  /** Short single-line label shown in the bar. */
  label: string;
  /** Full name, used as tooltip and in the mobile drawer. */
  fullLabel: string;
  icon: LucideIcon;
}

const navLinks: NavLink[] = [
  { path: '/dashboard', label: 'Dashboard', fullLabel: 'Dashboard', icon: LayoutDashboard },
  { path: '/resume', label: 'Resume', fullLabel: 'Resume', icon: FileText },
  { path: '/job-description', label: 'JD Match', fullLabel: 'Job Description', icon: FileSearch },
  { path: '/ats-score', label: 'ATS', fullLabel: 'ATS Score', icon: Target },
  { path: '/interview', label: 'Interview', fullLabel: 'Interview', icon: Mic },
  { path: '/career-coach', label: 'Coach', fullLabel: 'Career Coach', icon: Sparkles },
  { path: '/analytics', label: 'Analytics', fullLabel: 'Analytics', icon: BarChart3 },
  { path: '/history', label: 'History', fullLabel: 'History', icon: History },
];

export default function Navbar() {
  const { user, logout, isAuthenticated, darkMode, toggleDarkMode } = useApp();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!isAuthenticated) return null;

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/80 shadow-[0_4px_24px_rgba(15,18,40,0.06)] backdrop-blur-xl dark:border-white/10 dark:bg-[#141830]/70 dark:shadow-[0_4px_24px_rgba(0,0,0,0.25)] dark:backdrop-blur-2xl">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center gap-3">
          {/* Logo */}
          <Link to="/dashboard" className="flex shrink-0 items-center gap-2.5" aria-label="InterviewAI home">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-indigo-500/30 ring-1 ring-white/20">
              <Sparkles className="h-5 w-5 text-white" strokeWidth={2.2} />
            </div>
            <span className="hidden whitespace-nowrap text-lg font-semibold tracking-tight text-slate-800 dark:text-slate-100 min-[420px]:block">
              InterviewAI
            </span>
          </Link>

          {/* Desktop / tablet nav: icons only on lg, icon + label on xl */}
          <div className="mx-auto hidden items-center gap-1 lg:flex" role="navigation" aria-label="Primary">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              const Icon = link.icon;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  title={link.fullLabel}
                  aria-label={link.fullLabel}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sm font-medium transition-all duration-200 xl:px-3.5 ${
                    isActive
                      ? 'text-white shadow-[0_6px_20px_rgba(124,58,237,0.45),inset_0_1px_0_rgba(255,255,255,0.35)]'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.07] dark:hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 ring-1 ring-white/25"
                    />
                  )}
                  <Icon className="relative z-10 h-[18px] w-[18px] shrink-0" strokeWidth={2} />
                  <span className="relative z-10 hidden whitespace-nowrap xl:inline">{link.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Right side */}
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 lg:ml-0">
            <button
              onClick={toggleDarkMode}
              className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.07]"
              aria-label="Toggle dark mode"
              title="Toggle theme"
            >
              {darkMode ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5" />}
            </button>

            {user && (
              <div className="hidden items-center gap-2 pl-1 md:flex" title={user.name}>
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-indigo-500 text-sm font-bold text-white shadow-md shadow-indigo-500/30 ring-1 ring-white/25">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="hidden max-w-[120px] truncate whitespace-nowrap text-sm font-medium text-slate-700 dark:text-slate-200 2xl:block">
                  {user.name}
                </span>
              </div>
            )}

            <button
              onClick={logout}
              title="Logout"
              className="flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.07] dark:hover:text-white"
            >
              <LogOut className="h-[18px] w-[18px] shrink-0" />
              <span className="hidden whitespace-nowrap sm:inline">Logout</span>
            </button>

            <button
              className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.07] lg:hidden"
              onClick={() => setMobileOpen((open) => !open)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile / tablet drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="overflow-hidden border-t border-slate-200/70 dark:border-white/10 lg:hidden"
          >
            <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-1 px-4 py-3 min-[480px]:grid-cols-2 sm:px-6">
              {navLinks.map((link) => {
                const isActive = location.pathname === link.path;
                const Icon = link.icon;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={() => setMobileOpen(false)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex h-11 items-center gap-3 whitespace-nowrap rounded-xl px-3.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-[0_6px_20px_rgba(124,58,237,0.4),inset_0_1px_0_rgba(255,255,255,0.35)] ring-1 ring-white/25'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.07] dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" strokeWidth={2} />
                    <span className="whitespace-nowrap">{link.fullLabel}</span>
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
