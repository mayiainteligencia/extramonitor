import type { Rol } from '../auth/types';
import { norm } from '../comun/texto';

export interface SubSeccion { id: string; titulo: string }
export type IconoSeccion = 'inicio' | 'plan' | 'flow' | 'check' | 'dinero' | 'grafica' | 'widgets';
export interface Seccion { id: string; titulo: string; alias: string[]; icono: IconoSeccion; subsecciones: SubSeccion[] }
/** Cualquier lugar al que se puede navegar: una sección ('cotizaciones') o una subsección ('cotizaciones:registro'). */
export interface Destino { id: string; titulo: string; alias: string[] }

const sub = (id: string, titulo: string): SubSeccion => ({ id, titulo });

const S: Record<string, Seccion> = {
  ejecutiva: { id: 'ejecutiva', titulo: 'Ejecutiva', alias: ['direccion', 'resumen', 'inicio'], icono: 'inicio',
    subsecciones: [sub('resumen', 'Resumen'), sub('kpis-semanales', 'KPIs comerciales semanales'), sub('alertas-desviaciones', 'Alertas de desviaciones'), sub('aprobaciones-pendientes', 'Aprobaciones pendientes')] },
  cotizaciones: { id: 'cotizaciones', titulo: 'Cotizaciones', alias: ['registro', 'oportunidades', 'agenda', 'conversion'], icono: 'plan',
    subsecciones: [sub('registro', 'Registro de cotizaciones'), sub('clasificacion', 'Clasificación de oportunidades'), sub('priorizacion', 'Priorización'), sub('agenda-comercial', 'Agenda comercial'), sub('historial-contacto', 'Historial de contacto'), sub('analisis-conversion', 'Análisis de conversión')] },
  clientes: { id: 'clientes', titulo: 'Clientes', alias: ['base de clientes', 'proyectos', 'inactividad'], icono: 'grafica',
    subsecciones: [sub('base-clientes', 'Base de clientes'), sub('historial-cotizaciones', 'Historial de cotizaciones'), sub('proyectos-contratados', 'Proyectos contratados'), sub('frecuencia-compra', 'Frecuencia de compra'), sub('oportunidades-pendientes', 'Oportunidades pendientes'), sub('alertas-inactividad', 'Alertas de inactividad')] },
  cotizador: { id: 'cotizador', titulo: 'Cotizador industrial', alias: ['solicitudes', 'requerimientos', 'planos', 'borradores'], icono: 'check',
    subsecciones: [sub('solicitudes', 'Solicitudes'), sub('requerimientos-tecnicos', 'Requerimientos técnicos'), sub('documentos-planos', 'Documentos y planos'), sub('antecedentes', 'Antecedentes comparables'), sub('costos-preliminares', 'Costos preliminares'), sub('revision-tecnica', 'Revisión técnica'), sub('borradores-versiones', 'Borradores y versiones')] },
  pedidos: { id: 'pedidos', titulo: 'Pedidos y producción', alias: ['confirmados', 'fechas', 'incidencias', 'entregas'], icono: 'flow',
    subsecciones: [sub('confirmados', 'Pedidos confirmados'), sub('fechas-comprometidas', 'Fechas comprometidas'), sub('estado-produccion', 'Estado de producción'), sub('incidencias', 'Incidencias'), sub('entregas', 'Entregas')] },
  finanzas: { id: 'finanzas', titulo: 'Finanzas', alias: ['facturacion', 'cobranza', 'cuentas por pagar', 'flujo'], icono: 'dinero',
    subsecciones: [sub('facturacion', 'Facturación'), sub('cxc-vencimientos', 'Cuentas por cobrar y vencimientos'), sub('cobranza-realizada', 'Cobranza realizada'), sub('cxp', 'Obligaciones y cuentas por pagar'), sub('flujo-proyectado', 'Flujo proyectado'), sub('margen-proyecto', 'Margen por proyecto')] },
  datos: { id: 'datos', titulo: 'Datos e integración', alias: ['fuentes', 'erp', 'contpaq', 'duplicados', 'auditoria'], icono: 'grafica',
    subsecciones: [sub('fuentes', 'Fuentes'), sub('consolidacion-clientes', 'Consolidación de clientes'), sub('duplicadas', 'Cotizaciones duplicadas'), sub('validacion', 'Validación de registros'), sub('auditoria-cambios', 'Auditoría de cambios')] },
  widgets: { id: 'widgets', titulo: 'Widgets', alias: ['galeria', 'graficas'], icono: 'widgets', subsecciones: [] },
};

/** Visibilidad de cada sección por rol, igual a la notación [Rol, Rol] del encargo. */
export const SECCIONES_POR_ROL: Record<Rol, Seccion[]> = {
  direccion: ['ejecutiva', 'cotizaciones', 'clientes', 'cotizador', 'pedidos', 'finanzas', 'datos', 'widgets'].map(k => S[k]),
  comercial: ['cotizaciones', 'clientes', 'cotizador', 'pedidos', 'widgets'].map(k => S[k]),
  administracion: ['cotizaciones', 'finanzas', 'datos', 'widgets'].map(k => S[k]),
  produccion: ['pedidos', 'cotizador', 'widgets'].map(k => S[k]),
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
