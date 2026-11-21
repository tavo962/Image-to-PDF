import { ArrowRight, Lock, Sparkles, Zap } from 'lucide-react';
import type { Route } from '../../hooks/useHashRoute';
import { TOOLS } from './tools';

export function Home({ onSelect }: { onSelect: (r: Route) => void }) {
  return (
    <section className="flex flex-col items-center py-2 sm:py-4">
      <span className="animate-fade-up mb-3 inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-3.5 py-1 text-sm font-semibold text-brand-200">
        <Sparkles className="h-4 w-4" /> Gratis, rápido y 100% privado
      </span>
      <h1 className="animate-fade-up text-center text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
        ¿Qué quieres{' '}
        <span className="bg-gradient-to-r from-brand-300 via-fuchsia-300 to-pink-300 bg-clip-text text-transparent">hacer hoy?</span>
      </h1>
      <p className="animate-fade-up mt-2 max-w-2xl text-center text-base text-slate-400">
        Elige una opción para empezar. Todo se procesa en tu navegador, sin subir nada a internet.
      </p>

      <div className="mt-7 grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {TOOLS.map(({ route, title, description, icon: Icon, gradient, glow }, i) => (
          <button
            key={route}
            type="button"
            onClick={() => onSelect(route)}
            style={{ animationDelay: `${i * 70}ms` }}
            className={`animate-fade-up group relative flex min-h-[220px] flex-col items-start overflow-hidden rounded-[1.75rem] border border-white/10 bg-slate-900/60 p-6 text-left shadow-2xl shadow-black/30 backdrop-blur transition-all duration-300 hover:-translate-y-1.5 hover:border-brand-400/50 hover:bg-slate-900/90 focus-visible:-translate-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${glow}`}
          >
            <span className={`pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-gradient-to-br opacity-20 blur-3xl transition-opacity duration-300 group-hover:opacity-40 ${gradient}`} />
            <span className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br shadow-xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 ${gradient}`}>
              <Icon className="h-8 w-8 text-white" strokeWidth={2} />
            </span>
            <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-white">{title}</h2>
            <p className="mt-2 flex-1 text-[15px] leading-relaxed text-slate-400">{description}</p>
            <span className="mt-4 inline-flex items-center gap-2 font-bold text-brand-300 transition-all group-hover:gap-3 group-hover:text-white">
              Empezar <ArrowRight className="h-5 w-5" />
            </span>
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm text-slate-500">
        <span className="flex items-center gap-2"><Lock className="h-4 w-4 text-emerald-400" /> Tus archivos no se suben a ningún servidor</span>
        <span className="flex items-center gap-2"><Zap className="h-4 w-4 text-amber-400" /> Sin registro ni límites</span>
      </div>
    </section>
  );
}
