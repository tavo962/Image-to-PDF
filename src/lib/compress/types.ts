export type CompressionLevel = 'light' | 'recommended' | 'extreme';

/** Called with work done so far, e.g. (3, 10) → "3 de 10". */
export type ProgressFn = (done: number, total: number) => void;

export class EncryptedPdfError extends Error {
  constructor() {
    super('El PDF está protegido con contraseña');
    this.name = 'EncryptedPdfError';
  }
}

/** Lets React repaint the progress bar between heavy steps. */
export const yieldToUi = () => new Promise<void>((r) => setTimeout(r, 0));
