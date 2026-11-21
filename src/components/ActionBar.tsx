import type { ReactNode } from 'react';

/** Sticky bottom bar that holds the primary action of each tool. */
export function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-4 z-30 mt-5">
      <div className="animate-fade-up flex flex-col items-stretch gap-3 rounded-2xl border border-white/10 bg-slate-900/85 p-3 shadow-2xl shadow-black/50 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between sm:p-4">
        {children}
      </div>
    </div>
  );
}

interface PrimaryButtonProps {
  onClick: () => void;
  disabled?: boolean;
  busy?: boolean;
  icon: ReactNode;
  children: ReactNode;
}

export function PrimaryButton({ onClick, disabled, busy, icon, children }: PrimaryButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || busy}
      className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-fuchsia-600 px-7 py-3.5 text-base font-bold text-white shadow-lg shadow-brand-600/30 transition-all hover:scale-[1.02] hover:from-brand-500 hover:to-fuchsia-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-400 disabled:shadow-none disabled:hover:scale-100"
    >
      {busy ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : icon}
      {children}
    </button>
  );
}

export function GhostButton({ onClick, icon, children, danger }: { onClick: () => void; icon: ReactNode; children: ReactNode; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-400 transition-colors hover:bg-white/5 ${
        danger ? 'hover:text-rose-300' : 'hover:text-white'
      }`}
    >
      {icon}
      {children}
    </button>
  );
}
