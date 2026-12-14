// Mide la búsqueda por foto con imágenes que NO se usaron al indexar:
//   datos/pruebas/<CODIGO>/*.jpg  pieza que sí está en el catálogo
//   datos/pruebas/NINGUNO/*.jpg   objetos que no están en el catálogo
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { compararConIndice, crearVectorizador } from '../ia/imagenes.js';

const dirDatos = join(import.meta.dirname, '..', 'datos');
const dirPruebas = join(dirDatos, 'pruebas');
const { items } = JSON.parse(await readFile(join(dirDatos, 'indice-fotos.json'), 'utf8'));
const vectorizar = crearVectorizador(join(dirDatos, 'modelos'));

let total = 0, primero = 0, entreCinco = 0;
const dentro = [], fuera = [];
for (const d of (await readdir(dirPruebas, { withFileTypes: true })).filter(x => x.isDirectory())) {
  for (const n of (await readdir(join(dirPruebas, d.name))).filter(x => /\.(jpe?g|png|webp)$/i.test(x))) {
    const r = compararConIndice(await vectorizar(await readFile(join(dirPruebas, d.name, n))), items, { umbral: -1 });
    const codigos = r.candidatos.map(c => c.codigo);
    console.log(`${d.name}/${n}: ${r.candidatos.map(c => `${c.codigo} ${c.similitud.toFixed(2)}`).join(', ')}`);
    if (d.name === 'NINGUNO') { fuera.push(r.mejorSimilitud); continue; }
    total++;
    dentro.push(r.mejorSimilitud);
    if (codigos[0] === d.name) primero++;
    if (codigos.includes(d.name)) entreCinco++;
  }
}
console.log(`\nPieza correcta en primer lugar: ${primero}/${total}. Entre las 5: ${entreCinco}/${total}.`);
if (dentro.length) console.log(`Parecido más bajo de una pieza del catálogo: ${Math.min(...dentro).toFixed(2)}`);
if (fuera.length) console.log(`Parecido más alto de un objeto ajeno: ${Math.max(...fuera).toFixed(2)}`);
console.log('IMAGEN_UMBRAL debe quedar entre esos dos valores. Si se cruzan, el umbral no puede separarlos y hacen falta mejores fotos.');
