import { PDFDocument, degrees } from 'pdf-lib';

export interface PageRef {
  sourceId: string;
  pageIndex: number;
  /** Extra rotation in degrees (multiple of 90) applied on top of the original. */
  rotation: number;
}

/** Builds a new PDF from pages taken (in order) from one or more source PDFs. */
export async function buildPdf(
  sources: ReadonlyMap<string, ArrayBuffer>,
  pages: readonly PageRef[],
): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  const loaded = new Map<string, PDFDocument>();

  for (const ref of pages) {
    let src = loaded.get(ref.sourceId);
    if (!src) {
      const bytes = sources.get(ref.sourceId);
      if (!bytes) throw new Error(`Archivo no encontrado: ${ref.sourceId}`);
      src = await PDFDocument.load(bytes, { ignoreEncryption: true });
      loaded.set(ref.sourceId, src);
    }
    const [copied] = await out.copyPages(src, [ref.pageIndex]);
    if (ref.rotation % 360 !== 0) {
      const angle = (copied.getRotation().angle + ref.rotation + 360) % 360;
      copied.setRotation(degrees(angle));
    }
    out.addPage(copied);
  }

  return out.save();
}
