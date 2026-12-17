// Ensayo de la demo: hace las preguntas al modelo real con el mismo código de la app y deja un resumen corto.
// Uso: npm run ensayo. Si el backend no está corriendo, lo arranca y lo cierra al terminar.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';

const RAIZ = join(import.meta.dirname, '..');
const BACKEND = join(RAIZ, '..', 'backend');
const BASE = process.env.IA_URL || 'http://127.0.0.1:3001';
const SALIDA = join(RAIZ, 'ensayo-resultado.md');

// [pregunta, rol, consulta esperada (null = no debe responder con datos), ¿debe avisar que no hay coincidencias?, cómo debe empezar el título de algún widget propuesto por el modelo]
const CASOS = [
  ['¿Qué refacciones están por agotarse?', 'direccion', 'stock-bajo'],
  ['¿Qué piezas urge surtir?', 'direccion', 'stock-bajo'],
  ['¿Tenemos llantas 7.00-12?', 'direccion', 'existencias'],
  ['¿Qué pedidos esperan proveedor?', 'direccion', 'pedidos-espera'],
  ['¿Qué pedidos siguen abiertos?', 'direccion', 'pedidos-abiertos'],
  ['¿Qué órdenes hay en el taller?', 'direccion', 'ordenes-taller'],
  ['¿Qué rentas están por vencer?', 'direccion', 'rentas-por-vencer'],
  ['¿Qué montacargas están disponibles?', 'direccion', 'montacargas-disponibles'],
  ['¿Qué mantenimientos están pendientes?', 'direccion', 'mantenimientos'],
  ['¿Qué clientes nos deben?', 'direccion', 'cobranza'],
  ['¿Cuánto nos debe Logística Industrial?', 'direccion', 'cobranza'],
  ['¿Cuánto nos debe Zapatería López?', 'direccion', 'cobranza', true],
  ['¿Qué prospectos siguen abiertos?', 'direccion', 'prospectos'],
  ['¿Qué línea deja más margen?', 'direccion', 'margenes'],
  ['¿Qué línea deja más margen?', 'comercial', null],
  ['¿Qué servicios se le han hecho al TY-88214?', 'direccion', 'historial-equipo'],
  ['¿Qué equipos tiene Logística Industrial?', 'direccion', 'equipos-cliente'],
  ['¿Qué ha salido del almacén?', 'direccion', 'movimientos'],
  ['¿Qué trabajos adicionales faltan por autorizar?', 'direccion', 'trabajos-adicionales'],
  ['¿Cuánto cuesta rentar un Caterpillar P5000 por semana?', 'direccion', 'tarifas-renta'],
  ['¿Cuánto cuesta prensar una llanta 6.50-10?', 'direccion', 'precio-prensado'],
  ['¿Qué cotizaciones siguen sin cerrar?', 'direccion', 'cotizaciones'],
  ['¿Cuánto facturamos en noviembre?', 'direccion', 'facturacion'],
  ['¿Cuánto hemos facturado a cada cliente?', 'direccion', 'facturacion', false, 'Importe por cliente'],
  ['¿Cuántas órdenes del taller tiene cada responsable?', 'direccion', 'ordenes-taller', false, 'Órdenes por responsable'],
  ['¿Cuántas piezas entraron y cuántas salieron del almacén?', 'direccion', 'movimientos', false, 'Piezas movidas por tipo'],
  ['¿Cuál es el total de las cotizaciones por estatus?', 'direccion', 'cotizaciones', false, 'Total sin IVA por estatus'],
  ['¿Cómo estará el clima mañana?', 'direccion', null],
];

const ejecutar = (cmd, args, cwd = RAIZ) => {
  try { return execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); } catch { return null; }
};

const fetchReal = globalThis.fetch;
let tiempos = {};
globalThis.fetch = async (url, opts) => {
  if (typeof url !== 'string' || !url.startsWith('/api/')) return fetchReal(url, opts);
  const inicio = performance.now();
  const r = await fetchReal(BASE + url, opts);
  const texto = await r.text();
  const paso = url.split('/').pop();
  tiempos[paso] = (tiempos[paso] ?? 0) + (performance.now() - inicio) / 1000;
  return new Response(texto, { status: r.status, headers: r.headers });
};
let avisos = [];
const infoReal = console.info;
console.info = (...a) => (String(a[0]).startsWith('[MAYIA]') ? avisos.push(a.join(' ').replace('[MAYIA] ', '')) : infoReal(...a));

const estado = async () => { try { return await (await fetchReal(`${BASE}/api/ia/estado`, { signal: AbortSignal.timeout(5_000) })).json(); } catch { return null; } };

// Si el ensayo se detiene, que no quede un resultado anterior que parezca nuevo.
rmSync(SALIDA, { force: true });

