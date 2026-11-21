import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Download,
  Expand,
  Feather,
  FileImage,
  Gem,
  Hand,
  Maximize2,
  Minimize2,
  Move,
  RectangleHorizontal,
  RectangleVertical,
  Rows3,
  Shrink,
  Sparkles,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { ActionBar, GhostButton, PrimaryButton } from '../../components/ActionBar';
import { DropZone } from '../../components/DropZone';
import { OptionCards, type Option } from '../../components/OptionCards';
import { IconAction, PageCard } from '../../components/PageCard';
import { SortableGrid } from '../../components/SortableGrid';
import { useToast } from '../../components/Toast';
import { ToolHeader } from '../../components/ToolHeader';
import { MAX_FILE_SIZE } from '../../config';
import { downloadBlob, pdfBlob } from '../../lib/download';
import { baseName, formatBytes, isImage, plural, uid } from '../../lib/files';
import { computeLayout, DEFAULT_IMAGE_SETTINGS, type Fit, type ImageSettings, type Layout, type Margin, type Orientation, type Quality } from '../../lib/imageLayout';
import { imagesToPdf } from '../../lib/imagesToPdf';
import { TOOLS } from '../home/tools';
import { PaperPreview } from './PaperPreview';

const tool = TOOLS.find((t) => t.route === 'imagenes')!;
const MAX_IMAGES = 60;

interface ImageItem {
  id: string;
  file: File;
  url: string;
  width: number;
  height: number;
}

const ORIENTATIONS: Option<Orientation>[] = [
  { value: 'auto', label: 'Automática', icon: Sparkles },
  { value: 'portrait', label: 'Vertical', icon: RectangleVertical },
  { value: 'landscape', label: 'Horizontal', icon: RectangleHorizontal },
];
const MARGINS: Option<Margin>[] = [
  { value: 'none', label: 'Sin margen', icon: Maximize2 },
  { value: 'small', label: 'Chico', hint: '0.5"', icon: Shrink },
  { value: 'large', label: 'Grande', hint: '1"', icon: Minimize2 },
];
const FITS: Option<Fit>[] = [
  { value: 'contain', label: 'Ajustar', hint: 'Sin recortar', icon: Box },
  { value: 'stretch', label: 'Estirar', hint: 'Llenar hoja', icon: Move },
  { value: 'original', label: 'Original', hint: 'Sin agrandar', icon: Expand },
];
const QUALITIES: Option<Quality>[] = [
  { value: 'original', label: 'Original', hint: 'Máxima calidad', icon: Gem },
  { value: 'reduced', label: 'Reducir peso', hint: 'Ideal para enviar', icon: Feather },
];
const LAYOUTS: Option<Layout>[] = [
  { value: 'one-per-page', label: 'Una por hoja', icon: StickyNote },
  { value: 'combined', label: 'Todas en una hoja', icon: Rows3 },
];

function loadImage(file: File): Promise<ImageItem> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ id: uid(), file, url, width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(file.name));
    };
    img.src = url;
  });
}

