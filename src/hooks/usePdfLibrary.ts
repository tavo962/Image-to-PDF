import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '../components/Toast';
import { LARGE_FILE_SIZE, MAX_FILE_SIZE } from '../config';
import { formatBytes, isPdf, uid } from '../lib/files';
import { openPdf, renderThumbnail } from '../lib/pdfRender';

export interface PdfSource {
  id: string;
  name: string;
  size: number;
  bytes: ArrayBuffer;
  pageCount: number;
  color: string;
}

export interface PdfPage {
  id: string;
  sourceId: string;
  pageIndex: number;
  rotation: number;
}

const thumbKey = (p: Pick<PdfPage, 'sourceId' | 'pageIndex'>) => `${p.sourceId}:${p.pageIndex}`;

const COLORS = ['#a855f7', '#ec4899', '#22d3ee', '#f59e0b', '#34d399', '#818cf8', '#fb7185', '#a3e635'];

/**
 * Holds the PDFs loaded by the user, the flat list of their pages and lazily
 * rendered thumbnails. Shared by the "Unir" and "Dividir" tools.
 */
export function usePdfLibrary() {
  const toast = useToast();
  const [sources, setSources] = useState<PdfSource[]>([]);
  const [pages, setPages] = useState<PdfPage[]>([]);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(0);
  const alive = useRef(new Set<string>());
  const colorCursor = useRef(0);

  useEffect(() => {
    const ids = alive.current;
    return () => ids.clear(); // stop pending renders on unmount
  }, []);

  const addFiles = useCallback(
    async (files: File[]) => {
      const rejected = files.filter((f) => !isPdf(f));
      if (rejected.length) toast(`Solo se aceptan archivos PDF (se omitió "${rejected[0].name}").`, 'error');

      const accepted = files.filter(isPdf).filter((f) => {
        if (f.size <= MAX_FILE_SIZE) return true;
        toast(`"${f.name}" supera el límite de ${formatBytes(MAX_FILE_SIZE)}.`, 'error');
        return false;
      });

      for (const f of accepted) {
        if (f.size > LARGE_FILE_SIZE) {
          toast(`"${f.name}" es grande (${formatBytes(f.size)}): puede tardar en abrirse y procesarse.`, 'info');
        }
      }

      setLoading((n) => n + accepted.length);
      for (const file of accepted) {
        try {
          const bytes = await file.arrayBuffer();
          const doc = await openPdf(bytes);
          const id = uid();
          alive.current.add(id);

          const source: PdfSource = {
            id,
            name: file.name,
            size: file.size,
            bytes,
            pageCount: doc.numPages,
            color: COLORS[colorCursor.current++ % COLORS.length],
          };
          const newPages: PdfPage[] = Array.from({ length: doc.numPages }, (_, pageIndex) => ({
            id: uid(),
            sourceId: id,
            pageIndex,
            rotation: 0,
          }));

          setSources((s) => [...s, source]);
          setPages((p) => [...p, ...newPages]);

          // Render thumbnails in the background, one page at a time.
          void (async () => {
            try {
              for (const page of newPages) {
                if (!alive.current.has(id)) break;
                const url = await renderThumbnail(doc, page.pageIndex + 1);
                if (!alive.current.has(id)) break;
                setThumbs((t) => ({ ...t, [thumbKey(page)]: url }));
              }
            } catch (err) {
              console.error(err);
            } finally {
              void doc.loadingTask.destroy();
            }
          })();
        } catch (err) {
          console.error(err);
          const isPassword = err instanceof Error && err.name === 'PasswordException';
          toast(
            isPassword
              ? `"${file.name}" está protegido con contraseña.`
              : `No se pudo abrir "${file.name}". Puede estar dañado.`,
            'error',
          );
        } finally {
          setLoading((n) => n - 1);
        }
      }
    },
    [toast],
  );

  const removeSource = useCallback((id: string) => {
    alive.current.delete(id);
    setSources((s) => s.filter((x) => x.id !== id));
    setPages((p) => p.filter((x) => x.sourceId !== id));
  }, []);

  const clear = useCallback(() => {
    alive.current.clear();
    setSources([]);
    setPages([]);
    setThumbs({});
  }, []);

  const removePage = useCallback((pageId: string) => {
    setPages((p) => p.filter((x) => x.id !== pageId));
  }, []);

  const rotatePage = useCallback((pageId: string, delta: number) => {
    setPages((p) => p.map((x) => (x.id === pageId ? { ...x, rotation: (x.rotation + delta + 360) % 360 } : x)));
  }, []);

  /** Restores every page of every file in its original order. */
  const resetPages = useCallback(() => {
    setPages((current) => {
      const byKey = new Map(current.map((p) => [thumbKey(p), p]));
      return sources.flatMap((s) =>
        Array.from({ length: s.pageCount }, (_, pageIndex) => {
          const existing = byKey.get(thumbKey({ sourceId: s.id, pageIndex }));
          return existing ? { ...existing, rotation: 0 } : { id: uid(), sourceId: s.id, pageIndex, rotation: 0 };
        }),
      );
    });
  }, [sources]);

  const sourceMap = useMemo(() => new Map(sources.map((s) => [s.id, s])), [sources]);
  const bytesMap = useMemo(() => new Map(sources.map((s) => [s.id, s.bytes])), [sources]);

  const thumbFor = useCallback((page: PdfPage): string | undefined => thumbs[thumbKey(page)], [thumbs]);

  return {
    sources,
    pages,
    setPages,
    sourceMap,
    bytesMap,
    thumbFor,
    loading: loading > 0,
    addFiles,
    removeSource,
    removePage,
    rotatePage,
    resetPages,
    clear,
  };
}
