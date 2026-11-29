import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileText, Loader2, Trash2, X } from 'lucide-react';
import { ActionBar, GhostButton, PrimaryButton } from '../../components/ActionBar';
import { DropZone } from '../../components/DropZone';
import { useToast } from '../../components/Toast';
import { ToolHeader } from '../../components/ToolHeader';
import { LARGE_FILE_SIZE, MAX_FILE_SIZE } from '../../config';
import { compressPdf, EncryptedPdfError, type CompressionLevel } from '../../lib/compress';
import type { CompressResult } from '../../lib/compress';
import { downloadOutputs } from '../../lib/download';
import { baseName, fileTooLargeMessage, formatBytes, isPdf, plural, uid } from '../../lib/files';
import { openPdf, renderThumbnail } from '../../lib/pdfRender';
import { TOOLS } from '../home/tools';
import { LEVELS } from './levels';

const tool = TOOLS.find((t) => t.route === 'comprimir')!;

type Status = 'pending' | 'working' | 'done' | 'error';

interface CompressItem {
  id: string;
  file: File;
  bytes: ArrayBuffer;
  pageCount: number;
  thumb?: string;
  status: Status;
  progress: number;
  result?: CompressResult;
  error?: string;
}

const savingPct = (before: number, after: number) => Math.round((1 - after / before) * 100);

