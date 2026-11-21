import { PDFDocument, type PDFImage } from 'pdf-lib';
import { downscaleToJpeg } from './compress/canvas';
import { computeLayout, type ImageSettings } from './imageLayout';

/** "Reducir peso": ~2000 px on the long side is ≈180 dpi on a letter page. */
const REDUCED_MAX_SIDE = 2000;
const REDUCED_QUALITY = 0.82;

export interface ImageSource {
  file: File;
  width: number;
  height: number;
}

/** Re-encodes formats pdf-lib can't embed directly (WEBP, BMP, GIF) as PNG. */
async function toPngBytes(file: File): Promise<ArrayBuffer> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo convertir la imagen'))), 'image/png'),
  );
  return blob.arrayBuffer();
}

async function embedReduced(doc: PDFDocument, file: File): Promise<PDFImage> {
  const bitmap = await createImageBitmap(file);
  try {
    const { bytes } = await downscaleToJpeg(bitmap, bitmap.width, bitmap.height, REDUCED_MAX_SIDE, REDUCED_QUALITY);
    return await doc.embedJpg(bytes);
  } finally {
    bitmap.close();
  }
}

async function embed(doc: PDFDocument, file: File): Promise<PDFImage> {
  const type = file.type || '';
  if (type === 'image/jpeg' || /\.jpe?g$/i.test(file.name)) {
    try {
      return await doc.embedJpg(await file.arrayBuffer());
    } catch {
      /* e.g. CMYK/progressive edge cases → fall back to PNG re-encode */
    }
  }
  if (type === 'image/png' || /\.png$/i.test(file.name)) {
    try {
      return await doc.embedPng(await file.arrayBuffer());
    } catch {
      /* fall through */
    }
  }
  return doc.embedPng(await toPngBytes(file));
}

export async function imagesToPdf(images: readonly ImageSource[], settings: ImageSettings): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle('Imágenes a PDF');
  const embedOne = settings.quality === 'reduced' ? embedReduced : embed;
  const embedded: PDFImage[] = [];
  for (const img of images) embedded.push(await embedOne(doc, img.file)); // sequential: limits memory

  for (const layout of computeLayout(images, settings)) {
    const page = doc.addPage([layout.width, layout.height]);
    for (const p of layout.placements) {
      // pdf-lib uses a bottom-left origin.
      page.drawImage(embedded[p.index], { x: p.x, y: layout.height - p.y - p.h, width: p.w, height: p.h });
    }
  }
  return doc.save();
}
