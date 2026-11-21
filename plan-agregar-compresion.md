# Plan: agregar "Comprimir PDF"

> **Estado (2026-11-21): implementado.** Están listas la Fase 1, la Fase 2 (nivel Recomendada) y la opción "Reducir peso" en Imágenes a PDF.
> Probado en Chrome con un PDF de prueba de 7.5 MB: Ligera → conserva el original (no había nada que ganar) · Recomendada → 628 KB · Extrema → 267 KB.
> **Diferencias con el plan:**
> - La compresión corre en el hilo principal, cediendo el control a la interfaz entre imagen e imagen (u hoja y hoja). La barra de progreso funciona, pero con PDFs muy grandes la interfaz puede ir algo lenta. Pasarla a un Web Worker queda pendiente.
> - No se usa Ghostscript (opción D) ni servidor (opción E).

## Objetivo

Agregar una cuarta opción en la pantalla de inicio, **Comprimir PDF**, que reduzca el tamaño de uno o varios PDFs **sin que salgan del navegador**. Esa es la promesa actual de la app ("tus archivos nunca salen de tu equipo") y conviene mantenerla.

---

## 1. ¿Qué hace pesado a un PDF?

| Qué ocupa espacio | Peso típico | ¿Se puede reducir en el navegador? |
|---|---|---|
| **Imágenes** (fotos, escaneos) | 70–95 % en PDFs escaneados o con fotos | ✅ Sí. Es donde más se gana |
| Fuentes incrustadas | 50 KB a 2 MB | ⚠️ Difícil (habría que hacer subsetting de fuentes) |
| Objetos duplicados o sin uso, metadatos | 1–15 % | ✅ Sí, sin pérdida de calidad |
| Flujos sin comprimir | Varía | ✅ Sí, sin pérdida de calidad |
| Texto y vectores | Muy poco | No hace falta |

**Conclusión:** comprimir de verdad significa **recomprimir y reducir la resolución de las imágenes**. Lo demás ayuda poco.

---

## 2. Opciones técnicas

### A. Optimización sin pérdida (pdf-lib, ya instalada)
- Se vuelve a guardar el PDF con `useObjectStreams: true`, se quitan metadatos y objetos huérfanos.
- **Ahorro:** 0–15 %. **Esfuerzo:** bajo (~0.5 día). **Riesgo:** casi ninguno.
- Sirve para PDFs generados por Word o Excel, pero casi no ayuda con escaneos.

### B. Recomprimir las imágenes dentro del PDF (pdf-lib, nivel bajo)
- Se recorren los objetos de imagen (`XObject /Image`), cada una se decodifica, se reduce a ~150 dpi con `canvas` y se vuelve a codificar como JPEG con calidad de 0.6 a 0.8. Luego se reemplaza el flujo original.
- **Ahorro:** 40–85 % en PDFs con fotos. El texto se sigue pudiendo **seleccionar y buscar**.
- **Esfuerzo:** alto (~4–6 días). Las imágenes JPEG (`DCTDecode`) son fáciles. Las imágenes `FlateDecode` traen píxeles crudos y hay que manejar espacios de color (RGB, Gray, CMYK, Indexed), bits por componente, transparencias (`SMask`) y máscaras. Hay que cubrir muchos casos raros.
- Es la opción de **mejor calidad entre lo que se puede hacer 100 % en el navegador** con licencia libre.

### C. "Rasterizar": convertir cada hoja en imagen (pdf.js + pdf-lib, ya instaladas)
- Cada página se dibuja con pdf.js a N dpi, se exporta como JPEG y se arma un PDF nuevo con esas imágenes. Reutiliza código que ya existe (`renderThumbnail` e `imagesToPdf`).
- **Ahorro:** 50–95 % en escaneos.
- **Contras:** se **pierde el texto seleccionable y buscable**, los vectores se ven borrosos al hacer zoom y se pierden formularios, enlaces y anotaciones. Un PDF que solo tiene texto puede salir **más pesado**.
- **Esfuerzo:** bajo (~1–1.5 días).

### D. Ghostscript compilado a WebAssembly
- Es el mismo motor que usan iLovePDF y SmallPDF (`-dPDFSETTINGS=/ebook`, `/screen`). Da el mejor resultado y conserva el texto.
- **Contras:**
  - El archivo `.wasm` pesa entre **15 y 20 MB** y se descarga al abrir la herramienta.
  - La licencia es **AGPL**: si se distribuye, la app tendría que publicar su código bajo AGPL, o habría que comprar una licencia comercial a Artifex. **Esto requiere tu decisión.**
- **Esfuerzo:** medio (~2–3 días). La integración es sencilla; el trabajo está en la carga y el Web Worker.