let hijo, vite;
try {
  let e = await estado();
  if (!e) {
    console.log('Arrancando el backend y cargando el modelo…');
    hijo = spawn(process.execPath, ['index.js'], { cwd: BACKEND, stdio: 'ignore' });
  }
  for (let i = 0; i < 60 && !e?.texto; i++) { await new Promise(r => setTimeout(r, 1_000)); e = await estado(); if (!hijo && i >= 5) break; }
  if (!e) throw new Error('El backend no arrancó. Corre "npm install" y "npm start" en backend para ver el error.');
  if (!e.texto) throw new Error(`El modelo ${e.modelo} no está disponible. Revisa que Ollama esté abierto y "ollama list".`);

  vite = await createServer({ root: RAIZ, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
  const { consultar, explicar, proponerWidgets } = await vite.ssrLoadModule('/src/application/asistente/responderPregunta.ts');

  const lineas = [];
  let bien = 0, comentarios = 0, conDatos = 0, disenados = 0;
  const interpretar = [], widgets = [], redactar = [];
  for (const [i, [pregunta, rol, esperada, sinCoincidencia = false, titulo]] of CASOS.entries()) {
    tiempos = {}; avisos = [];
    const { resultado, modoBasico } = await consultar(pregunta, rol);
    const diseno = resultado && !modoBasico ? await proponerWidgets(pregunta, resultado) : null;
    const comentario = resultado && !modoBasico ? await explicar(pregunta, resultado) : null;
    const fallas = [];
    if (modoBasico) fallas.push('respondió en modo básico');
    if ((resultado?.id ?? null) !== esperada) fallas.push(`esperaba ${esperada ?? 'no responder'} y eligió ${resultado?.id ?? 'ninguna'}`);
    else if (resultado && resultado.sinCoincidencia !== sinCoincidencia) fallas.push(sinCoincidencia ? 'no avisó que no hay coincidencias' : 'no encontró coincidencias');
    // Los widgets por defecto no cuentan: se mide lo que propuso el modelo.
    else if (titulo && !(diseno?.origen === 'ia' && diseno.widgets.some(w => w.titulo.startsWith(titulo)))) fallas.push(`el modelo no propuso «${titulo}»`);
    if (resultado && !resultado.sinCoincidencia) { conDatos++; if (comentario) comentarios++; if (diseno?.origen === 'ia') disenados++; }
    if (tiempos.interpretar) interpretar.push(tiempos.interpretar);
    if (tiempos.widgets) widgets.push(tiempos.widgets);
    if (tiempos.redactar) redactar.push(tiempos.redactar);
    if (!fallas.length) bien++;
    lineas.push(`${i + 1}. ${fallas.length ? `FALLA (${fallas.join('; ')})` : 'OK'} · ${pregunta}${rol === 'direccion' ? '' : ` [${rol}]`}`);
    if (resultado) lineas.push(`   Sistema: ${resultado.resumen}`);
    if (diseno?.widgets.length) lineas.push(`   Widgets${diseno.origen === 'ia' ? '' : ' (los de la consulta)'}: ${diseno.widgets.map(w => `${w.tipo} «${w.titulo}»`).join(', ')} · propuso: ${diseno.propuestas.join('; ') || 'nada'}`);
    if (comentario) lineas.push(`   IA: ${comentario.replace(/\s+/g, ' ')}`);
    for (const a of avisos) if (!resultado?.sinCoincidencia) lineas.push(`   ${a.replace(/\s+/g, ' ')}`);
    console.log(`${i + 1}/${CASOS.length} ${fallas.length ? 'FALLA' : 'OK'} ${pregunta}`);
  }

  const media = l => (l.length ? `${(l.reduce((s, x) => s + x, 0) / l.length).toFixed(1)} s (máx. ${Math.max(...l).toFixed(1)})` : '—');
  let fotos = 'sin medir: falta backend/datos/indice-fotos.json o backend/datos/pruebas';
  if (existsSync(join(BACKEND, 'datos', 'indice-fotos.json')) && existsSync(join(BACKEND, 'datos', 'pruebas'))) {
    fotos = ejecutar(process.execPath, ['scripts/evaluar.js'], BACKEND)?.split('\n').filter(l => l.trim() && !l.startsWith('IMAGEN_UMBRAL')).join('\n   ') ?? 'evaluar.js falló: correr "npm run evaluar" en backend';
  }

  const reporte = [
    `ENSAYO git · ${new Date().toISOString().slice(0, 16)}Z · versión ${ejecutar('git', ['rev-parse', '--short', 'HEAD']) ?? '?'}${ejecutar('git', ['status', '--porcelain', '--untracked-files=no']) ? ' con cambios locales' : ''}`,
    `Modelo: ${e.modelo} · ${ejecutar('ollama', ['ps'])?.match(/\d+%[^\n]*?[GC]PU/)?.[0] ?? 'GPU sin dato'}`,
    `Consulta correcta: ${bien}/${CASOS.length} · Con comentario: ${comentarios}/${conDatos} · Widgets diseñados por la IA: ${disenados}/${conDatos}`,
    `Interpretar: ${media(interpretar)} · Widgets: ${media(widgets)} · Redactar: ${media(redactar)}`,
    '', ...lineas, '',
    `Fotos indexadas: ${Object.keys(e.fotos).length} producto(s)`,
    `   ${fotos}`,
  ].join('\n');
  writeFileSync(SALIDA, `${reporte}\n`);
  console.log(`\n${reporte}\n\nGuardado en ${SALIDA}`);
} catch (e) {
  console.error(`\nEnsayo detenido: ${e.message}`);
  process.exitCode = 1;
} finally {
  await vite?.close();
  hijo?.kill();
}
