import type { ReactNode } from 'react';
import { Check } from 'lucide-react';

interface PageCardProps {
  thumb?: string;
  rotation?: number;
  color: string;
  /** Big number shown on the badge (position in the output). */
  badge?: string | number;
  caption: string;
  subcaption?: string;
  selected?: boolean;
  selectable?: boolean;
  dragging?: boolean;
  overlay?: boolean;
  actions?: ReactNode;
  onClick?: () => void;
  compact?: boolean;
}

/** Thumbnail card for a single PDF page or image. */
export function PageCard({
  thumb,
  rotation = 0,
  color,
  badge,
  caption,
  subcaption,
  selected,
  selectable,
  dragging,
  overlay,
  actions,
  onClick,
  compact,
}: PageCardProps) {
  const sideways = rotation % 180 !== 0;

  return (
    <div
      onClick={onClick}
      className={`group relative flex select-none flex-col overflow-hidden rounded-2xl border bg-slate-900/70 transition-all duration-200 ${
        selectable ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
      } ${dragging ? 'opacity-30' : ''} ${
        overlay ? 'rotate-2 scale-105 border-brand-400 shadow-2xl shadow-brand-500/40' : ''
      } ${
        selected
          ? 'border-brand-400 ring-2 ring-brand-400/60 shadow-lg shadow-brand-500/20'
          : 'border-slate-800 hover:border-slate-600 hover:shadow-xl hover:shadow-black/30'
      }`}
    >
      <div className={`relative flex items-center justify-center overflow-hidden bg-slate-800/60 ${compact ? 'aspect-square p-1.5' : 'aspect-[3/4] p-3'}`}>
        {thumb ? (
          <img
            src={thumb}
            alt={caption}
            draggable={false}
            className="max-h-full max-w-full rounded-sm bg-white object-contain shadow-md transition-transform duration-300"
            style={{ transform: `rotate(${rotation}deg) scale(${sideways ? 0.75 : 1})` }}
          />
        ) : (
          <div className="h-full w-full animate-pulse rounded-sm bg-slate-700/50" />
        )}

        {badge !== undefined && (
          <span
            className={`absolute left-1.5 top-1.5 flex items-center justify-center rounded-lg px-1.5 font-bold text-white shadow-md ${compact ? 'h-5 min-w-5 text-[10px]' : 'h-7 min-w-7 text-xs'}`}
            style={{ backgroundColor: color }}
          >
            {badge}
          </span>
        )}

        {selectable && (
          <span
            className={`absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full border-2 transition-all ${
              selected ? 'scale-110 border-brand-400 bg-brand-500 text-white' : 'border-white/60 bg-slate-900/50 text-transparent group-hover:border-white'
            }`}
          >
            <Check className="h-4 w-4" strokeWidth={3} />
          </span>
        )}

        {selectable && !selected && thumb && (
          <span className="absolute inset-0 bg-slate-950/30 transition-colors group-hover:bg-transparent" />
        )}
      </div>

      <div className={`flex items-center gap-2 border-t border-white/5 ${compact ? 'px-2 py-1' : 'px-2.5 py-2'}`}>
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-slate-200">{caption}</p>
          {subcaption && !compact && <p className="truncate text-[11px] text-slate-500">{subcaption}</p>}
        </div>
        {actions && (
          <div className="flex shrink-0 items-center" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

export function IconAction({ onClick, label, children, danger }: { onClick: () => void; label: string; children: ReactNode; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 ${danger ? 'hover:text-rose-400' : 'hover:text-white'}`}
    >
      {children}
    </button>
  );
}
