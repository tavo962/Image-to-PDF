/**
 * Reads the EXIF Orientation tag (1–8) of a JPEG, or 1 when it has none.
 * Phones save portrait photos sideways and set this tag: browsers apply it when
 * showing the picture, but a JPEG embedded as is in a PDF ignores it.
 */
export function jpegOrientation(bytes: ArrayBuffer): number {
  const view = new DataView(bytes);
  if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return 1;

  let offset = 2;
  while (offset + 4 <= view.byteLength) {
    const marker = view.getUint16(offset);
    if ((marker & 0xff00) !== 0xff00 || marker === 0xffda) break; // image data starts: no more metadata
    const length = view.getUint16(offset + 2);
    if (marker === 0xffe1 && length >= 16 && view.getUint32(offset + 4) === 0x45786966 /* "Exif" */) {
      return tiffOrientation(view, offset + 10, Math.min(offset + 2 + length, view.byteLength));
    }
    offset += 2 + length;
  }
  return 1;
}

/** Looks for tag 0x0112 in the first IFD of the TIFF block that starts at `tiff`. */
function tiffOrientation(view: DataView, tiff: number, end: number): number {
  if (tiff + 8 > end) return 1;
  const little = view.getUint16(tiff) === 0x4949; // "II" = little endian, "MM" = big endian
  const ifd = tiff + view.getUint32(tiff + 4, little);
  if (ifd + 2 > end) return 1;

  const count = view.getUint16(ifd, little);
  for (let i = 0; i < count; i++) {
    const entry = ifd + 2 + i * 12;
    if (entry + 12 > end) break;
    if (view.getUint16(entry, little) === 0x0112) {
      const value = view.getUint16(entry + 8, little);
      return value >= 1 && value <= 8 ? value : 1;
    }
  }
  return 1;
}
