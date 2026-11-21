import {
  PDFArray,
  PDFDict,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFRef,
  decodePDFRawStream,
  type PDFContext,
  type PDFObject,
} from 'pdf-lib';
import { createCanvas, context2d, downscaleToJpeg } from './canvas';
import { loadForRewrite, saveCompact } from './lossless';
import { yieldToUi, type ProgressFn } from './types';

export interface RecompressOptions {
  /** Longest side in pixels (1600 px ≈ 150 dpi on a letter page). */
  maxSide: number;
  quality: number;
}

const N = (name: string) => PDFName.of(name);
const MIN_PIXELS = 200 * 200; // tiny images (icons, logos) aren't worth it
const MAX_PIXELS = 40_000_000; // avoid exhausting memory on phones

/** Number of color components, or null when the color space is unsupported. */
function componentsOf(context: PDFContext, cs: PDFObject | undefined): number | null {
  const resolved = cs instanceof PDFRef ? context.lookup(cs) : cs;
  if (resolved === N('DeviceRGB')) return 3;
  if (resolved === N('DeviceGray')) return 1;
  if (resolved instanceof PDFArray && resolved.size() === 2 && resolved.lookup(0) === N('ICCBased')) {
    const profile = resolved.lookup(1);
    const n = profile instanceof PDFRawStream ? profile.dict.lookup(N('N')) : undefined;
    if (n instanceof PDFNumber && (n.asNumber() === 1 || n.asNumber() === 3)) return n.asNumber();
  }
  return null; // CMYK, Indexed, Lab, Separation, DeviceN…
}

function filtersOf(dict: PDFDict): string[] {
  const f = dict.lookup(N('Filter'));
  if (f instanceof PDFName) return [f.decodeText()];
  if (f instanceof PDFArray) return f.asArray().map((x) => (x instanceof PDFName ? x.decodeText() : '?'));
  return [];
}

function numberIn(dict: PDFDict | undefined, key: string, fallback: number): number {
  const v = dict?.lookup(N(key));
  return v instanceof PDFNumber ? v.asNumber() : fallback;
}

/** Reverses PNG predictors (Predictor ≥ 10) on 8-bit samples. */
function unpredictPng(data: Uint8Array, columns: number, bpp: number): Uint8Array | null {
  const rowLen = columns * bpp;
  const rows = Math.floor(data.length / (rowLen + 1));
  const out = new Uint8Array(rows * rowLen);
  for (let r = 0; r < rows; r++) {
    const type = data[r * (rowLen + 1)];
    const src = r * (rowLen + 1) + 1;
    const dst = r * rowLen;
    const prev = dst - rowLen;
    for (let i = 0; i < rowLen; i++) {
      const raw = data[src + i];
      const left = i >= bpp ? out[dst + i - bpp] : 0;
      const up = r > 0 ? out[prev + i] : 0;
      const upLeft = r > 0 && i >= bpp ? out[prev + i - bpp] : 0;
      let v: number;
      switch (type) {
        case 0: v = raw; break;
        case 1: v = raw + left; break;
        case 2: v = raw + up; break;
        case 3: v = raw + ((left + up) >> 1); break;
        case 4: {
          const p = left + up - upLeft;
          const pa = Math.abs(p - left), pb = Math.abs(p - up), pc = Math.abs(p - upLeft);
          v = raw + (pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft);
          break;
        }
        default: return null;
      }
      out[dst + i] = v & 0xff;
    }
  }
  return out;
}

