import { MAX_FILE_SIZE } from '../config';

export const uid = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export const isPdf = (file: File): boolean =>
  file.type === 'application/pdf' || /\.pdf$/i.test(file.name);

export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/bmp', 'image/gif'];

export const isImage = (file: File): boolean =>
  IMAGE_TYPES.includes(file.type) || /\.(png|jpe?g|webp|bmp|gif)$/i.test(file.name);

export const baseName = (name: string): string => name.replace(/\.[^.]+$/, '');

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${parseFloat((bytes / 1024 ** i).toFixed(1))} ${units[i]}`;
}

export const plural = (n: number, singular: string, pluralForm = `${singular}s`): string =>
  `${n} ${n === 1 ? singular : pluralForm}`;

/** Error shown when a file is rejected for exceeding MAX_FILE_SIZE. */
export const fileTooLargeMessage = (name: string, size: number): string =>
  `"${name}" no se pudo subir: no se permiten archivos de más de ${formatBytes(MAX_FILE_SIZE)} y tu archivo pesa ${formatBytes(size)}.`;
