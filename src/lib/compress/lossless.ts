import { PDFDocument } from 'pdf-lib';
import { EncryptedPdfError } from './types';

export async function loadForRewrite(bytes: ArrayBuffer): Promise<PDFDocument> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  if (doc.isEncrypted) throw new EncryptedPdfError();
  return doc;
}

/** Re-serializes the PDF packing objects into compressed object streams. */
export function saveCompact(doc: PDFDocument): Promise<Uint8Array> {
  return doc.save({ useObjectStreams: true, addDefaultPage: false });
}

/** Level "Ligera": no visual change at all. */
export async function compressLossless(bytes: ArrayBuffer): Promise<Uint8Array> {
  return saveCompact(await loadForRewrite(bytes));
}
