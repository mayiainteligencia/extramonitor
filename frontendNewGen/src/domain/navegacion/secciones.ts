import type { Rol } from '../auth/types';
import { norm } from '../comun/texto';

export interface SubSeccion { id: string; titulo: string }
export type IconoSeccion = 'inicio' | 'plan' | 'flow' | 'check' | 'dinero' | 'grafica' | 'widgets';
export interface Seccion { id: string; titulo: string; alias: string[]; icono: IconoSeccion; subsecciones: SubSeccion[] }
/** Cualquier lugar al que se puede navegar: una sección ('crm') o una subsección ('crm:pipeline'). */
export interface Destino { id: string; titulo: string; alias: string[] }

const sub = (id: string, titulo: string): SubSeccion => ({ id, titulo });

const S: Record<string, Seccion> = {
  ejecutiva: { id: 'ejecutiva', titulo: 'Ejecutiva', alias: ['direccion', 'resumen', 'inicio'], icono: 'inicio',
    subsecciones: [sub('resumen', 'Resumen'), sub('indicadores-rectores', 'Indicadores rectores'), sub('alertas-gestion', 'Alertas de gestión'), sub('aprobaciones-pendientes', 'Aprobaciones pendientes')] },
  crm: { id: 'crm', titulo: 'CRM', alias: ['prospectos', 'pipeline', 'ventas', 'cotizaciones'], icono: 'plan',
    subsecciones: [sub('prospectos', 'Prospectos'), sub('empresas-contactos', 'Empresas y contactos'), sub('pipeline', 'Pipeline de oportunidades'), sub('cotizaciones', 'Cotizaciones y propuestas'), sub('actividades', 'Actividades y seguimiento')] },
  contratos: { id: 'contratos', titulo: 'Contratos y programas', alias: ['contratos', 'planes', 'participantes', 'ficha de cliente'], icono: 'check',
    subsecciones: [sub('contratos', 'Contratos'), sub('planes-vigencias', 'Planes y vigencias'), sub('programas-activos', 'Programas activos'), sub('participantes', 'Participantes'), sub('ficha-cliente', 'Ficha integral de cliente')] },
  academica: { id: 'academica', titulo: 'Académica', alias: ['alumnos', 'grupos', 'instructores', 'sesiones', 'asistencia'], icono: 'grafica',
    subsecciones: [sub('alumnos', 'Alumnos'), sub('grupos', 'Grupos'), sub('instructores', 'Instructores'), sub('sesiones', 'Sesiones'), sub('asistencia-evaluaciones', 'Asistencia y evaluaciones'), sub('avance', 'Avance')] },
  finanzas: { id: 'finanzas', titulo: 'Finanzas', alias: ['facturacion', 'pagos', 'cartera', 'flujo', 'rentabilidad'], icono: 'dinero',
    subsecciones: [sub('facturacion', 'Facturación'), sub('pagos', 'Pagos'), sub('cartera-vencida', 'Cartera vencida'), sub('flujo-previsto', 'Flujo previsto'), sub('rentabilidad', 'Rentabilidad por programa')] },
  renovaciones: { id: 'renovaciones', titulo: 'Renovaciones', alias: ['vencimientos', 'calendario', 'historial'], icono: 'flow',
    subsecciones: [sub('calendario-vencimientos', 'Calendario de vencimientos'), sub('proximos-programas', 'Próximos programas'), sub('seguimientos', 'Seguimientos'), sub('historial-relacion', 'Historial de relación')] },
  b2b: { id: 'b2b', titulo: 'Inteligencia B2B', alias: ['sectores', 'cuentas objetivo', 'conversion'], icono: 'grafica',
    subsecciones: [sub('sectores', 'Sectores'), sub('cuentas-objetivo', 'Cuentas objetivo'), sub('propuestas', 'Propuestas'), sub('conversion-b2b', 'Conversión B2B'), sub('resultados-programa', 'Resultados por programa')] },
  widgets: { id: 'widgets', titulo: 'Widgets', alias: ['galeria', 'graficas'], icono: 'widgets', subsecciones: [] },
};

/** Visibilidad de cada sección por rol, igual a la notación [Rol, Rol] del encargo. */
export const SECCIONES_POR_ROL: Record<Rol, Seccion[]> = {
  direccion: ['ejecutiva', 'crm', 'contratos', 'academica', 'finanzas', 'renovaciones', 'b2b', 'widgets'].map(k => S[k]),
  comercial: ['crm', 'contratos', 'renovaciones', 'b2b', 'widgets'].map(k => S[k]),
  academica: ['academica', 'widgets'].map(k => S[k]),
  finanzas: ['finanzas', 'contratos', 'renovaciones', 'widgets'].map(k => S[k]),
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
