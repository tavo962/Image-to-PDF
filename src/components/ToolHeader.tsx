import { ArrowLeft, type LucideIcon } from 'lucide-react';

interface ToolHeaderProps {
  icon: LucideIcon;
  title: string;
  description: string;
  gradient: string;
  steps: string[];
  activeStep: number;
  onBack: () => void;
}

export function ToolHeader({ icon: Icon, title, description, gradient, steps, activeStep, onBack }: ToolHeaderProps) {
  return (
    <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          title="Volver al inicio"
          aria-label="Volver al inicio"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 text-slate-400 transition-colors hover:border-brand-400/50 hover:bg-white/5 hover:text-white"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br shadow-lg ${gradient}`}>
          <Icon className="h-6 w-6 text-white" />
        </span>
        <div className="min-w-0">
          <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">{title}</h1>
          <p className="text-sm text-slate-400">{description}</p>
        </div>
      </div>

      <ol className="flex items-center gap-2 text-xs font-semibold sm:text-sm">
        {steps.map((step, i) => {
          const state = i < activeStep ? 'done' : i === activeStep ? 'active' : 'todo';
          return (
            <li key={step} className="flex items-center gap-2">
              {i > 0 && <span className={`h-px w-4 sm:w-6 ${i <= activeStep ? 'bg-brand-400' : 'bg-slate-700'}`} />}
              <span
                className={`flex items-center gap-2 rounded-full px-3 py-1 transition-colors ${
                  state === 'active'
                    ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/30'
                    : state === 'done'
                      ? 'bg-brand-500/15 text-brand-200'
                      : 'bg-slate-800/60 text-slate-500'
                }`}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/20 text-[11px]">{i + 1}</span>
                {step}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
