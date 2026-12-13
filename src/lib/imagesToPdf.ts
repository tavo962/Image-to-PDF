import {
  PDFDocument,
  concatTransformationMatrix,
  drawObject,
  popGraphicsState,
  pushGraphicsState,
  type PDFImage,
  type PDFPage,
} from 'pdf-lib';
import { downscaleToJpeg } from './compress/canvas';
import { jpegOrientation } from './exif';
import { computeLayout, type ImageSettings } from './imageLayout';

/** "Reducir peso": ~2000 px on the long side is ≈180 dpi on a letter page. */
const REDUCED_MAX_SIDE = 2000;
const REDUCED_QUALITY = 0.82;

export interface ImageSource {
  file: File;
  width: number;
  height: number;
}

interface EmbeddedImage {
  image: PDFImage;
  /** EXIF orientation still to apply when drawing (1 = none). */
  orientation: number;
}

/**
 * Per EXIF orientation, the matrix that turns the stored picture inside the unit
 * square the way browsers show it (rotations and mirrors). 1 needs none.
 */
const ORIENTATION_MATRIX: Record<number, [number, number, number, number, number, number]> = {
  2: [-1, 0, 0, 1, 1, 0],
  3: [-1, 0, 0, -1, 1, 1],
  4: [1, 0, 0, -1, 0, 1],
  5: [0, -1, -1, 0, 1, 1],
  6: [0, -1, 1, 0, 0, 1],
  7: [0, 1, 1, 0, 0, 0],
  8: [0, 1, -1, 0, 1, 0],
};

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

// createImageBitmap already applies the EXIF orientation, so canvas re-encodes come out upright.
async function embedReduced(doc: PDFDocument, file: File): Promise<EmbeddedImage> {
  const bitmap = await createImageBitmap(file);
  try {
    const { bytes } = await downscaleToJpeg(bitmap, bitmap.width, bitmap.height, REDUCED_MAX_SIDE, REDUCED_QUALITY);
    return { image: await doc.embedJpg(bytes), orientation: 1 };
  } finally {
    bitmap.close();
  }
}

async function embed(doc: PDFDocument, file: File): Promise<EmbeddedImage> {
  const type = file.type || '';
  if (type === 'image/jpeg' || /\.jpe?g$/i.test(file.name)) {
    try {
      const bytes = await file.arrayBuffer();
      const orientation = jpegOrientation(bytes); // read first: the JPEG goes in as is, rotated when drawn
      return { image: await doc.embedJpg(bytes), orientation };
    } catch {
      /* e.g. CMYK/progressive edge cases → fall back to PNG re-encode */
    }
  }
  if (type === 'image/png' || /\.png$/i.test(file.name)) {
    try {
      return { image: await doc.embedPng(await file.arrayBuffer()), orientation: 1 };
    } catch {
      /* fall through */
    }
  }
  return { image: await doc.embedPng(await toPngBytes(file)), orientation: 1 };
}

/** Draws an image into a box (bottom-left origin), turned by its EXIF orientation. */
function drawInBox(page: PDFPage, { image, orientation }: EmbeddedImage, box: { x: number; y: number; width: number; height: number }) {
  const matrix = ORIENTATION_MATRIX[orientation];
  if (!matrix) return page.drawImage(image, box);
  page.pushOperators(
    pushGraphicsState(),
    concatTransformationMatrix(box.width, 0, 0, box.height, box.x, box.y),
    concatTransformationMatrix(...matrix),
    drawObject(page.node.newXObject('Image', image.ref)),
    popGraphicsState(),
  );
}

export async function imagesToPdf(images: readonly ImageSource[], settings: ImageSettings): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle('Imágenes a PDF');
  const embedOne = settings.quality === 'reduced' ? embedReduced : embed;
  const embedded: EmbeddedImage[] = [];
  for (const img of images) embedded.push(await embedOne(doc, img.file)); // sequential: limits memory

  for (const layout of computeLayout(images, settings)) {
    const page = doc.addPage([layout.width, layout.height]);
    for (const p of layout.placements) {
      // pdf-lib uses a bottom-left origin.
      drawInBox(page, embedded[p.index], { x: p.x, y: layout.height - p.y - p.h, width: p.w, height: p.h });
    }
  }
  return doc.save();
}
