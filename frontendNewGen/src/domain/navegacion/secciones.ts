import type { Rol } from '../auth/types';
import { norm } from '../comun/texto';

export interface SubSeccion { id: string; titulo: string }
export type IconoSeccion = 'inicio' | 'plan' | 'flow' | 'check' | 'dinero' | 'grafica' | 'widgets';
export interface Seccion { id: string; titulo: string; alias: string[]; icono: IconoSeccion; subsecciones: SubSeccion[] }
/** Cualquier lugar al que se puede navegar: una sección ('horas') o una subsección ('horas:presupuestadas-registradas'). */
export interface Destino { id: string; titulo: string; alias: string[] }

const sub = (id: string, titulo: string): SubSeccion => ({ id, titulo });

const S: Record<string, Seccion> = {
  ejecutiva: { id: 'ejecutiva', titulo: 'Ejecutiva', alias: ['socia', 'resumen', 'inicio'], icono: 'inicio',
    subsecciones: [sub('resumen', 'Resumen'), sub('indicadores-rectores', 'Indicadores rectores'), sub('alertas', 'Alertas'), sub('aprobaciones-pendientes', 'Aprobaciones pendientes')] },
  clientes: { id: 'clientes', titulo: 'Clientes y encargos', alias: ['catalogo', 'encargos', 'expedientes'], icono: 'plan',
    subsecciones: [sub('catalogo-clientes', 'Catálogo de clientes'), sub('encargos-activos', 'Encargos activos'), sub('periodos-responsables', 'Periodos y responsables'), sub('fechas', 'Fechas comprometidas y reales'), sub('expediente', 'Expediente por cliente y encargo')] },
  rubros: { id: 'rubros', titulo: 'Rubros e índices', alias: ['estructura', 'procedimientos', 'plantillas'], icono: 'check',
    subsecciones: [sub('estructura', 'Estructura de auditoría'), sub('procedimientos', 'Procedimientos'), sub('plantillas', 'Plantillas estandarizadas')] },
  actividades: { id: 'actividades', titulo: 'Actividades y estados', alias: ['mis actividades', 'estados tecnicos', 'seguimiento'], icono: 'flow',
    subsecciones: [sub('mis-actividades', 'Mis actividades'), sub('por-rubro', 'Por rubro'), sub('por-responsable', 'Por responsable'), sub('estados-tecnicos', 'Estados técnicos'), sub('historial-seguimiento', 'Historial de seguimiento')] },
  horas: { id: 'horas', titulo: 'Horas y productividad', alias: ['presupuestadas', 'registradas', 'rentabilidad', 'cargas'], icono: 'dinero',
    subsecciones: [sub('presupuestadas-registradas', 'Presupuestadas vs registradas'), sub('por-cliente', 'Por cliente'), sub('por-rubro', 'Por rubro'), sub('por-colaborador', 'Por colaborador'), sub('por-equipo', 'Por equipo'), sub('desviaciones', 'Desviaciones'), sub('cargas-trabajo', 'Cargas de trabajo'), sub('rentabilidad-encargo', 'Rentabilidad por encargo')] },
  planificacion: { id: 'planificacion', titulo: 'Alertas y planificación', alias: ['vencimientos', 'atrasos', 'supervision', 'capacidad'], icono: 'grafica',
    subsecciones: [sub('vencimientos-atrasos', 'Vencimientos y atrasos'), sub('revision-pendiente', 'Revisión pendiente'), sub('supervision-pendiente', 'Supervisión pendiente'), sub('observaciones', 'Observaciones'), sub('capacidad', 'Capacidad por equipo y periodo'), sub('resumenes-supervisor', 'Resúmenes por supervisor')] },
  calidad: { id: 'calidad', titulo: 'Calidad y trazabilidad', alias: ['roles', 'permisos', 'versiones', 'conciliacion'], icono: 'check',
    subsecciones: [sub('roles-permisos', 'Roles y permisos'), sub('historial-revisiones', 'Historial de revisiones'), sub('observaciones-calidad', 'Observaciones'), sub('versiones-aprobaciones', 'Versiones y aprobaciones'), sub('reportes-cumplimiento', 'Reportes de cumplimiento'), sub('fuentes-conciliacion', 'Fuentes y conciliación')] },
  widgets: { id: 'widgets', titulo: 'Widgets', alias: ['galeria', 'graficas'], icono: 'widgets', subsecciones: [] },
};

/** Visibilidad de cada sección por rol, igual a la notación [Rol, Rol] del encargo. */
export const SECCIONES_POR_ROL: Record<Rol, Seccion[]> = {
  socia: ['ejecutiva', 'clientes', 'rubros', 'horas', 'planificacion', 'calidad', 'widgets'].map(k => S[k]),
  supervisor: ['ejecutiva', 'clientes', 'rubros', 'actividades', 'horas', 'planificacion', 'calidad', 'widgets'].map(k => S[k]),
  auditor: ['clientes', 'rubros', 'actividades', 'horas', 'widgets'].map(k => S[k]),
  sistemas: ['calidad', 'widgets'].map(k => S[k]),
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