### E. Comprimir en un servidor (Cloud Function con Ghostscript)
- Da el mejor resultado y no le pesa nada al navegador.
- **Contras:** rompe la promesa de privacidad, requiere el plan **Blaze** de Firebase (pago por uso), y hay que manejar límites de tamaño (32 MB por request en Functions), seguridad y costos.
- No lo recomiendo para esta app.

---

## 3. Recomendación: 3 niveles, en 2 fases

La pantalla mostraría **tres tarjetas grandes**, igual que el inicio:

| Nivel | Qué hace por dentro | Para quién |
|---|---|---|
| 🟢 **Ligera**: "Misma calidad" | A (sin pérdida) | Documentos de oficina |
| 🟣 **Recomendada**: "Buena calidad, mucho menos peso" | A + B (imágenes a 150 dpi, JPEG 0.75) | La mayoría de los casos |
| 🔴 **Extrema**: "Lo más ligero posible" | C (hojas a 100 dpi, JPEG 0.6) | Escaneos que hay que mandar por correo o WhatsApp |

### Fase 1 (~2 días): se puede entregar pronto
1. Agregar la tarjeta "Comprimir PDF" en el inicio y la ruta `#/comprimir`.
2. Implementar el nivel **Ligera** (A) y el nivel **Extrema** (C).
3. Mostrar el resultado antes de descargar: *"4.8 MB → 1.2 MB (−75 %)"*, con una barra de comparación.
4. Si el resultado sale **más pesado** que el original, avisar y ofrecer el original (pasa con PDFs de solo texto en el nivel Extrema).
5. Aceptar varios PDFs: cada uno se comprime por separado y se descargan en ZIP (ya existe `downloadOutputs`).

### Fase 2 (~4–6 días): calidad profesional
6. Implementar el nivel **Recomendada** (B): recompresión de imágenes manteniendo el texto.
7. Opcional: un control de calidad avanzado (dpi y calidad JPEG) dentro de un panel "Más opciones".
8. Si B queda corto en casos reales, evaluar D (Ghostscript WASM) **solo si se resuelve la licencia**.

### Mejora rápida adicional (~1 hora)
- En **Imágenes a PDF**, agregar la opción "Reducir peso". Las fotos de celular (4000×3000 px) se reducirían a ~2000 px y se pasarían a JPEG antes de meterlas al PDF. Hoy se incrustan tal cual y los PDFs salen pesados.

---

## 4. Arquitectura propuesta (encaja con la estructura actual)

```
src/
  features/compress/
    CompressPdf.tsx          # pantalla: subir → elegir nivel → resultado
    CompressResult.tsx       # comparación de tamaños antes/después
  lib/compress/
    index.ts                 # compressPdf(bytes, level, onProgress)
    lossless.ts              # nivel A
    recompressImages.ts      # nivel B (fase 2)
    rasterize.ts             # nivel C
  workers/
    compress.worker.ts       # corre la compresión fuera del hilo de la UI
```

- **Web Worker:** comprimir un PDF de 100 hojas puede tardar varios segundos. Si se hace en el worker, la interfaz no se congela y se puede mostrar una barra de progreso ("Hoja 23 de 100"). pdf.js ya trabaja con worker. Para dibujar en canvas dentro del worker se usa `OffscreenCanvas`, que está disponible en Chrome, Edge, Firefox y Safari 17+.
- **Reutilización:** `usePdfLibrary` (carga y miniaturas), `DropZone`, `OptionCards`, `ActionBar`, `downloadOutputs` y `renderThumbnail` ya existen.

---

## 5. Riesgos y cómo mitigarlos

| Riesgo | Mitigación |
|---|---|
| Falta de memoria con PDFs grandes en celulares | Procesar hoja por hoja, liberar cada canvas, poner un límite (por ejemplo 200 MB) y avisar |
| PDFs con contraseña | Detectar `PasswordException` y avisar (ya se hace en Unir y Dividir) |
| El nivel Extrema quita texto, formularios y enlaces | Explicarlo en la tarjeta: *"El texto ya no se podrá seleccionar"* |
| El resultado pesa más que el original | Comparar tamaños y ofrecer el original |
| Imágenes raras (CMYK, 16 bits, JBIG2, JPX) en el nivel B | Si una imagen no se puede procesar, dejarla como está en lugar de fallar |

---

## 6. Decisiones que necesito de ti

1. ¿Te parece bien el enfoque de **3 niveles** con la Fase 1 primero?
2. ¿Descartamos el servidor (E) para mantener la privacidad? Es mi recomendación.
3. ¿Consideramos Ghostscript (D) a futuro, sabiendo que su licencia es AGPL o de pago?
4. ¿Agrego ya la opción "Reducir peso" en Imágenes a PDF?
