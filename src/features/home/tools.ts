import { Combine, FileArchive, Images, Scissors, type LucideIcon } from 'lucide-react';
import type { Route } from '../../hooks/useHashRoute';

export interface ToolInfo {
  route: Exclude<Route, 'home'>;
  title: string;
  description: string;
  icon: LucideIcon;
  gradient: string;
  glow: string;
}

export const TOOLS: ToolInfo[] = [
  {
    route: 'unir',
    title: 'Unir PDF',
    description: 'Junta varios PDFs en uno solo y acomoda las hojas arrastrándolas.',
    icon: Combine,
    gradient: 'from-violet-500 to-brand-700 shadow-brand-600/40',
    glow: 'group-hover:shadow-brand-500/30',
  },
  {
    route: 'dividir',
    title: 'Dividir PDF',
    description: 'Elige qué hojas quieres conservar de uno o varios PDFs.',
    icon: Scissors,
    gradient: 'from-fuchsia-500 to-pink-600 shadow-fuchsia-600/40',
    glow: 'group-hover:shadow-fuchsia-500/30',
  },
  {
    route: 'comprimir',
    title: 'Comprimir PDF',
    description: 'Reduce el peso de tus PDFs para enviarlos por correo o WhatsApp.',
    icon: FileArchive,
    gradient: 'from-emerald-500 to-teal-600 shadow-emerald-600/40',
    glow: 'group-hover:shadow-emerald-500/30',
  },
  {
    route: 'imagenes',
    title: 'Imágenes a PDF',
    description: 'Convierte tus fotos PNG o JPG en un PDF tamaño carta.',
    icon: Images,
    gradient: 'from-indigo-500 to-violet-600 shadow-indigo-600/40',
    glow: 'group-hover:shadow-indigo-500/30',
  },
];
