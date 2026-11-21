import { Cpu, Lock } from 'lucide-react';
import { APP_NAME } from '../config';

export function Footer() {
  return (
    <footer className="border-t border-white/5 py-3">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:px-6">
        <p>© {new Date().getFullYear()} {APP_NAME}. Sin registros, sin cookies de rastreo.</p>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5"><Lock className="h-3.5 w-3.5" /> Privado</span>
          <span className="flex items-center gap-1.5"><Cpu className="h-3.5 w-3.5" /> Procesado en tu navegador</span>
        </div>
      </div>
    </footer>
  );
}
