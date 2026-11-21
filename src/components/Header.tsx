import { FileStack, ShieldCheck } from 'lucide-react';
import { APP_NAME } from '../config';

export function Header({ onHome }: { onHome: () => void }) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-slate-950/70 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <button type="button" onClick={onHome} className="group flex items-center gap-3" aria-label="Ir al inicio">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-fuchsia-600 shadow-lg shadow-brand-600/30 transition-transform group-hover:scale-105 group-hover:-rotate-6">
            <FileStack className="h-5 w-5 text-white" />
          </span>
          <span className="text-left">
            <span className="block text-lg font-extrabold tracking-tight text-white">{APP_NAME}</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-300">Unir · Dividir · Comprimir · Convertir</span>
          </span>
        </button>
        <span className="hidden items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 sm:flex">
          <ShieldCheck className="h-4 w-4" />
          Tus archivos nunca salen de tu equipo
        </span>
      </div>
    </header>
  );
}
