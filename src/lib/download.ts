import JSZip from 'jszip';

export interface OutputFile {
  name: string;
  bytes: Uint8Array;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const pdfBlob = (bytes: Uint8Array): Blob =>
  new Blob([bytes as BlobPart], { type: 'application/pdf' });

/** Downloads a single PDF directly, or several bundled in a ZIP. */
export async function downloadOutputs(files: OutputFile[], zipName: string): Promise<void> {
  if (files.length === 1) {
    downloadBlob(pdfBlob(files[0].bytes), files[0].name);
    return;
  }
  const zip = new JSZip();
  const used = new Set<string>();
  for (const f of files) {
    let name = f.name;
    for (let n = 2; used.has(name); n++) name = f.name.replace(/\.pdf$/i, ` (${n}).pdf`);
    used.add(name);
    zip.file(name, f.bytes);
  }
  downloadBlob(await zip.generateAsync({ type: 'blob' }), zipName);
}
