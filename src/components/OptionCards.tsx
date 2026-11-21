import type { LucideIcon } from 'lucide-react';

export interface Option<T extends string> {
  value: T;
  label: string;
  hint?: string;
  icon: LucideIcon;
}

interface OptionCardsProps<T extends string> {
  label?: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  columns?: 2 | 3;
  /** Smaller buttons for tight layouts. */
  dense?: boolean;
}

/** Segmented control made of large, tappable cards. */
export function OptionCards<T extends string>({ label, options, value, onChange, columns = 3, dense }: OptionCardsProps<T>) {
  return (
    <fieldset className="flex min-w-0 flex-col">
      {label && <legend className={`text-xs font-bold uppercase tracking-wider text-slate-400 ${dense ? 'mb-1.5' : 'mb-2'}`}>{label}</legend>}
      <div className={`grid gap-2 ${columns === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {options.map(({ value: v, label: l, hint, icon: Icon }) => {
          const active = v === value;
          return (
            <button
              key={v}
              type="button"
              onClick={() => onChange(v)}
              aria-pressed={active}
              className={`flex flex-col items-center rounded-xl border text-center transition-all ${dense ? 'gap-1 px-1.5 py-2' : 'gap-1.5 p-3'} ${
                active
                  ? 'border-brand-400 bg-brand-500/15 text-white ring-1 ring-brand-400/40'
                  : 'border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-600 hover:text-slate-200'
              }`}
            >
              <Icon className={`${dense ? 'h-4 w-4' : 'h-5 w-5'} ${active ? 'text-brand-300' : ''}`} />
              <span className={`font-semibold leading-tight ${dense ? 'text-xs' : 'text-xs sm:text-sm'}`}>{l}</span>
              {hint && <span className={`leading-tight text-slate-500 ${dense ? 'text-[10px]' : 'text-[10px] sm:text-[11px]'}`}>{hint}</span>}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
