# Ollin

Herramienta web para **unir**, **dividir** y **comprimir PDFs**, y **convertir imágenes a PDF** (tamaño carta).
Todo se procesa en el navegador: los archivos nunca se suben a un servidor.

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- `pdf-lib` (generar, unir y dividir) · `pdfjs-dist` (miniaturas) · `@dnd-kit` (arrastrar y soltar) · `jszip`
- Firebase Hosting

## Scripts

```bash
npm install
npm run dev      # servidor local
npm run build    # verifica tipos y genera dist/
npm run deploy   # build + firebase deploy --only hosting
```

## Estructura

```
src/
  components/      UI reutilizable (DropZone, PageCard, SortableGrid, Toast…)
  hooks/           useHashRoute (rutas #/unir, #/dividir, #/comprimir, #/imagenes), usePdfLibrary
  lib/             lógica sin UI: pdfBuild, pdfRender, imageLayout, imagesToPdf, ranges, download
    compress/      niveles de compresión: lossless, recompressImages, rasterize
  features/
    home/          pantalla inicial con las 4 opciones
    merge/         Unir PDF
    split/         Dividir PDF
    compress/      Comprimir PDF
    images/        Imágenes a PDF
```
