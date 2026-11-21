export type Orientation = 'auto' | 'portrait' | 'landscape';
export type Margin = 'none' | 'small' | 'large';
export type Fit = 'contain' | 'stretch' | 'original';
export type Layout = 'one-per-page' | 'combined';
export type Quality = 'original' | 'reduced';

export interface ImageSettings {
  orientation: Orientation;
  margin: Margin;
  fit: Fit;
  layout: Layout;
  quality: Quality;
}

export const DEFAULT_IMAGE_SETTINGS: ImageSettings = {
  orientation: 'auto',
  margin: 'small',
  fit: 'contain',
  layout: 'one-per-page',
  quality: 'original',
};

/** US Letter in PDF points (1/72 in). */
export const LETTER = { short: 612, long: 792 } as const;
const MARGIN_PT: Record<Margin, number> = { none: 0, small: 36, large: 72 };
const COMBINED_GAP_PT = 10;

export interface Size {
  width: number;
  height: number;
}

/** Rectangle in points, origin at top-left of the page. */
export interface Placement {
  index: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PageLayout {
  orientation: 'portrait' | 'landscape';
  width: number;
  height: number;
  margin: number;
  placements: Placement[];
}

function resolveOrientation(o: Orientation, ref: Size): 'portrait' | 'landscape' {
  if (o !== 'auto') return o;
  return ref.width > ref.height ? 'landscape' : 'portrait';
}

function fitInto(img: Size, slot: Omit<Placement, 'index'>, fit: Fit) {
  if (fit === 'stretch') return slot;
  const scale =
    fit === 'contain'
      ? Math.min(slot.w / img.width, slot.h / img.height)
      : Math.min(1, slot.w / img.width, slot.h / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  return { x: slot.x + (slot.w - w) / 2, y: slot.y + (slot.h - h) / 2, w, h };
}

function makePage(orientation: 'portrait' | 'landscape', margin: number): PageLayout {
  const portrait = orientation === 'portrait';
  return {
    orientation,
    width: portrait ? LETTER.short : LETTER.long,
    height: portrait ? LETTER.long : LETTER.short,
    margin,
    placements: [],
  };
}

/** Computes every page of the output PDF. Shared by preview and generator. */
export function computeLayout(images: readonly Size[], s: ImageSettings): PageLayout[] {
  if (images.length === 0) return [];
  const margin = MARGIN_PT[s.margin];

  if (s.layout === 'combined' && images.length > 1) {
    const page = makePage(resolveOrientation(s.orientation, images[0]), margin);
    const availW = page.width - margin * 2;
    const availH = page.height - margin * 2;
    const n = images.length;
    const slotH = (availH - COMBINED_GAP_PT * (n - 1)) / n;
    images.forEach((img, index) => {
      const slot = { x: margin, y: margin + index * (slotH + COMBINED_GAP_PT), w: availW, h: slotH };
      page.placements.push({ index, ...fitInto(img, slot, s.fit) });
    });
    return [page];
  }

  return images.map((img, index) => {
    const page = makePage(resolveOrientation(s.orientation, img), margin);
    const slot = { x: margin, y: margin, w: page.width - margin * 2, h: page.height - margin * 2 };
    page.placements.push({ index, ...fitInto(img, slot, s.fit) });
    return page;
  });
}
