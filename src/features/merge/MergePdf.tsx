import { useState } from 'react';
import { Download, Hand, ListRestart, RotateCw, Trash2, X } from 'lucide-react';
import { ActionBar, GhostButton, PrimaryButton } from '../../components/ActionBar';
import { DropZone } from '../../components/DropZone';
import { FileChips } from '../../components/FileChips';
import { IconAction, PageCard } from '../../components/PageCard';
import { SortableGrid } from '../../components/SortableGrid';
import { useToast } from '../../components/Toast';
import { ToolHeader } from '../../components/ToolHeader';
import { usePdfLibrary } from '../../hooks/usePdfLibrary';
import { downloadBlob, pdfBlob } from '../../lib/download';
import { plural } from '../../lib/files';
import { buildPdf } from '../../lib/pdfBuild';
import { TOOLS } from '../home/tools';

const tool = TOOLS.find((t) => t.route === 'unir')!;

export function MergePdf({ onBack }: { onBack: () => void }) {
  const toast = useToast();
  const lib = usePdfLibrary();
  const [busy, setBusy] = useState(false);
  const hasFiles = lib.sources.length > 0;

  const download = async () => {
    if (lib.pages.length === 0) return toast('No hay hojas para unir.', 'error');
    setBusy(true);
    try {
      const bytes = await buildPdf(lib.bytesMap, lib.pages);
      downloadBlob(pdfBlob(bytes), 'PDF_unido.pdf');
      toast('¡Listo! Tu PDF unido se descargó.', 'success');
    } catch (err) {
      console.error(err);
      toast('Ocurrió un error al unir los PDFs. Inténtalo de nuevo.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <ToolHeader
        icon={tool.icon}
        title={tool.title}
        description="Sube uno o varios PDFs y acomoda las hojas como quieras."
        gradient={tool.gradient}
        steps={['Sube', 'Acomoda', 'Descarga']}
        activeStep={hasFiles ? 1 : 0}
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
              <FileChips sources={lib.sources} onRemove={lib.removeSource} />
              <DropZone compact accept="application/pdf,.pdf" onFiles={lib.addFiles} compactLabel="Agregar PDFs" title="" hint="" formats={[]} />
            </div>
            <p className="flex items-center gap-2 rounded-xl bg-brand-500/10 px-3 py-1.5 text-sm text-brand-200">
              <Hand className="h-4 w-4 shrink-0" />
              Arrastra las hojas para cambiar su orden. Usa <RotateCw className="inline h-3.5 w-3.5" /> para girar y <X className="inline h-3.5 w-3.5" /> para quitar.
            </p>
          </div>

          <SortableGrid
            items={lib.pages}
            onReorder={lib.setPages}
            className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
            renderItem={(page, index, { dragging, overlay }) => {
              const src = lib.sourceMap.get(page.sourceId);
              return (
                <PageCard
                  thumb={lib.thumbFor(page)}
                  rotation={page.rotation}
                  color={src?.color ?? '#a855f7'}
                  badge={index + 1}
                  caption={`Hoja ${page.pageIndex + 1}`}
                  subcaption={src?.name}
                  dragging={dragging}
                  overlay={overlay}
                  actions={
                    <>
                      <IconAction label="Girar" onClick={() => lib.rotatePage(page.id, 90)}>
                        <RotateCw className="h-4 w-4" />
                      </IconAction>
                      <IconAction label="Quitar hoja" danger onClick={() => lib.removePage(page.id)}>
                        <X className="h-4 w-4" />
                      </IconAction>
                    </>
                  }
                />
              );
            }}
          />

          <ActionBar>
            <div className="flex flex-wrap items-center gap-1">
              <span className="px-2 text-sm text-slate-300">
                <strong className="text-white">{plural(lib.pages.length, 'hoja')}</strong> de {plural(lib.sources.length, 'archivo')}
              </span>
              <GhostButton onClick={lib.resetPages} icon={<ListRestart className="h-4 w-4" />}>Restablecer</GhostButton>
              <GhostButton onClick={lib.clear} danger icon={<Trash2 className="h-4 w-4" />}>Empezar de nuevo</GhostButton>
            </div>
            <PrimaryButton onClick={download} busy={busy} disabled={lib.pages.length === 0} icon={<Download className="h-5 w-5" />}>
              Unir y descargar
            </PrimaryButton>
          </ActionBar>
        </>
      )}
    </section>
  );
}
