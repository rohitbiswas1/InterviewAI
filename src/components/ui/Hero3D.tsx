import { useRef, type PointerEvent } from 'react';
import { Mic, Target, BarChart3, Sparkles } from 'lucide-react';

/**
 * Floating layered-glass 3D hero visual (pure CSS 3D, no library).
 * - Gentle auto-float + slow sway on every device (mobile included).
 * - On PC, the whole stack parallaxes softly toward the pointer.
 * - Touch: no pointer tracking, auto-float only.
 * - prefers-reduced-motion: fully static (see index.css).
 */
export default function Hero3D() {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef<number | null>(null);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty('--hero-ry', `${(px * 14).toFixed(2)}deg`);
      el.style.setProperty('--hero-rx', `${(-py * 10).toFixed(2)}deg`);
    });
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    if (frame.current) cancelAnimationFrame(frame.current);
    el.style.setProperty('--hero-ry', '0deg');
    el.style.setProperty('--hero-rx', '0deg');
  };

  return (
    <div
      className="hero3d-scene mx-auto mt-16 w-full max-w-2xl px-2"
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      aria-hidden="true"
    >
      <div ref={ref} className="hero3d-stack">
        {/* Back glow plate */}
        <div className="hero3d-layer hero3d-glow" />

        {/* Main glass interview card */}
        <div className="hero3d-layer hero3d-main glass rounded-3xl p-5 sm:p-7 text-left">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-violet-600 dark:text-violet-300">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
              </span>
              AI Mock Interview · Live
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Q 3 / 10</span>
          </div>
          <p className="mt-4 text-base sm:text-xl font-semibold text-slate-800 dark:text-slate-100 leading-snug">
            “Tell me about a project where you used AI to solve a real problem.”
          </p>
          <div className="mt-5 flex items-end gap-1.5 h-10" aria-hidden="true">
            {[0.45, 0.8, 0.6, 1, 0.7, 0.95, 0.55, 0.85, 0.65, 0.9, 0.5, 0.75, 0.6, 1, 0.7, 0.55].map((h, i) => (
              <span
                key={i}
                className="hero3d-wave w-1.5 sm:w-2 rounded-full bg-gradient-to-t from-violet-500 to-fuchsia-400"
                style={{ height: `${h * 100}%`, animationDelay: `${i * 0.09}s` }}
              />
            ))}
            <span className="ml-3 inline-flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              <Mic className="w-4 h-4 text-violet-500" /> Listening…
            </span>
          </div>
          <div className="mt-5">
            <div className="flex justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Answer score</span>
              <span className="text-emerald-500 font-bold">8.6 / 10</span>
            </div>
            <div className="mt-1.5 h-2 rounded-full bg-slate-200/70 dark:bg-white/10 overflow-hidden">
              <div className="hero3d-score h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-emerald-400" />
            </div>
          </div>
        </div>

        {/* Floating chip: ATS */}
        <div className="hero3d-layer hero3d-chip hero3d-chip-ats glass rounded-2xl px-4 py-3 flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white shrink-0">
            <Target className="w-5 h-5" />
          </span>
          <span className="text-left">
            <span className="block text-sm font-bold text-slate-800 dark:text-slate-100 leading-tight">ATS 92%</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400 leading-tight">Resume match</span>
          </span>
        </div>

        {/* Floating chip: analytics */}
        <div className="hero3d-layer hero3d-chip hero3d-chip-stats glass rounded-2xl px-4 py-3 flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center text-white shrink-0">
            <BarChart3 className="w-5 h-5" />
          </span>
          <span className="text-left">
            <span className="block text-sm font-bold text-slate-800 dark:text-slate-100 leading-tight">+38%</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400 leading-tight">Confidence</span>
          </span>
        </div>

        {/* Floating chip: AI feedback */}
        <div className="hero3d-layer hero3d-chip hero3d-chip-ai glass rounded-2xl px-4 py-3 hidden sm:flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center text-white shrink-0">
            <Sparkles className="w-5 h-5" />
          </span>
          <span className="text-left">
            <span className="block text-sm font-bold text-slate-800 dark:text-slate-100 leading-tight">Great structure!</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400 leading-tight">AI feedback</span>
          </span>
        </div>
      </div>
    </div>
  );
}
