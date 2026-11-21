import { FileText, X } from 'lucide-react';
import type { PdfSource } from '../hooks/usePdfLibrary';
import { formatBytes, plural } from '../lib/files';

export function FileChips({ sources, onRemove }: { sources: PdfSource[]; onRemove: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {sources.map((s) => (
        <span
          key={s.id}
          className="animate-fade-up inline-flex max-w-full items-center gap-2 rounded-xl border border-white/10 bg-slate-900/70 py-1 pl-2 pr-1.5 text-sm"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: `${s.color}26`, color: s.color }}>
            <FileText className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block max-w-[14rem] truncate font-semibold text-slate-200">{s.name}</span>
            <span className="block text-[11px] text-slate-500">
              {plural(s.pageCount, 'hoja')} · {formatBytes(s.size)}
            </span>
          </span>
          <button
            type="button"
            onClick={() => onRemove(s.id)}
            className="rounded-lg p-1 text-slate-500 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
            aria-label={`Quitar ${s.name}`}
            title="Quitar archivo"
          >
            <X className="h-4 w-4" />
          </button>
        </span>
      ))}
    </div>
  );
}
