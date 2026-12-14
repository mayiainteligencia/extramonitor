// Lee datos/fotos/<CODIGO>/*.jpg y genera datos/indice-fotos.json. La primera vez descarga el modelo.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { crearVectorizador, MODELO } from '../ia/imagenes.js';

const dirDatos = join(import.meta.dirname, '..', 'datos');
const dirFotos = join(dirDatos, 'fotos');
await mkdir(dirFotos, { recursive: true });

const vectorizar = crearVectorizador(join(dirDatos, 'modelos'), { permitirDescarga: true });
const items = [];
let omitidas = 0;

for (const carpeta of (await readdir(dirFotos, { withFileTypes: true })).filter(d => d.isDirectory())) {
  const codigo = carpeta.name;
  if (!/^[A-Z]{3}-\d{4}$/.test(codigo)) { console.warn(`Carpeta omitida, no es un código de producto: ${codigo}`); continue; }
  for (const nombre of (await readdir(join(dirFotos, codigo))).filter(n => !n.startsWith('.')).sort()) {
    if (!/\.(jpe?g|png|webp)$/i.test(nombre)) { console.warn(`Omitida, usa JPG, PNG o WebP: ${codigo}/${nombre}`); omitidas++; continue; }
    try {
      items.push({ codigo, archivo: `${codigo}/${nombre}`, vector: await vectorizar(await readFile(join(dirFotos, codigo, nombre))) });
    } catch (e) {
      console.warn(`Omitida ${codigo}/${nombre}: ${e.message}`); omitidas++;
    }
  }
}

await writeFile(join(dirDatos, 'indice-fotos.json'), JSON.stringify({ modelo: MODELO, items }));
console.log(`${items.length} foto(s) de ${new Set(items.map(i => i.codigo)).size} producto(s); ${omitidas} omitida(s)`);
