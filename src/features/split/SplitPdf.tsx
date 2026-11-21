import { useMemo, useState } from 'react';
import { CheckCheck, Download, Files, FileStack, FileText, MousePointerClick, Square, Trash2, X } from 'lucide-react';
import { ActionBar, GhostButton, PrimaryButton } from '../../components/ActionBar';
import { DropZone } from '../../components/DropZone';
import { OptionCards, type Option } from '../../components/OptionCards';
import { PageCard } from '../../components/PageCard';
import { useToast } from '../../components/Toast';
import { ToolHeader } from '../../components/ToolHeader';
import { usePdfLibrary, type PdfSource } from '../../hooks/usePdfLibrary';
import { downloadOutputs, type OutputFile } from '../../lib/download';
import { baseName, plural } from '../../lib/files';
import { buildPdf } from '../../lib/pdfBuild';
import { parseRanges } from '../../lib/ranges';
import { TOOLS } from '../home/tools';

const tool = TOOLS.find((t) => t.route === 'dividir')!;

type OutputMode = 'single' | 'per-file' | 'per-page';

const MODES: Option<OutputMode>[] = [
  { value: 'single', label: 'Un solo PDF', hint: 'Todas las hojas elegidas juntas', icon: FileText },
  { value: 'per-file', label: 'Un PDF por archivo', hint: 'Separadas por su PDF original', icon: Files },
  { value: 'per-page', label: 'Cada hoja aparte', hint: 'Un PDF por hoja (ZIP)', icon: FileStack },
];

