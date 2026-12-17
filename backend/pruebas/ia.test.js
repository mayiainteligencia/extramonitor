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
  const dirDatos = await mkdtemp(join(tmpdir(), 'git-'));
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

const widgets = {
  pregunta: '¿Cuánto facturamos por cliente?', consulta: 'Facturas registradas',
  dimensiones: [{ id: 'cliente', descripcion: 'por cliente' }], medidas: [{ id: 'importe', descripcion: 'Importe (pesos)' }],
};
const propuesta = { tipo: 'lista', medida: 'importe', operacion: 'suma', agrupar: 'cliente', orden: 'mayor' };

test('diseña widgets solo con los campos ofrecidos', async () => {
  preparar(JSON.stringify({ widgets: [propuesta] }));
  assert.deepEqual(await (await post('widgets', widgets)).json(), { widgets: [propuesta] });
  const { medida, agrupar } = peticiones[0].format.properties.widgets.items.properties;
  assert.deepEqual([medida.enum, agrupar.enum], [['conteo', 'importe'], ['ninguna', 'cliente']]);
});

test('widgets: rechaza un campo inventado y acepta una consulta sin medidas', async () => {
  const mala = JSON.stringify({ widgets: [{ ...propuesta, medida: 'utilidad' }] });
  preparar(mala, mala);
  assert.equal((await post('widgets', widgets)).status, 503);
  assert.equal(peticiones.length, 2);
  preparar(JSON.stringify({ widgets: [{ ...propuesta, medida: 'conteo' }] }));
  assert.equal((await post('widgets', { ...widgets, medidas: [] })).status, 200);
  assert.equal((await post('widgets', { ...widgets, consulta: '' })).status, 400);
});

test('con Ollama apagado responde 503 y lo refleja en el estado', async () => {
  preparar();
  apagado = true;
  assert.equal((await post('interpretar', interpretar)).status, 503);
  assert.equal((await post('widgets', widgets)).status, 503);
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

test('registro de conversaciones: guarda una línea por pregunta, valida y se puede apagar', async () => {
  const { crearRegistro, diaLocal } = await import('../ia/conversaciones.js');
  const { readFile } = await import('node:fs/promises');
  const dir = await mkdtemp(join(tmpdir(), 'git-conv-'));
  const entrada = {
    rol: 'direccion', pregunta: '¿Qué está por agotarse?', modo: 'ia', consulta: 'stock-bajo', termino: '', resumen: '9 productos.', total: 9,
    sinCoincidencia: false, comentario: 'Conviene resurtir.', descartados: ['Hay 7 urgentes.'],
    widgets: { origen: 'ia', propuestas: ['lista suma sugerido_comprar por producto'] }, segundos: { consulta: 0.4, widgets: 0.9, comentario: 1.8 },
  };
  for (const activo of [true, false]) {
    const app = crearApp({ proveedor: crearProveedorOllama({ fetchFn: fetchFalso }), imagenes: crearBuscadorImagenes({ dirDatos: dir, vectorizar: async () => [1, 0] }), dirDatos: dir, registro: crearRegistro({ dir: join(dir, String(activo)), activo }) });
    const s = await new Promise(r => { const x = app.listen(0, '127.0.0.1', () => r(x)); });
    const url = `http://127.0.0.1:${s.address().port}/api/ia`;
    const enviar = cuerpo => fetch(`${url}/conversacion`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
    assert.deepEqual(await (await enviar(entrada)).json(), { guardado: activo });
    assert.equal((await enviar({ ...entrada, pregunta: 'x'.repeat(501) })).status, 400);
    assert.equal((await enviar({ ...entrada, rol: 'otro' })).status, 400);
    assert.equal((await enviar({ ...entrada, widgets: { origen: 'otro', propuestas: [] } })).status, 400);
    assert.equal((await (await fetch(`${url}/estado`)).json()).registro, activo);
    s.close();
    const archivo = await readFile(join(dir, String(activo), `${diaLocal()}.jsonl`), 'utf8').catch(() => null);
    if (activo) assert.deepEqual(archivo.trim().split('\n').map(l => { const { fecha, ...resto } = JSON.parse(l); assert.ok(fecha); return resto; }), [entrada]);
    else assert.equal(archivo, null);
  }
  // Se borran los días viejos y se conserva el de hoy.
  const { writeFile: escribir, readdir } = await import('node:fs/promises');
  const reg = crearRegistro({ dir: join(dir, 'true'), activo: true, diasConservar: 30 });
  await escribir(join(dir, 'true', '2020-01-01.jsonl'), '{}\n');
  assert.equal(await reg.purgar(), 1);
  assert.deepEqual(await readdir(join(dir, 'true')), [`${diaLocal()}.jsonl`]);
});
