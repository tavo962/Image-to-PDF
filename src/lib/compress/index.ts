import { compressLossless } from './lossless';
import { rasterizePdf } from './rasterize';
import { compressImages } from './recompressImages';
import type { CompressionLevel, ProgressFn } from './types';

export { EncryptedPdfError, type CompressionLevel } from './types';

export interface CompressResult {
  bytes: Uint8Array;
  originalSize: number;
  /** True when compression didn't help and the original file is returned. */
  keptOriginal: boolean;
}

export async function compressPdf(bytes: ArrayBuffer, level: CompressionLevel, onProgress?: ProgressFn): Promise<CompressResult> {
  let output: Uint8Array;
  switch (level) {
    case 'light':
      output = await compressLossless(bytes);
      break;
    case 'recommended':
      output = await compressImages(bytes, { maxSide: 1600, quality: 0.72 }, onProgress);
      break;
    case 'extreme':
      output = await rasterizePdf(bytes, 100, 0.6, onProgress);
      break;
  }
  const keptOriginal = output.byteLength >= bytes.byteLength;
  return {
    bytes: keptOriginal ? new Uint8Array(bytes.slice(0)) : output,
    originalSize: bytes.byteLength,
    keptOriginal,
  };
}