export function SplitPdf({ onBack }: { onBack: () => void }) {
  const toast = useToast();
  const lib = usePdfLibrary();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [mode, setMode] = useState<OutputMode>('single');
  const [busy, setBusy] = useState(false);
  const hasFiles = lib.sources.length > 0;

  const pagesBySource = useMemo(() => {
    const map = new Map<string, typeof lib.pages>();
    for (const p of lib.pages) map.set(p.sourceId, [...(map.get(p.sourceId) ?? []), p]);
    return map;
  }, [lib.pages]);

  const selectedPages = lib.pages.filter((p) => selected.has(p.id));
  const filesWithSelection = new Set(selectedPages.map((p) => p.sourceId)).size;

  const update = (fn: (s: Set<string>) => void) =>
    setSelected((prev) => {
      const next = new Set(prev);
      fn(next);
      return next;
    });

  const toggle = (id: string) => update((s) => (s.has(id) ? s.delete(id) : s.add(id)));
  const setForSource = (sourceId: string, on: boolean) =>
    update((s) => pagesBySource.get(sourceId)?.forEach((p) => (on ? s.add(p.id) : s.delete(p.id))));

  const removeSource = (id: string) => {
    update((s) => pagesBySource.get(id)?.forEach((p) => s.delete(p.id)));
    lib.removeSource(id);
  };

  const clearAll = () => {
    setSelected(new Set());
    lib.clear();
  };

  const download = async () => {
    if (selectedPages.length === 0) return toast('Primero toca las hojas que quieres conservar.', 'error');
    setBusy(true);
    try {
      const outputs: OutputFile[] = [];
      const nameOf = (id: string) => baseName(lib.sourceMap.get(id)?.name ?? 'documento');

      if (mode === 'single') {
        const name = filesWithSelection === 1 ? `${nameOf(selectedPages[0].sourceId)}_dividido.pdf` : 'PDF_dividido.pdf';
        outputs.push({ name, bytes: await buildPdf(lib.bytesMap, selectedPages) });
      } else if (mode === 'per-file') {
        for (const source of lib.sources) {
          const pages = selectedPages.filter((p) => p.sourceId === source.id);
          if (pages.length) outputs.push({ name: `${nameOf(source.id)}_dividido.pdf`, bytes: await buildPdf(lib.bytesMap, pages) });
        }
      } else {
        for (const page of selectedPages) {
          outputs.push({
            name: `${nameOf(page.sourceId)}_dividido_hoja_${page.pageIndex + 1}.pdf`,
            bytes: await buildPdf(lib.bytesMap, [page]),
          });
        }
      }

      await downloadOutputs(outputs, 'PDFs_divididos.zip');
      toast(outputs.length > 1 ? `¡Listo! Se descargó un ZIP con ${outputs.length} PDFs divididos.` : '¡Listo! Tu PDF dividido se descargó.', 'success');
    } catch (err) {
      console.error(err);
      toast('Ocurrió un error al dividir el PDF. Inténtalo de nuevo.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <ToolHeader
        icon={tool.icon}
        title={tool.title}
        description="Sube uno o varios PDFs y toca las hojas que quieres conservar."
        gradient={tool.gradient}
        steps={['Sube', 'Elige hojas', 'Descarga']}
        activeStep={!hasFiles ? 0 : selectedPages.length ? 2 : 1}
        onBack={onBack}
      />

      {!hasFiles ? (
        <DropZone
          accept="application/pdf,.pdf"
          onFiles={lib.addFiles}
          title={lib.loading ? 'Abriendo tus PDFs…' : 'Arrastra tus PDFs aquí'}
          hint="o haz clic para elegirlos · puedes seleccionar varios a la vez"
          formats={['PDF']}
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-900/40 p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm text-brand-200">
                <MousePointerClick className="h-4 w-4" /> Toca una hoja para seleccionarla o deseleccionarla.
              </p>
              <DropZone compact accept="application/pdf,.pdf" onFiles={lib.addFiles} compactLabel="Agregar PDFs" title="" hint="" formats={[]} />
            </div>
            <OptionCards label="¿Cómo quieres recibir las hojas?" options={MODES} value={mode} onChange={setMode} />
          </div>

          <div className="mt-4 flex flex-col gap-6">
            {lib.sources.map((source) => (
              <SourceSection
                key={source.id}
                source={source}
                pages={pagesBySource.get(source.id) ?? []}
                selected={selected}
                thumbFor={lib.thumbFor}
                onToggle={toggle}
                onAll={(on) => setForSource(source.id, on)}
                onRange={(indexes) =>
                  update((s) => {
                    pagesBySource.get(source.id)?.forEach((p) => (indexes.has(p.pageIndex) ? s.add(p.id) : s.delete(p.id)));
                  })
                }
                onRemove={() => removeSource(source.id)}
              />
            ))}
          </div>

          <ActionBar>
            <div className="flex flex-wrap items-center gap-1">
              <span className="px-2 text-sm text-slate-300">
                <strong className="text-white">{plural(selectedPages.length, 'hoja seleccionada', 'hojas seleccionadas')}</strong>
                {filesWithSelection > 1 && ` de ${filesWithSelection} archivos`}
              </span>
              {selectedPages.length > 0 && (
                <GhostButton onClick={() => setSelected(new Set())} icon={<Square className="h-4 w-4" />}>Quitar selección</GhostButton>
              )}
              <GhostButton onClick={clearAll} danger icon={<Trash2 className="h-4 w-4" />}>Empezar de nuevo</GhostButton>
            </div>
            <PrimaryButton onClick={download} busy={busy} disabled={selectedPages.length === 0} icon={<Download className="h-5 w-5" />}>
              {selectedPages.length === 0 ? 'Elige hojas' : 'Descargar'}
            </PrimaryButton>
          </ActionBar>
        </>
      )}
    </section>
  );
}

interface SourceSectionProps {
  source: PdfSource;
  pages: ReturnType<typeof usePdfLibrary>['pages'];
  selected: Set<string>;
  thumbFor: ReturnType<typeof usePdfLibrary>['thumbFor'];
  onToggle: (id: string) => void;
  onAll: (on: boolean) => void;
  onRange: (indexes: Set<number>) => void;
  onRemove: () => void;
}

function SourceSection({ source, pages, selected, thumbFor, onToggle, onAll, onRange, onRemove }: SourceSectionProps) {
  const [range, setRange] = useState('');
  const [invalid, setInvalid] = useState(false);
  const count = pages.filter((p) => selected.has(p.id)).length;

  const applyRange = () => {
    const parsed = parseRanges(range, source.pageCount);
    setInvalid(!parsed);
    if (parsed) onRange(parsed);
  };

  return (
    <div className="animate-fade-up rounded-3xl border border-white/10 bg-slate-900/30 p-4 sm:p-5">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="h-10 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: source.color }} />
          <div className="min-w-0">
            <h3 className="truncate text-lg font-bold text-white">{source.name}</h3>
            <p className="text-sm text-slate-400">
              {count} de {plural(source.pageCount, 'hoja')} seleccionadas
            </p>
          </div>
          <button type="button" onClick={onRemove} title="Quitar archivo" className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => onAll(true)} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 py-2 text-sm font-semibold text-slate-200 hover:border-brand-400 hover:text-white">
            <CheckCheck className="h-4 w-4" /> Todas
          </button>
          <button type="button" onClick={() => onAll(false)} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 py-2 text-sm font-semibold text-slate-200 hover:border-brand-400 hover:text-white">
            <Square className="h-4 w-4" /> Ninguna
          </button>
          <form
            className="flex items-center"
            onSubmit={(e) => {
              e.preventDefault();
              applyRange();
            }}
          >
            <input
              value={range}
              onChange={(e) => {
                setRange(e.target.value);
                setInvalid(false);
              }}
              placeholder="Ej. 1-3, 5, 8"
              aria-label="Rango de hojas"
              className={`w-32 rounded-l-xl border bg-slate-950/60 px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:outline-none sm:w-36 ${
                invalid ? 'border-rose-500' : 'border-slate-700 focus:border-brand-400'
              }`}
            />
            <button type="submit" className="rounded-r-xl border border-l-0 border-brand-500 bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-500">
              Aplicar
            </button>
          </form>
        </div>
      </div>
      {invalid && <p className="-mt-2 mb-3 text-sm text-rose-400">Rango no válido. Usa números entre 1 y {source.pageCount}, por ejemplo: 1-3, 5</p>}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {pages.map((page) => (
          <PageCard
            key={page.id}
            selectable
            selected={selected.has(page.id)}
            onClick={() => onToggle(page.id)}
            thumb={thumbFor(page)}
            color={source.color}
            badge={page.pageIndex + 1}
            caption={`Hoja ${page.pageIndex + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
