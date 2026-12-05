import type { Rol } from '../auth/types';
import { norm } from '../comun/texto';

export interface SubSeccion { id: string; titulo: string }
export type IconoSeccion = 'inicio' | 'plan' | 'flow' | 'check' | 'dinero' | 'grafica' | 'widgets';
export interface Seccion { id: string; titulo: string; alias: string[]; icono: IconoSeccion; subsecciones: SubSeccion[] }
/** Cualquier lugar al que se puede navegar: una sección ('cotizador') o una subsección ('cotizador:borradores'). */
export interface Destino { id: string; titulo: string; alias: string[] }

const sub = (id: string, titulo: string): SubSeccion => ({ id, titulo });

const S: Record<string, Seccion> = {
  ejecutivo: { id: 'ejecutivo', titulo: 'Dashboard ejecutivo', alias: ['direccion', 'resumen', 'inicio'], icono: 'inicio',
    subsecciones: [sub('resumen', 'Resumen'), sub('indicadores-rectores', 'Indicadores rectores'), sub('pipeline', 'Pipeline'), sub('cotizaciones', 'Cotizaciones'), sub('proyectos-activos', 'Proyectos activos'), sub('rentabilidad', 'Rentabilidad'), sub('servicios-posteriores', 'Servicios posteriores'), sub('mercado-mx-us', 'Mercado México / Estados Unidos'), sub('alertas', 'Alertas')] },
  crm: { id: 'crm', titulo: 'CRM inteligente B2B', alias: ['prospectos', 'oportunidades', 'pipeline'], icono: 'grafica',
    subsecciones: [sub('prospectos', 'Prospectos'), sub('oportunidades', 'Oportunidades'), sub('historial-interacciones', 'Historial de interacciones'), sub('clasificacion-solicitudes', 'Clasificación de solicitudes'), sub('seguimiento-cotizaciones', 'Seguimiento de cotizaciones'), sub('alertas-pendientes', 'Alertas de actividades pendientes'), sub('responsables', 'Responsables'), sub('indicadores-conversion', 'Indicadores de conversión'), sub('clientes-recurrentes', 'Clientes recurrentes'), sub('asistente-seguimiento', 'Asistente de seguimiento')] },
  prospeccion: { id: 'prospeccion', titulo: 'Prospección industrial', alias: ['segmentos', 'cuentas objetivo', 'bajio'], icono: 'plan',
    subsecciones: [sub('segmentos-industria', 'Segmentos por industria'), sub('cuentas-objetivo', 'Cuentas objetivo'), sub('mercados-regionales', 'Mercados regionales'), sub('clasificacion-oportunidades', 'Clasificación de oportunidades'), sub('fichas-comerciales', 'Fichas comerciales'), sub('seguimiento-prospeccion', 'Seguimiento de prospección'), sub('referentes-mercado', 'Referentes de mercado')] },
  cotizador: { id: 'cotizador', titulo: 'Cotizador técnico-comercial', alias: ['cotizar', 'requerimientos', 'alternativas'], icono: 'plan',
    subsecciones: [sub('formulario-requerimientos', 'Formulario de requerimientos'), sub('biblioteca-tecnica', 'Biblioteca de información técnica'), sub('catalogos-autorizados', 'Catálogos autorizados'), sub('borradores-cotizacion', 'Borradores de cotización'), sub('alternativas', 'Alternativas (nuevo vs seminuevo)'), sub('informacion-faltante', 'Información faltante'), sub('revisiones-autorizaciones', 'Revisiones y autorizaciones')] },
  proyectos: { id: 'proyectos', titulo: 'Proyectos e instalación', alias: ['fabricacion', 'instalacion', 'programacion'], icono: 'flow',
    subsecciones: [sub('proyectos', 'Proyectos'), sub('programacion', 'Programación'), sub('capacidad-ejecucion', 'Capacidad de ejecución'), sub('seguimiento-etapa', 'Seguimiento por etapa'), sub('catalogo-racks', 'Catálogo y disponibilidad de racks')] },
  mantenimiento: { id: 'mantenimiento', titulo: 'Mantenimiento y servicios posteriores', alias: ['inspecciones', 'reparaciones', 'reconfiguraciones'], icono: 'check',
    subsecciones: [sub('instalaciones-registradas', 'Instalaciones registradas'), sub('inspecciones', 'Inspecciones'), sub('reparaciones', 'Reparaciones'), sub('reconfiguraciones', 'Reconfiguraciones'), sub('antecedentes-servicio', 'Antecedentes de servicio'), sub('oportunidades-recurrencia', 'Oportunidades de recurrencia')] },
  rentabilidad: { id: 'rentabilidad', titulo: 'Rentabilidad por proyecto', alias: ['costos', 'margen', 'desviaciones'], icono: 'dinero',
    subsecciones: [sub('costos-proyecto', 'Costos por proyecto'), sub('presupuesto-real', 'Presupuesto vs real'), sub('desviaciones', 'Desviaciones'), sub('margen-linea-negocio', 'Margen por línea de negocio'), sub('alertas-variaciones', 'Alertas de variaciones relevantes')] },
  documentos: { id: 'documentos', titulo: 'Documentos y administración', alias: ['expedientes', 'repositorio', 'contratos'], icono: 'check',
    subsecciones: [sub('repositorio-autorizado', 'Repositorio autorizado'), sub('clasificacion-documental', 'Clasificación documental'), sub('expedientes', 'Expedientes'), sub('informacion-faltante', 'Información faltante'), sub('requisitos-pendientes', 'Requisitos y actividades pendientes')] },
  datos: { id: 'datos', titulo: 'Datos y gobierno', alias: ['microsoft 365', 'excel', 'whatsapp', 'seguridad'], icono: 'grafica',
    subsecciones: [sub('fuentes', 'Fuentes'), sub('calidad-datos', 'Calidad de datos'), sub('permisos-rol', 'Permisos por rol'), sub('seguridad-respaldos', 'Seguridad y respaldos')] },
  widgets: { id: 'widgets', titulo: 'Widgets', alias: ['galeria', 'graficas'], icono: 'widgets', subsecciones: [] },
};

/** Visibilidad de cada sección por rol, igual a la notación [Rol, Rol] del encargo. Una persona
 * puede tener varios roles; no son uno por persona. */
export const SECCIONES_POR_ROL: Record<Rol, Seccion[]> = {
  direccion: ['ejecutivo', 'crm', 'prospeccion', 'proyectos', 'rentabilidad', 'documentos', 'datos', 'widgets'].map(k => S[k]),
  comercial: ['crm', 'prospeccion', 'cotizador', 'mantenimiento', 'widgets'].map(k => S[k]),
  ingenieria: ['cotizador', 'proyectos', 'widgets'].map(k => S[k]),
  operaciones: ['proyectos', 'mantenimiento', 'widgets'].map(k => S[k]),
  finanzas: ['rentabilidad', 'documentos', 'widgets'].map(k => S[k]),
  tecnologia: ['datos', 'widgets'].map(k => S[k]),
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
