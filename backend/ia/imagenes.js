// Identificación por similitud: DINOv2 convierte cada foto en un vector y se comparan por coseno.
// Corre en CPU; la GPU queda libre para el modelo de texto. La foto consultada no se guarda.
import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { env, pipeline, RawImage } from '@huggingface/transformers';
import sharp from 'sharp';

export const MODELO = 'onnx-community/dinov2-small';
export class ErrorImagen extends Error {}

/** Solo se descarga el modelo al indexar; el servidor usa la copia local. */
export function crearVectorizador(dirModelos, { permitirDescarga = false } = {}) {
  env.cacheDir = dirModelos;
  env.allowRemoteModels = permitirDescarga;
  let extractor;
  return async function vectorizar(buffer) {
    let data, info;
    try {
      // rotate() aplica la orientación EXIF: las fotos de celular suelen venir giradas.
      ({ data, info } = await sharp(buffer).rotate().flatten({ background: '#ffffff' }).toColourspace('srgb')
        .resize(640, 640, { fit: 'inside', withoutEnlargement: true }).raw().toBuffer({ resolveWithObject: true }));
    } catch {
      throw new ErrorImagen('El archivo no es una imagen válida');
    }
    extractor ??= pipeline('image-feature-extraction', MODELO, { dtype: 'fp32' }).catch(e => { extractor = undefined; throw e; });
    const salida = await (await extractor)(new RawImage(new Uint8ClampedArray(data), info.width, info.height, info.channels));
    return normalizar(Array.from(salida.data.slice(0, salida.dims.at(-1)))); // token CLS
  };
}

export function normalizar(v) {
  const n = Math.hypot(...v);
  if (!Number.isFinite(n) || n === 0) throw new ErrorImagen('No se pudo analizar la imagen');
  return v.map(x => x / n);
}

/** Ordena productos por su foto más parecida. Debajo del umbral no propone nada. */
export function compararConIndice(vector, items, { umbral, max = 5 }) {
  const mejor = new Map();
  for (const it of items) {
    let s = 0;
    for (let i = 0; i < vector.length; i++) s += vector[i] * it.vector[i];
    const previo = mejor.get(it.codigo);
    if (!previo || s > previo.similitud) mejor.set(it.codigo, { codigo: it.codigo, archivo: it.archivo, similitud: s });
  }
  const orden = [...mejor.values()].sort((a, b) => b.similitud - a.similitud);
  const mejorSimilitud = orden[0]?.similitud ?? 0;
  const coincidencia = orden.length > 0 && mejorSimilitud >= umbral;
  return { coincidencia, mejorSimilitud, candidatos: coincidencia ? orden.slice(0, max) : [] };
}

export function crearBuscadorImagenes({ dirDatos, umbral = 0.6, vectorizar }) {
  const ruta = join(dirDatos, 'indice-fotos.json');
  let cache = { mtime: 0, items: [] };

  async function indice() {
    try {
      const { mtimeMs } = await stat(ruta);
      if (mtimeMs !== cache.mtime) {
        const json = JSON.parse(await readFile(ruta, 'utf8'));
        cache = { mtime: mtimeMs, items: json.modelo === MODELO ? json.items : [] };
      }
    } catch {
      cache = { mtime: 0, items: [] };
    }
    return cache.items;
  }

  return {
    async fotos() {
      const r = {};
      for (const it of await indice()) r[it.codigo] ??= it.archivo;
      return r;
    },
    async identificar(buffer) {
      const items = await indice();
      if (!items.length) throw new ErrorImagen('Todavía no hay fotos indexadas');
      return compararConIndice(await vectorizar(buffer), items, { umbral });
    },
  };
}
