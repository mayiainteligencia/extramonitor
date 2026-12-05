import type { Rol } from '../auth/types';
import { norm } from '../comun/texto';

export interface SubSeccion { id: string; titulo: string }
export type IconoSeccion = 'inicio' | 'plan' | 'flow' | 'check' | 'dinero' | 'grafica' | 'widgets';
export interface Seccion { id: string; titulo: string; alias: string[]; icono: IconoSeccion; subsecciones: SubSeccion[] }
/** Cualquier lugar al que se puede navegar: una sección ('proyectos') o una subsección ('proyectos:etapas-responsables'). */
export interface Destino { id: string; titulo: string; alias: string[] }

const sub = (id: string, titulo: string): SubSeccion => ({ id, titulo });

const S: Record<string, Seccion> = {
  ejecutivo: { id: 'ejecutivo', titulo: 'Dashboard ejecutivo', alias: ['direccion', 'resumen', 'inicio'], icono: 'inicio',
    subsecciones: [sub('resumen', 'Resumen'), sub('indicador-rector', 'Indicador rector'), sub('oportunidades-cotizaciones', 'Oportunidades y cotizaciones'), sub('proyectos-curso', 'Proyectos en curso'), sub('costos-margenes', 'Costos y márgenes'), sub('compras', 'Compras'), sub('liquidez', 'Liquidez'), sub('alertas', 'Alertas')] },
  comercial: { id: 'comercial', titulo: 'Inteligencia comercial', alias: ['prospectos', 'wintook', 'oportunidades'], icono: 'grafica',
    subsecciones: [sub('captacion-multicanal', 'Captación multicanal'), sub('registro-oportunidades', 'Registro unificado de oportunidades'), sub('clientes-contactos', 'Clientes y contactos'), sub('seguimiento-alertas', 'Seguimiento y alertas'), sub('gestion-cotizaciones', 'Gestión de cotizaciones'), sub('historial-comunicaciones', 'Historial de comunicaciones'), sub('conversion', 'Conversión'), sub('causas-perdida', 'Causas de pérdida'), sub('prospeccion-industrial', 'Prospección industrial')] },
  cotizacion: { id: 'cotizacion', titulo: 'Cotización técnico-comercial', alias: ['cotizar', 'propuesta', 'aprobacion'], icono: 'plan',
    subsecciones: [sub('recepcion-solicitudes', 'Recepción estructurada de solicitudes'), sub('especificaciones', 'Especificaciones'), sub('clasificacion', 'Clasificación'), sub('antecedentes-materiales', 'Antecedentes y listas de materiales'), sub('borrador-tecnico', 'Borrador técnico'), sub('estimacion-costos', 'Estimación de costos por reglas'), sub('versiones', 'Versiones'), sub('aprobacion', 'Aprobación'), sub('propuesta-comercial', 'Propuesta comercial')] },
  costos: { id: 'costos', titulo: 'Costos y márgenes', alias: ['materiales', 'merma', 'margen'], icono: 'dinero',
    subsecciones: [sub('catalogo-materiales', 'Catálogo de materiales y costos vigentes'), sub('reglas-merma', 'Reglas de merma y desperdicio'), sub('historial-variaciones', 'Historial de variaciones'), sub('presupuestado-real', 'Presupuestado vs real'), sub('costos-operativos', 'Costos operativos e indirectos'), sub('margen-cotizado-real', 'Margen cotizado vs real'), sub('alertas-margen', 'Alertas de margen'), sub('analisis-tipo-proyecto', 'Análisis por tipo de báscula o proyecto')] },
  proyectos: { id: 'proyectos', titulo: 'Proyectos y producción', alias: ['ordenes', 'etapas', 'incidencias'], icono: 'flow',
    subsecciones: [sub('estado-proyecto', 'Estado del proyecto'), sub('ordenes-produccion', 'Órdenes de producción'), sub('etapas-responsables', 'Etapas y responsables'), sub('fechas-comprometidas', 'Fechas comprometidas'), sub('alertas-vencidas', 'Alertas de actividades vencidas'), sub('incidencias', 'Incidencias'), sub('documentos-tecnicos', 'Documentos técnicos')] },
  calidad: { id: 'calidad', titulo: 'Calidad, calibración y entrega', alias: ['calibracion', 'instalacion', 'mantenimiento'], icono: 'check',
    subsecciones: [sub('evidencias-calidad', 'Evidencias de calidad'), sub('calibracion-controles', 'Calibración y controles'), sub('entrega-instalacion', 'Entrega e instalación'), sub('puesta-marcha', 'Puesta en marcha'), sub('seguimiento-satisfaccion', 'Seguimiento posterior y satisfacción'), sub('servicio-mantenimiento', 'Servicio y mantenimiento')] },
  compras: { id: 'compras', titulo: 'Compras y proveedores', alias: ['proveedores', 'pedidos de compra', 'importaciones'], icono: 'check',
    subsecciones: [sub('historial-proveedores', 'Historial de proveedores'), sub('comparacion-precios', 'Comparación de precios y condiciones'), sub('seguimiento-pedidos', 'Seguimiento de pedidos de compra'), sub('alertas-retraso', 'Alertas de retraso'), sub('disponibilidad-criticos', 'Disponibilidad y materiales críticos'), sub('cambios-costos', 'Cambios relevantes de costos'), sub('importaciones-tipo-cambio', 'Importaciones y tipo de cambio')] },
  finanzas: { id: 'finanzas', titulo: 'Finanzas y flujo', alias: ['cobranza', 'flujo', 'capital de trabajo'], icono: 'dinero',
    subsecciones: [sub('cuentas-cobrar', 'Cuentas por cobrar'), sub('vencimientos', 'Vencimientos'), sub('programacion-pagos', 'Programación de pagos y compromisos de compra'), sub('recursos-comprometidos', 'Recursos comprometidos en proyectos'), sub('proyeccion-escenarios', 'Proyección por escenarios'), sub('capital-trabajo', 'Capital de trabajo'), sub('evaluacion-inversion', 'Evaluación de alternativas de inversión')] },
  conocimiento: { id: 'conocimiento', titulo: 'Conocimiento industrial', alias: ['procedimientos', 'instructivos', 'especificaciones autorizadas'], icono: 'check',
    subsecciones: [sub('procedimientos', 'Procedimientos'), sub('especificaciones-autorizadas', 'Especificaciones autorizadas'), sub('instructivos', 'Instructivos'), sub('busqueda-antecedentes', 'Búsqueda de antecedentes')] },
  datos: { id: 'datos', titulo: 'Datos e integración', alias: ['microsip', 'wintook', 'cad', 'nas'], icono: 'grafica',
    subsecciones: [sub('fuentes', 'Fuentes'), sub('identificador-unico', 'Identificador único de oportunidad y proyecto'), sub('catalogos', 'Catálogos'), sub('calidad-datos', 'Calidad de datos'), sub('respaldos-continuidad', 'Respaldos y continuidad'), sub('accesos-auditoria', 'Accesos y auditoría')] },
  widgets: { id: 'widgets', titulo: 'Widgets', alias: ['galeria', 'graficas'], icono: 'widgets', subsecciones: [] },
};

/** Visibilidad de cada sección por rol, igual a la notación [Rol, Rol] del encargo. Una persona
 * puede desempeñar varias funciones; los roles no son uno por persona. */
export const SECCIONES_POR_ROL: Record<Rol, Seccion[]> = {
  direccion: ['ejecutivo', 'comercial', 'cotizacion', 'costos', 'proyectos', 'calidad', 'compras', 'finanzas', 'conocimiento', 'datos', 'widgets'].map(k => S[k]),
  comercial: ['comercial', 'cotizacion', 'proyectos', 'conocimiento', 'widgets'].map(k => S[k]),
  ingenieria: ['cotizacion', 'proyectos', 'conocimiento', 'widgets'].map(k => S[k]),
  compras: ['costos', 'compras', 'conocimiento', 'widgets'].map(k => S[k]),
  finanzas: ['costos', 'finanzas', 'datos', 'conocimiento', 'widgets'].map(k => S[k]),
  calidad: ['proyectos', 'calidad', 'conocimiento', 'widgets'].map(k => S[k]),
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