export function CompressPdf({ onBack }: { onBack: () => void }) {
  const toast = useToast();
  const [items, setItems] = useState<CompressItem[]>([]);
  const [level, setLevel] = useState<CompressionLevel>('recommended');
  const [busy, setBusy] = useState(false);

  const patch = (id: string, changes: Partial<CompressItem>) =>
    setItems((list) => list.map((i) => (i.id === id ? { ...i, ...changes } : i)));

  const addFiles = async (files: File[]) => {
    for (const file of files) {
      if (!isPdf(file)) {
        toast(`"${file.name}" no es un PDF.`, 'error');
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        toast(fileTooLargeMessage(file.name, file.size), 'error');
        continue;
      }
      if (file.size > LARGE_FILE_SIZE) {
        toast(`"${file.name}" es grande (${formatBytes(file.size)}): la compresión puede tardar.`, 'info');
      }
      try {
        const bytes = await file.arrayBuffer();
        const doc = await openPdf(bytes);
        const id = uid();
        setItems((list) => [...list, { id, file, bytes, pageCount: doc.numPages, status: 'pending', progress: 0 }]);
        renderThumbnail(doc, 1, 120)
          .then((thumb) => patch(id, { thumb }))
          .catch(() => {})
          .finally(() => void doc.loadingTask.destroy());
      } catch (err) {
        const isPassword = err instanceof Error && err.name === 'PasswordException';
        toast(isPassword ? `"${file.name}" está protegido con contraseña.` : `No se pudo abrir "${file.name}".`, 'error');
      }
    }
  };

  const chooseLevel = (value: CompressionLevel) => {
    if (busy || value === level) return;
    setLevel(value);
    // Results belong to the previous level: start over.
    setItems((list) => list.map((i) => ({ ...i, status: 'pending', progress: 0, result: undefined, error: undefined })));
  };

  const run = async () => {
    setBusy(true);
    const finished: CompressItem[] = [];
    try {
      for (const item of items) {
        if (item.status === 'done' && item.result) {
          finished.push(item);
          continue;
        }
        patch(item.id, { status: 'working', progress: 0, error: undefined });
        try {
          const result = await compressPdf(item.bytes, level, (done, total) => patch(item.id, { progress: total ? done / total : 0 }));
          patch(item.id, { status: 'done', progress: 1, result });
          finished.push({ ...item, result });
        } catch (err) {
          console.error(err);
          const error = err instanceof EncryptedPdfError ? 'Está protegido con contraseña.' : 'No se pudo comprimir este archivo.';
          patch(item.id, { status: 'error', error });
        }
      }

      const outputs = finished.map((i) => ({ name: `${baseName(i.file.name)}_comprimido.pdf`, bytes: i.result!.bytes }));
      if (outputs.length === 0) return;
      await downloadOutputs(outputs, 'PDFs_comprimidos.zip');
      const before = finished.reduce((s, i) => s + i.result!.originalSize, 0);
      const after = outputs.reduce((s, o) => s + o.bytes.byteLength, 0);
      const pct = savingPct(before, after);
      toast(pct > 0 ? `¡Listo! Ahorraste ${formatBytes(before - after)} (−${pct} %).` : 'Tus PDFs ya estaban optimizados; se descargó el original.', 'success');
    } finally {
      setBusy(false);
    }
  };

  const remove = (id: string) => setItems((list) => list.filter((i) => i.id !== id));
  const done = items.filter((i) => i.status === 'done' && i.result);
  const totalBefore = items.reduce((s, i) => s + i.file.size, 0);
  const totalAfter = done.reduce((s, i) => s + i.result!.bytes.byteLength, 0) + items.filter((i) => i.status !== 'done').reduce((s, i) => s + i.file.size, 0);
  const allDone = items.length > 0 && done.length === items.length;

  return (
    <section>
      <ToolHeader
        icon={tool.icon}
        title={tool.title}
        description="Reduce el peso de tus PDFs sin subirlos a internet."
        gradient={tool.gradient}
        steps={['Sube', 'Elige nivel', 'Descarga']}
        activeStep={items.length === 0 ? 0 : allDone ? 2 : 1}
        onBack={onBack}
      />

      {items.length === 0 ? (
        <DropZone
          accept="application/pdf,.pdf"
          onFiles={addFiles}
          title="Arrastra tus PDFs aquí"
          hint="o haz clic para elegirlos · puedes comprimir varios a la vez"
          formats={['PDF']}
        />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-12">
            <fieldset className="flex flex-col gap-3 lg:col-span-5">
              <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">¿Cuánto quieres comprimir?</legend>
              {LEVELS.map(({ value, title, description, saving, icon: Icon, accent, recommended, warning }) => {
                const active = value === level;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => chooseLevel(value)}
                    disabled={busy}
                    aria-pressed={active}
                    className={`relative flex items-start gap-4 rounded-2xl border p-4 text-left transition-all disabled:cursor-not-allowed ${
                      active
                        ? 'border-brand-400 bg-brand-500/15 ring-1 ring-brand-400/40'
                        : 'border-slate-800 bg-slate-900/40 hover:border-slate-600'
                    }`}
                  >
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${accent} ${active ? '' : 'opacity-70'}`}>
                      <Icon className="h-5 w-5 text-white" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-bold text-white">{title}</span>
                        {recommended && <span className="rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Recomendada</span>}
                      </span>
                      <span className="mt-0.5 block text-sm text-slate-400">{description}</span>
                      {warning && <span className="mt-1 flex items-center gap-1 text-xs text-amber-300"><AlertTriangle className="h-3.5 w-3.5" /> {warning}</span>}
                      <span className="mt-1 block text-xs font-semibold text-emerald-300">{saving}</span>
                    </span>
                    <span className={`mt-1 h-5 w-5 shrink-0 rounded-full border-2 ${active ? 'border-brand-400 bg-brand-400 shadow-[inset_0_0_0_3px] shadow-slate-900' : 'border-slate-600'}`} />
                  </button>
                );
              })}
            </fieldset>

            <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-900/40 p-3 sm:p-4 lg:col-span-7">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">{plural(items.length, 'archivo')}</h3>
                <DropZone compact accept="application/pdf,.pdf" onFiles={addFiles} compactLabel="Agregar PDFs" title="" hint="" formats={[]} />
              </div>
              <ul className="flex max-h-[calc(100vh-330px)] min-h-[120px] flex-col gap-2 overflow-y-auto pr-1">
                {items.map((item) => (
                  <FileRow key={item.id} item={item} onRemove={busy ? undefined : () => remove(item.id)} />
                ))}
              </ul>
            </div>
          </div>

          <ActionBar>
            <div className="flex flex-wrap items-center gap-1">
              <span className="px-2 text-sm text-slate-300">
                {done.length > 0 ? (
                  <>
                    Total: {formatBytes(totalBefore)} → <strong className="text-white">{formatBytes(totalAfter)}</strong>
                    {savingPct(totalBefore, totalAfter) > 0 && <span className="ml-2 font-bold text-emerald-300">−{savingPct(totalBefore, totalAfter)} %</span>}
                  </>
                ) : (
                  <>
                    <strong className="text-white">{plural(items.length, 'archivo')}</strong> · {formatBytes(totalBefore)}
                  </>
                )}
              </span>
              <GhostButton onClick={() => !busy && setItems([])} danger icon={<Trash2 className="h-4 w-4" />}>Empezar de nuevo</GhostButton>
            </div>
            <PrimaryButton onClick={run} busy={busy} icon={<Download className="h-5 w-5" />}>
              {busy ? 'Comprimiendo…' : allDone ? 'Descargar de nuevo' : 'Comprimir y descargar'}
            </PrimaryButton>
          </ActionBar>
        </>
      )}
    </section>
  );
}

function FileRow({ item, onRemove }: { item: CompressItem; onRemove?: () => void }) {
  const { result } = item;
  const pct = result ? savingPct(result.originalSize, result.bytes.byteLength) : 0;

  return (
    <li className="animate-fade-up flex items-center gap-3 rounded-xl border border-white/5 bg-slate-950/40 p-2.5">
      <span className="flex h-14 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-slate-800">
        {item.thumb ? <img src={item.thumb} alt="" className="h-full w-full bg-white object-contain" /> : <FileText className="h-5 w-5 text-slate-500" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-200">{item.file.name}</p>
        <p className="text-xs text-slate-500">
          {plural(item.pageCount, 'hoja')} · {formatBytes(item.file.size)}
        </p>

        {item.status === 'working' && (
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-fuchsia-500 transition-all" style={{ width: `${Math.max(5, item.progress * 100)}%` }} />
          </div>
        )}
        {item.status === 'done' && result && !result.keptOriginal && (
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
              <div className="h-full rounded-full bg-emerald-400" style={{ width: `${100 - pct}%` }} />
            </div>
            <span className="text-xs text-slate-300">{formatBytes(result.bytes.byteLength)}</span>
          </div>
        )}
        {item.status === 'done' && result?.keptOriginal && <p className="mt-1 text-xs text-amber-300">Ya estaba optimizado: se conserva el original.</p>}
        {item.status === 'error' && <p className="mt-1 text-xs text-rose-400">{item.error}</p>}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {item.status === 'working' && <Loader2 className="h-5 w-5 animate-spin text-brand-300" />}
        {item.status === 'done' && result && !result.keptOriginal && (
          <span className="flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2 py-1 text-sm font-bold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" /> −{pct} %
          </span>
        )}
        {onRemove && (
          <button type="button" onClick={onRemove} aria-label={`Quitar ${item.file.name}`} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </li>
  );
}
