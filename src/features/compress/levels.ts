import { Feather, Sparkles, Zap, type LucideIcon } from 'lucide-react';
import type { CompressionLevel } from '../../lib/compress';

export interface LevelInfo {
  value: CompressionLevel;
  title: string;
  description: string;
  saving: string;
  icon: LucideIcon;
  accent: string;
  recommended?: boolean;
  warning?: string;
}

export const LEVELS: LevelInfo[] = [
  {
    value: 'light',
    title: 'Ligera',
    description: 'Misma calidad, sin ningún cambio visual.',
    saving: 'Ahorro típico 0–15 %',
    icon: Feather,
    accent: 'from-sky-500 to-cyan-600',
  },
  {
    value: 'recommended',
    title: 'Recomendada',
    description: 'Buena calidad y mucho menos peso. El texto se sigue pudiendo seleccionar.',
    saving: 'Ahorro típico 40–80 %',
    icon: Sparkles,
    accent: 'from-brand-500 to-fuchsia-600',
    recommended: true,
  },
  {
    value: 'extreme',
    title: 'Extrema',
    description: 'Lo más ligero posible, ideal para escaneos.',
    saving: 'Ahorro típico 50–95 %',
    icon: Zap,
    accent: 'from-amber-500 to-rose-600',
    warning: 'El texto ya no se podrá seleccionar ni buscar.',
  },
];
