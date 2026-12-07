/**
 * Parses a human page range like "1-3, 5, 8-" into 0-based page indexes.
 * Returns null when the text is not a valid range.
 */
export function parseRanges(text: string, pageCount: number): Set<number> | null {
  const result = new Set<number>();
  // Join "1 - 3" into "1-3" first, so the spaces around the dash aren't taken as separators.
  const parts = text.replace(/\s*-\s*/g, '-').split(/[,;\s]+/).filter(Boolean);
  if (parts.length === 0) return null;

  for (const part of parts) {
    const m = /^(\d*)\s*-\s*(\d*)$/.exec(part) ?? /^(\d+)$/.exec(part);
    if (!m) return null;
    const isRange = part.includes('-');
    const from = m[1] ? Number(m[1]) : 1;
    const to = isRange ? (m[2] ? Number(m[2]) : pageCount) : from;
    if (from < 1 || to < from || from > pageCount) return null;
    for (let p = from; p <= Math.min(to, pageCount); p++) result.add(p - 1);
  }
  return result;
}
