import type { Rol } from '../auth/types';
import { norm } from '../comun/texto';

export interface SubSeccion { id: string; titulo: string }
export type IconoSeccion = 'inicio' | 'plan' | 'flow' | 'check' | 'dinero' | 'grafica' | 'widgets';
export interface Seccion { id: string; titulo: string; alias: string[]; icono: IconoSeccion; subsecciones: SubSeccion[] }
/** Cualquier lugar al que se puede navegar: una sección ('diseno') o una subsección ('diseno:conceptos'). */
export interface Destino { id: string; titulo: string; alias: string[] }

const sub = (id: string, titulo: string): SubSeccion => ({ id, titulo });

const S: Record<string, Seccion> = {
  ejecutiva: { id: 'ejecutiva', titulo: 'Ejecutiva', alias: ['direccion', 'resumen', 'inicio'], icono: 'inicio',
    subsecciones: [sub('resumen', 'Resumen'), sub('indicadores-rectores', 'Indicadores rectores'), sub('alertas', 'Alertas'), sub('decisiones', 'Decisiones por autorizar')] },
  comercial: { id: 'comercial', titulo: 'Inteligencia comercial', alias: ['ventas', 'clientes', 'distribuidores', 'segmentacion'], icono: 'plan',
    subsecciones: [sub('historial-ventas', 'Historial de ventas'), sub('segmentacion', 'Segmentación'), sub('desempeno-modelo', 'Desempeño por modelo'), sub('desempeno-canal', 'Desempeño por canal'), sub('clientes-distribuidores', 'Clientes y distribuidores'), sub('resultados-periodo', 'Resultados por periodo')] },
  diseno: { id: 'diseno', titulo: 'Laboratorio de diseño', alias: ['conceptos', 'tendencias', 'versiones', 'aprobaciones'], icono: 'check',
    subsecciones: [sub('conceptos', 'Conceptos'), sub('variaciones', 'Variaciones'), sub('tendencias', 'Referencias y tendencias'), sub('comparaciones', 'Comparaciones'), sub('versiones-aprobaciones', 'Versiones y aprobaciones'), sub('biblioteca', 'Biblioteca autorizada')] },
  modelos: { id: 'modelos', titulo: 'Modelos y colecciones', alias: ['catalogo', 'tallas', 'colores', 'materiales'], icono: 'grafica',
    subsecciones: [sub('catalogos', 'Catálogos'), sub('ficha-modelo', 'Ficha digital del modelo'), sub('tallas-colores', 'Tallas y colores'), sub('materiales', 'Materiales'), sub('estado-desarrollo', 'Estado de desarrollo'), sub('relacion-ventas', 'Relación con ventas')] },
  inventarios: { id: 'inventarios', titulo: 'Inventarios y compras', alias: ['materia prima', 'producto terminado', 'reposicion', 'compras'], icono: 'flow',
    subsecciones: [sub('materias-primas', 'Materias primas'), sub('producto-terminado', 'Producto terminado'), sub('movimientos', 'Movimientos'), sub('disponibilidad-rotacion', 'Disponibilidad y rotación'), sub('alertas-reposicion', 'Alertas de reposición'), sub('compras-criticas', 'Compras y materiales críticos')] },
  produccion: { id: 'produccion', titulo: 'Producción y calidad', alias: ['ordenes', 'etapas', 'incidencias', 'retrabajo'], icono: 'check',
    subsecciones: [sub('ordenes-produccion', 'Órdenes de producción'), sub('etapas-responsables', 'Etapas y responsables'), sub('tiempos-cumplimiento', 'Tiempos y cumplimiento'), sub('incidencias-retrabajo', 'Incidencias y retrabajo'), sub('evidencias', 'Evidencias')] },
  finanzas: { id: 'finanzas', titulo: 'Finanzas y rentabilidad', alias: ['costos', 'margenes', 'precios', 'capital de trabajo'], icono: 'dinero',
    subsecciones: [sub('costos-modelo', 'Costos por modelo'), sub('margenes', 'Márgenes'), sub('precios', 'Precios'), sub('desviaciones', 'Desviaciones'), sub('resultados-modelo-canal', 'Resultados por modelo y canal'), sub('capital-trabajo', 'Capital de trabajo')] },
  widgets: { id: 'widgets', titulo: 'Widgets', alias: ['galeria', 'graficas'], icono: 'widgets', subsecciones: [] },
};

/** Visibilidad de cada sección por rol, igual a la notación [Rol, Rol] del encargo. */
export const SECCIONES_POR_ROL: Record<Rol, Seccion[]> = {
  direccion: ['ejecutiva', 'comercial', 'diseno', 'modelos', 'inventarios', 'produccion', 'finanzas', 'widgets'].map(k => S[k]),
  comercial: ['comercial', 'modelos', 'widgets'].map(k => S[k]),
  diseno: ['diseno', 'modelos', 'widgets'].map(k => S[k]),
  operaciones: ['produccion', 'inventarios', 'modelos', 'widgets'].map(k => S[k]),
  finanzas: ['finanzas', 'inventarios', 'widgets'].map(k => S[k]),
};

/** Secciones + subsecciones aplanadas, para el buscador y el asistente. */
export const destinosDe = (secciones: Seccion[]): Destino[] =>
  secciones.flatMap(s => [
    { id: s.id, titulo: s.titulo, alias: s.alias },
    ...s.subsecciones.map(x => ({ id: `${s.id}:${x.id}`, titulo: `${x.titulo} · ${s.titulo}`, alias: [] as string[] })),
  ]);

/** Coincidencia por título o alias, sin acentos ni mayúsculas. */
export function buscarDestino(destinos: Destino[], q: string): Destino[] {
  const t = norm(q).trim();
  if (!t) return [];
  return destinos.filter(s => [s.titulo, ...s.alias].some(a => norm(a).includes(t)));
}
