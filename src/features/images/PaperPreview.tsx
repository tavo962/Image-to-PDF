import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Fit, PageLayout } from '../../lib/imageLayout';

interface PaperPreviewProps {
  pages: PageLayout[];
  urls: string[];
  fit: Fit;
  current: number;
  onChange: (index: number) => void;
}

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

/** Live, to-scale preview of a Letter page built from the exact PDF layout. */
export function PaperPreview({ pages, urls, fit, current, onChange }: PaperPreviewProps) {
  const page = pages[Math.min(current, pages.length - 1)];
  if (!page) return null;
  const landscape = page.orientation === 'landscape';

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex w-full items-center justify-center rounded-2xl border border-white/5 bg-slate-950/50 p-4">
        <div
          className="relative bg-white shadow-2xl shadow-brand-900/40 transition-all duration-500"
          // Fit the sheet to the viewport height so the whole tool fits without scrolling.
          style={{
            aspectRatio: `${page.width} / ${page.height}`,
            width: `min(100%, ${landscape ? 460 : 340}px, calc((100vh - 300px) * ${page.width / page.height}))`,
            minWidth: 180,
          }}
        >
          {page.margin > 0 && (
            <div
              className="pointer-events-none absolute border border-dashed border-brand-300/60"
              style={{
                left: pct(page.margin, page.width),
                right: pct(page.margin, page.width),
                top: pct(page.margin, page.height),
                bottom: pct(page.margin, page.height),
              }}
            />
          )}
          {page.placements.map((p) => (
            <img
              key={p.index}
              src={urls[p.index]}
              alt=""
              className="absolute"
              style={{
                left: pct(p.x, page.width),
                top: pct(p.y, page.height),
                width: pct(p.w, page.width),
                height: pct(p.h, page.height),
                objectFit: fit === 'stretch' ? 'fill' : 'contain',
              }}
            />
          ))}
          <span className="absolute bottom-1.5 right-2 font-mono text-[9px] text-slate-400">
            Carta {landscape ? '11 × 8.5' : '8.5 × 11'} in
          </span>
        </div>
      </div>

      {pages.length > 1 && (
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => onChange(current - 1)} disabled={current === 0} className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:border-brand-400 disabled:opacity-30" aria-label="Página anterior">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="min-w-28 text-center text-sm font-semibold text-slate-300">
            Página {current + 1} de {pages.length}
          </span>
          <button type="button" onClick={() => onChange(current + 1)} disabled={current >= pages.length - 1} className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:border-brand-400 disabled:opacity-30" aria-label="Página siguiente">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}
