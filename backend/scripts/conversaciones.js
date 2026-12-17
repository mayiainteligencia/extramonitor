// Resumen del registro de conversaciones. Uso: npm run conversaciones [-- --desde 2026-12-17]
// Lo más útil es la lista de preguntas sin consulta: dice qué consultas conviene agregar.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = join(import.meta.dirname, '..', 'datos', 'conversaciones');
const i = process.argv.indexOf('--desde');
const desde = i > 0 ? process.argv[i + 1] : '';

const archivos = existsSync(DIR) ? readdirSync(DIR).filter(a => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(a) && a.slice(0, 10) >= desde).sort() : [];
const filas = archivos.flatMap(a => readFileSync(join(DIR, a), 'utf8').split('\n').filter(Boolean).flatMap(l => {
  try { return [JSON.parse(l)]; } catch { return []; }
}));
if (!filas.length) {
  console.log(`Sin conversaciones registradas${desde ? ` desde ${desde}` : ''} en ${DIR}`);
  process.exit(0);
}

const cuenta = (lista, clave) => Object.entries(lista.reduce((acc, x) => ({ ...acc, [clave(x)]: (acc[clave(x)] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
const media = l => (l.length ? `${(l.reduce((s, x) => s + x, 0) / l.length).toFixed(1)} s` : '—');
// Sin caracteres de control: una pregunta no debe poder mover el cursor ni cambiar colores en la terminal.
const limpio = t => String(t).replace(/[\x00-\x1f\x7f-\x9f]+/g, ' ').replace(/\s+/g, ' ');
const linea = f => `  - [${f.rol}] ${limpio(f.pregunta)}`;

const conDatos = filas.filter(f => f.consulta && !f.sinCoincidencia);
const sinConsulta = filas.filter(f => !f.consulta);
const sinCoincidencia = filas.filter(f => f.consulta && f.sinCoincidencia);
const conIA = conDatos.filter(f => f.modo === 'ia');
const conWidgets = filas.filter(f => f.modo === 'ia' && f.widgets?.propuestas);
const descartados = filas.filter(f => f.descartados.length);

console.log([
  `CONVERSACIONES git · ${archivos[0].slice(0, 10)} a ${archivos.at(-1).slice(0, 10)} · ${filas.length} preguntas`,
  `Modo IA: ${filas.filter(f => f.modo === 'ia').length} · Modo básico: ${filas.filter(f => f.modo === 'basico').length}`,
  `Con datos: ${conDatos.length} · Sin coincidencias: ${sinCoincidencia.length} · Sin consulta: ${sinConsulta.length}`,
  `Comentario de la IA: ${conIA.filter(f => f.comentario).length} de ${conIA.length} · Con algún texto descartado por el control: ${descartados.length}`,
  `Widgets diseñados por la IA: ${conWidgets.filter(f => f.widgets.origen === 'ia').length} de ${conWidgets.length}`,
  `Tiempo medio: consulta ${media(filas.map(f => f.segundos.consulta))} · widgets ${media(filas.flatMap(f => (f.segundos.widgets == null ? [] : [f.segundos.widgets])))} · comentario ${media(filas.flatMap(f => (f.segundos.comentario === null ? [] : [f.segundos.comentario])))}`,
  '', 'Por consulta:', ...cuenta(filas, f => f.consulta ?? '(ninguna)').map(([c, n]) => `  ${c}: ${n}`),
  '', 'Widgets propuestos por la IA:', ...(conWidgets.length ? conWidgets.map(f => `${linea(f)} → ${f.widgets.propuestas.map(limpio).join('; ') || 'ninguno'}${f.widgets.origen === 'defecto' ? ' (se usó el de la consulta)' : ''}`) : ['  ninguno']),
  '', 'Sin consulta (no supo contestar):', ...(sinConsulta.length ? sinConsulta.map(linea) : ['  ninguna']),
  '', 'Sin coincidencias:', ...(sinCoincidencia.length ? sinCoincidencia.map(f => `${linea(f)} → ${f.consulta}`) : ['  ninguna']),
  '', 'Textos descartados por el control:', ...(descartados.length ? descartados.flatMap(f => [linea(f), ...f.descartados.map(t => `      ${limpio(t)}`)]) : ['  ninguno']),
].join('\n'));