/** Turns decoded 8-bit Gray/RGB samples into something canvas can draw. */
function pixelsToCanvas(samples: Uint8Array, width: number, height: number, comps: number) {
  if (samples.length < width * height * comps) return null;
  const canvas = createCanvas(width, height);
  const ctx = context2d(canvas);
  const img = ctx.createImageData(width, height);
  const px = img.data;
  for (let i = 0, j = 0; i < width * height; i++, j += comps) {
    const o = i * 4;
    if (comps === 1) {
      px[o] = px[o + 1] = px[o + 2] = samples[j];
    } else {
      px[o] = samples[j];
      px[o + 1] = samples[j + 1];
      px[o + 2] = samples[j + 2];
    }
    px[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Decodes one image XObject into a drawable source, or null if unsupported. */
async function decodeImage(context: PDFContext, stream: PDFRawStream, width: number, height: number) {
  const { dict } = stream;
  const comps = componentsOf(context, dict.get(N('ColorSpace')));
  if (comps === null || dict.has(N('Decode'))) return null;

  const filters = filtersOf(dict);
  if (filters.length === 1 && filters[0] === 'DCTDecode') {
    const blob = new Blob([stream.contents as BlobPart], { type: 'image/jpeg' });
    return createImageBitmap(blob);
  }

  if (filters.length === 1 && filters[0] === 'FlateDecode' && numberIn(dict, 'BitsPerComponent', 8) === 8) {
    let samples = decodePDFRawStream(stream).decode();
    const parms = dict.lookup(N('DecodeParms'));
    const predictor = numberIn(parms instanceof PDFDict ? parms : undefined, 'Predictor', 1);
    if (predictor >= 10) {
      const unpredicted = unpredictPng(samples, width, comps);
      if (!unpredicted) return null;
      samples = unpredicted;
    } else if (predictor !== 1) {
      return null; // TIFF predictor: rare, skip
    }
    return pixelsToCanvas(samples, width, height, comps);
  }
  return null;
}

/**
 * Level "Recomendada": re-encodes the large photos/scans inside the PDF as
 * smaller JPEGs. Text, vectors, links and forms are left untouched.
 */
export async function compressImages(bytes: ArrayBuffer, opts: RecompressOptions, onProgress?: ProgressFn): Promise<Uint8Array> {
  const doc = await loadForRewrite(bytes);
  const { context } = doc;

  // Soft masks are alpha channels: recompressing them lossy creates halos.
  const softMasks = new Set<string>();
  const images: [PDFRef, PDFRawStream][] = [];
  for (const [ref, obj] of context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream) || obj.dict.lookup(N('Subtype')) !== N('Image')) continue;
    images.push([ref, obj]);
    const mask = obj.dict.get(N('SMask'));
    if (mask instanceof PDFRef) softMasks.add(mask.toString());
  }

  for (let i = 0; i < images.length; i++) {
    onProgress?.(i, images.length);
    const [ref, stream] = images[i];
    if (softMasks.has(ref.toString())) continue;
    const { dict } = stream;
    const width = numberIn(dict, 'Width', 0);
    const height = numberIn(dict, 'Height', 0);
    if (dict.lookup(N('ImageMask'))?.toString() === 'true') continue;
    if (width * height < MIN_PIXELS || width * height > MAX_PIXELS) continue;

    try {
      const source = await decodeImage(context, stream, width, height);
      if (!source) continue;
      const jpeg = await downscaleToJpeg(source, width, height, opts.maxSide, opts.quality);
      if ('close' in source) source.close();
      if (jpeg.bytes.length >= stream.contents.length * 0.9) continue; // not worth it

      const entries: Record<string, PDFObject | string | number> = {
        Type: 'XObject',
        Subtype: 'Image',
        Width: jpeg.width,
        Height: jpeg.height,
        BitsPerComponent: 8,
        ColorSpace: 'DeviceRGB',
        Filter: 'DCTDecode',
      };
      for (const key of ['SMask', 'Intent', 'Interpolate', 'OC', 'Metadata']) {
        const v = dict.get(N(key));
        if (v) entries[key] = v;
      }
      context.assign(ref, context.stream(jpeg.bytes, entries));
    } catch (err) {
      console.warn('Imagen omitida', ref.toString(), err); // keep the original image
    }
    await yieldToUi();
  }
  onProgress?.(images.length, images.length);
  return saveCompact(doc);
}
