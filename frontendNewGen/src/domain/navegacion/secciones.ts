import type { Rol } from '../auth/types';
import { norm } from '../comun/texto';

export interface SubSeccion { id: string; titulo: string }
export type IconoSeccion = 'inicio' | 'plan' | 'flow' | 'check' | 'dinero' | 'grafica' | 'widgets';
export interface Seccion { id: string; titulo: string; alias: string[]; icono: IconoSeccion; subsecciones: SubSeccion[] }
/** Cualquier lugar al que se puede navegar: una sección ('crm') o una subsección ('crm:clientes'). */
export interface Destino { id: string; titulo: string; alias: string[] }

const sub = (id: string, titulo: string): SubSeccion => ({ id, titulo });

const S: Record<string, Seccion> = {
  ejecutiva: { id: 'ejecutiva', titulo: 'Ejecutiva', alias: ['direccion', 'resumen', 'inicio'], icono: 'inicio',
    subsecciones: [sub('resumen', 'Resumen'), sub('indicadores-rectores', 'Indicadores rectores'), sub('alertas', 'Alertas'), sub('resultados-canal', 'Resultados por canal')] },
  crm: { id: 'crm', titulo: 'CRM', alias: ['clientes', 'contactos', 'preferencias', 'oportunidades'], icono: 'plan',
    subsecciones: [sub('clientes-contactos', 'Clientes y contactos'), sub('preferencias', 'Preferencias del viajero'), sub('oportunidades', 'Oportunidades'), sub('seguimiento', 'Seguimiento y actividades'), sub('historial', 'Historial')] },
  captacion: { id: 'captacion', titulo: 'Captación', alias: ['prospectos', 'canales', 'campanas', 'segmentos'], icono: 'grafica',
    subsecciones: [sub('origen-prospectos', 'Origen de prospectos'), sub('canales', 'Canales'), sub('campanas', 'Campañas'), sub('segmentos', 'Segmentos'), sub('calidad-prospectos', 'Calidad de prospectos')] },
  experiencias: { id: 'experiencias', titulo: 'Experiencias', alias: ['itinerarios', 'destinos', 'cotizaciones', 'propuestas'], icono: 'check',
    subsecciones: [sub('requerimientos', 'Requerimientos del viajero'), sub('destinos', 'Destinos'), sub('itinerarios', 'Itinerarios preliminares'), sub('opciones', 'Opciones'), sub('propuestas-cotizaciones', 'Propuestas y cotizaciones')] },
  reservas: { id: 'reservas', titulo: 'Reservas y servicios', alias: ['reservas', 'servicios', 'proveedores', 'documentos'], icono: 'flow',
    subsecciones: [sub('reservas-confirmadas', 'Reservas confirmadas'), sub('servicios', 'Servicios'), sub('proveedores', 'Proveedores'), sub('fechas-condiciones', 'Fechas y condiciones'), sub('documentos', 'Documentos')] },
  finanzas: { id: 'finanzas', titulo: 'Finanzas', alias: ['ingresos', 'comisiones', 'costos', 'rentabilidad', 'cobros', 'flujo'], icono: 'dinero',
    subsecciones: [sub('ingresos-netos', 'Ingresos netos'), sub('comisiones-honorarios', 'Comisiones y honorarios'), sub('costos', 'Costos'), sub('rentabilidad', 'Rentabilidad por viaje/segmento'), sub('cobros-pagos', 'Cobros y pagos a proveedores'), sub('flujo-esperado', 'Flujo esperado')] },
  fidelizacion: { id: 'fidelizacion', titulo: 'Fidelización', alias: ['clientes anteriores', 'satisfaccion', 'recompra', 'referidos'], icono: 'grafica',
    subsecciones: [sub('clientes-anteriores', 'Clientes anteriores'), sub('satisfaccion', 'Satisfacción'), sub('recompra', 'Recompra'), sub('referidos', 'Referidos'), sub('historial-experiencias', 'Historial de experiencias')] },
  widgets: { id: 'widgets', titulo: 'Widgets', alias: ['galeria', 'graficas'], icono: 'widgets', subsecciones: [] },
};

/** Visibilidad de cada sección por rol, igual a la notación [Rol, Rol] del encargo. */
export const SECCIONES_POR_ROL: Record<Rol, Seccion[]> = {
  direccion: ['ejecutiva', 'crm', 'captacion', 'reservas', 'finanzas', 'fidelizacion', 'widgets'].map(k => S[k]),
  asesor: ['crm', 'captacion', 'experiencias', 'reservas', 'fidelizacion', 'widgets'].map(k => S[k]),
  administracion: ['finanzas', 'reservas', 'widgets'].map(k => S[k]),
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