export function ImagesToPdf({ onBack }: { onBack: () => void }) {
  const toast = useToast();
  const [items, setItems] = useState<ImageItem[]>([]);
  const [settings, setSettings] = useState<ImageSettings>(DEFAULT_IMAGE_SETTINGS);
  const [previewPage, setPreviewPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => () => itemsRef.current.forEach((i) => URL.revokeObjectURL(i.url)), []);

  const pages = useMemo(() => computeLayout(items, settings), [items, settings]);
  useEffect(() => setPreviewPage((p) => Math.max(0, Math.min(p, pages.length - 1))), [pages.length]);

  const set = <K extends keyof ImageSettings>(key: K) => (value: ImageSettings[K]) => setSettings((s) => ({ ...s, [key]: value }));

  const addFiles = async (files: File[]) => {
    let candidates = files.filter((f) => {
      if (!isImage(f)) return toast(`"${f.name}" no es una imagen compatible.`, 'error'), false;
      if (f.size > MAX_FILE_SIZE) return toast(`"${f.name}" supera ${formatBytes(MAX_FILE_SIZE)}.`, 'error'), false;
      return true;
    });
    const room = MAX_IMAGES - items.length;
    if (candidates.length > room) {
      toast(`Máximo ${MAX_IMAGES} imágenes. Se agregarán solo ${room}.`, 'info');
      candidates = candidates.slice(0, room);
    }
    const results = await Promise.allSettled(candidates.map(loadImage));
    const loaded = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    results.forEach((r) => r.status === 'rejected' && toast(`No se pudo leer "${(r.reason as Error).message}".`, 'error'));
    setItems((prev) => [...prev, ...loaded]);
  };

  const remove = (id: string) =>
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((i) => i.id !== id);
    });

  const clear = () => {
    items.forEach((i) => URL.revokeObjectURL(i.url));
    setItems([]);
    setSettings(DEFAULT_IMAGE_SETTINGS);
  };

  const download = async () => {
    setBusy(true);
    try {
      const bytes = await imagesToPdf(items, settings);
      downloadBlob(pdfBlob(bytes), items.length === 1 ? `${baseName(items[0].file.name)}.pdf` : 'Imagenes_a_PDF.pdf');
      toast('¡Listo! Tu PDF se descargó.', 'success');
    } catch (err) {
      console.error(err);
      toast('Ocurrió un error al generar el PDF. Inténtalo de nuevo.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const urls = items.map((i) => i.url);
  const hasItems = items.length > 0;

  return (
    <section>
      <ToolHeader
        icon={tool.icon}
        title={tool.title}
        description="Convierte tus imágenes en un PDF tamaño carta al instante."
        gradient={tool.gradient}
        steps={['Sube', 'Ajusta', 'Descarga']}
        activeStep={hasItems ? 1 : 0}
        onBack={onBack}
      />

      {!hasItems ? (
        <DropZone
          accept="image/png,image/jpeg,image/webp,image/bmp,image/gif"
          onFiles={addFiles}
          icon={FileImage}
          title="Arrastra tus imágenes aquí"
          hint="o haz clic para elegirlas · puedes seleccionar varias a la vez"
          formats={['PNG', 'JPG', 'JPEG', 'WEBP', 'BMP']}
        />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-7">
              <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-3 sm:p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-sm text-brand-200">
                    <Hand className="h-4 w-4" /> Arrastra para cambiar el orden.
                  </p>
                  <DropZone compact accept="image/png,image/jpeg,image/webp,image/bmp,image/gif" onFiles={addFiles} compactLabel="Agregar imágenes" title="" hint="" formats={[]} />
                </div>
                <div className="max-h-[188px] overflow-y-auto pr-1">
                  <SortableGrid
                    items={items}
                    onReorder={setItems}
                    className="grid grid-cols-3 gap-2 sm:grid-cols-5 xl:grid-cols-6"
                    renderItem={(item, index, { dragging, overlay }) => (
                      <PageCard
                        compact
                        thumb={item.url}
                        color="#a855f7"
                        badge={index + 1}
                        caption={item.file.name}
                        dragging={dragging}
                        overlay={overlay}
                        actions={
                          <IconAction label="Quitar imagen" danger onClick={() => remove(item.id)}>
                            <X className="h-3.5 w-3.5" />
                          </IconAction>
                        }
                      />
                    )}
                  />
                </div>
              </div>

              <div className="grid gap-x-4 gap-y-3 rounded-2xl border border-white/10 bg-slate-900/40 p-3 sm:grid-cols-2 sm:p-4">
                <OptionCards dense label="Orientación" options={ORIENTATIONS} value={settings.orientation} onChange={set('orientation')} />
                <OptionCards dense label="Márgenes" options={MARGINS} value={settings.margin} onChange={set('margin')} />
                <OptionCards dense label="Ajuste de la imagen" options={FITS} value={settings.fit} onChange={set('fit')} />
                <OptionCards dense label="Peso del PDF" options={QUALITIES} value={settings.quality} onChange={set('quality')} columns={2} />
                {items.length > 1 && (
                  <div className="sm:col-span-2">
                    <OptionCards dense label="Distribución" options={LAYOUTS} value={settings.layout} onChange={set('layout')} columns={2} />
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="lg:sticky lg:top-20">
                <PaperPreview pages={pages} urls={urls} fit={settings.fit} current={previewPage} onChange={setPreviewPage} />
              </div>
            </div>
          </div>

          <ActionBar>
            <div className="flex flex-wrap items-center gap-1">
              <span className="px-2 text-sm text-slate-300">
                <strong className="text-white">{plural(items.length, 'imagen', 'imágenes')}</strong> → PDF de {plural(pages.length, 'página')}
              </span>
              <GhostButton onClick={clear} danger icon={<Trash2 className="h-4 w-4" />}>Empezar de nuevo</GhostButton>
            </div>
            <PrimaryButton onClick={download} busy={busy} icon={<Download className="h-5 w-5" />}>
              Descargar PDF
            </PrimaryButton>
          </ActionBar>
        </>
      )}
    </section>
  );
}
