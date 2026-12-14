import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { crearApp } from '../app.js';
import { compararConIndice, crearBuscadorImagenes, ErrorImagen, MODELO } from '../ia/imagenes.js';
import { crearProveedorOllama } from '../ia/proveedor.js';

// Ollama simulado: cada prueba decide qué contesta el modelo.
let respuestas = [];
let peticiones = [];
let apagado = false;
const fetchFalso = async (url, opts) => {
  if (apagado) throw new TypeError('fetch failed');
  if (url.endsWith('/api/tags')) return Response.json({ models: [{ name: 'qwen3:8b' }] });
  peticiones.push(JSON.parse(opts.body));
  return Response.json({ message: { content: respuestas.shift() ?? '' } });
};

let servidor, base;
before(async () => {
  const dirDatos = await mkdtemp(join(tmpdir(), 'gid-'));
  await writeFile(join(dirDatos, 'indice-fotos.json'), JSON.stringify({ modelo: MODELO, items: [{ codigo: 'FIL-0001', archivo: 'FIL-0001/1.jpg', vector: [1, 0] }] }));
  const vectorizar = async b => { if (b.toString() === 'rota') throw new ErrorImagen('El archivo no es una imagen válida'); return [1, 0]; };
  const app = crearApp({ proveedor: crearProveedorOllama({ fetchFn: fetchFalso }), imagenes: crearBuscadorImagenes({ dirDatos, vectorizar }), dirDatos });
  await new Promise(r => { servidor = app.listen(0, '127.0.0.1', r); });
  base = `http://127.0.0.1:${servidor.address().port}/api/ia`;
});
after(() => servidor.close());

const post = (ruta, cuerpo) => fetch(`${base}/${ruta}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
const preparar = (...r) => { respuestas = r; peticiones = []; apagado = false; };
const interpretar = { pregunta: '¿Qué falta?', consultas: [{ id: 'stock-bajo', descripcion: 'Productos por agotarse' }] };

test('interpreta con una consulta permitida', async () => {
  preparar(JSON.stringify({ consulta: 'stock-bajo', termino: ' filtro ' }));
  assert.deepEqual(await (await post('interpretar', interpretar)).json(), { consulta: 'stock-bajo', termino: 'filtro' });
  assert.deepEqual(peticiones[0].format.properties.consulta.enum, ['stock-bajo', 'ninguna']);
});

test('rechaza una consulta inventada después de reintentar', async () => {
  const mala = JSON.stringify({ consulta: 'borrar-todo', termino: '' });
  preparar(mala, mala);
  assert.equal((await post('interpretar', interpretar)).status, 503);
  assert.equal(peticiones.length, 2);
});

test('reintenta cuando el JSON es inválido', async () => {
  preparar('{"consulta":', JSON.stringify({ consulta: 'ninguna', termino: '' }));
  assert.equal((await (await post('interpretar', interpretar)).json()).consulta, null);
});

test('el esquema enviado al modelo no lleva límites de longitud', async () => {
  preparar(JSON.stringify({ texto: 'Conviene resurtir.' }));
  const r = await post('redactar', { pregunta: '¿Qué falta?', resumen: '1 producto.', filas: [{ producto: 'FIL-0001', disponible: 0 }], sinCifras: true });
  assert.equal((await r.json()).texto, 'Conviene resurtir.');
  assert.doesNotMatch(JSON.stringify(peticiones[0].format), /minLength|maxLength/);
  assert.match(peticiones[0].messages[0].content, /No escribas cantidades/);
});

test('con Ollama apagado responde 503 y lo refleja en el estado', async () => {
  preparar();
  apagado = true;
  assert.equal((await post('interpretar', interpretar)).status, 503);
  const estado = await (await fetch(`${base}/estado`)).json();
  assert.equal(estado.texto, false);
  assert.equal(estado.imagenes, true);
});

test('rechaza solicitudes mal formadas sin llamar al modelo', async () => {
  preparar();
  assert.equal((await post('interpretar', { pregunta: '' })).status, 400);
  assert.equal(peticiones.length, 0);
});

test('identificar: válida, dañada y de otro tipo', async () => {
  const enviar = (tipo, body) => fetch(`${base}/identificar`, { method: 'POST', headers: { 'Content-Type': tipo }, body });
  assert.equal((await (await enviar('image/jpeg', 'ok')).json()).candidatos[0].codigo, 'FIL-0001');
  assert.equal((await enviar('image/jpeg', 'rota')).status, 422);
  assert.equal((await enviar('application/pdf', 'ok')).status, 415);
  assert.equal((await enviar('image/jpeg', Buffer.alloc(9 * 1024 * 1024))).status, 413);
});

test('cada producto cuenta su mejor foto y el umbral evita proponer por proponer', () => {
  const items = [
    { codigo: 'A', archivo: 'A/1', vector: [0, 1] }, { codigo: 'A', archivo: 'A/2', vector: [1, 0] },
    { codigo: 'B', archivo: 'B/1', vector: [0.6, 0.8] },
  ];
  const r = compararConIndice([1, 0], items, { umbral: 0.5 });
  assert.deepEqual(r.candidatos.map(c => [c.codigo, c.archivo]), [['A', 'A/2'], ['B', 'B/1']]);
  assert.deepEqual(compararConIndice([-1, 0], items, { umbral: 0.5 }).candidatos, []);
});
