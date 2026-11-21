import { useRef, useState, type DragEvent } from 'react';
import { Plus, UploadCloud, type LucideIcon } from 'lucide-react';

interface DropZoneProps {
  accept: string;
  onFiles: (files: File[]) => void;
  title: string;
  hint: string;
  formats: string[];
  icon?: LucideIcon;
  /** Small inline button-style variant used once files are loaded. */
  compact?: boolean;
  compactLabel?: string;
}

export function DropZone({
  accept,
  onFiles,
  title,
  hint,
  formats,
  icon: Icon = UploadCloud,
  compact,
  compactLabel = 'Agregar más',
}: DropZoneProps) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const depth = useRef(0);

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    depth.current = 0;
    setOver(false);
    if (e.dataTransfer.files.length) onFiles(Array.from(e.dataTransfer.files));
  };

  const dragProps = {
    onDragEnter: (e: DragEvent) => {
      e.preventDefault();
      depth.current++;
      setOver(true);
    },
    onDragOver: (e: DragEvent) => e.preventDefault(),
    onDragLeave: () => {
      if (--depth.current <= 0) setOver(false);
    },
    onDrop: handleDrop,
  };

  const fileInput = (
    <input
      ref={input}
      type="file"
      accept={accept}
      multiple
      className="hidden"
      onChange={(e) => {
        if (e.target.files?.length) onFiles(Array.from(e.target.files));
        e.target.value = '';
      }}
    />
  );

  if (compact) {
    return (
      <button
        type="button"
        {...dragProps}
        onClick={() => input.current?.click()}
        className={`inline-flex items-center gap-2 rounded-xl border border-dashed px-4 py-2.5 text-sm font-semibold transition-all ${
          over
            ? 'scale-105 border-brand-400 bg-brand-500/20 text-white'
            : 'border-brand-500/50 bg-brand-500/10 text-brand-200 hover:border-brand-400 hover:bg-brand-500/20'
        }`}
      >
        <Plus className="h-4 w-4" />
        {compactLabel}
        {fileInput}
      </button>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      {...dragProps}
      onClick={() => input.current?.click()}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
      className={`group relative flex min-h-[320px] cursor-pointer flex-col items-center justify-center gap-5 overflow-hidden rounded-3xl border-2 border-dashed p-8 text-center transition-all duration-300 ${
        over
          ? 'scale-[1.01] border-brand-400 bg-brand-500/15 shadow-[0_0_60px_-10px] shadow-brand-500/50'
          : 'border-slate-700 bg-slate-900/40 hover:border-brand-500/70 hover:bg-brand-500/5'
      }`}
    >
      {fileInput}
      <div
        className={`flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-500 to-fuchsia-600 shadow-xl shadow-brand-600/30 transition-transform duration-300 ${
          over ? 'scale-110 -rotate-6' : 'group-hover:scale-105 group-hover:-rotate-3'
        }`}
      >
        <Icon className="h-11 w-11 text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-white">{over ? '¡Suéltalos aquí!' : title}</p>
        <p className="mt-2 text-slate-400">{hint}</p>
      </div>
      <span className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-brand-700 shadow-lg transition-transform group-hover:scale-105">
        Seleccionar archivos
      </span>
      <div className="flex flex-wrap justify-center gap-2">
        {formats.map((f) => (
          <span key={f} className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[11px] uppercase text-slate-400">
            {f}
          </span>
        ))}
      </div>
    </div>
  );
}
