import { PDFDocument } from 'pdf-lib';
import { openPdf } from '../pdfRender';
import { canvasToJpeg, context2d, createCanvas } from './canvas';
import { yieldToUi, type ProgressFn } from './types';

const MAX_PAGE_PIXELS = 16_000_000;

/**
 * Level "Extrema": renders every page to a JPEG and rebuilds the PDF from
 * those pictures. Smallest result, but text is no longer selectable.
 */
export async function rasterizePdf(bytes: ArrayBuffer, dpi: number, quality: number, onProgress?: ProgressFn): Promise<Uint8Array> {
  const src = await openPdf(bytes);
  const out = await PDFDocument.create();
  try {
    for (let n = 1; n <= src.numPages; n++) {
      onProgress?.(n - 1, src.numPages);
      const page = await src.getPage(n);
      const size = page.getViewport({ scale: 1 }); // in PDF points, rotation applied
      let scale = dpi / 72;
      const pixels = size.width * size.height * scale * scale;
      if (pixels > MAX_PAGE_PIXELS) scale *= Math.sqrt(MAX_PAGE_PIXELS / pixels);

      const viewport = page.getViewport({ scale });
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      const ctx = context2d(canvas);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas: canvas as HTMLCanvasElement, canvasContext: ctx as CanvasRenderingContext2D, viewport }).promise;
      page.cleanup();

      const jpg = await out.embedJpg(await canvasToJpeg(canvas, quality));
      out.addPage([size.width, size.height]).drawImage(jpg, { x: 0, y: 0, width: size.width, height: size.height });
      await yieldToUi();
    }
    onProgress?.(src.numPages, src.numPages);
    return out.save({ useObjectStreams: true });
  } finally {
    void src.loadingTask.destroy();
  }
}
