import type { Rol } from '../auth/types';
import { norm } from '../comun/texto';

export interface SubSeccion { id: string; titulo: string }
export type IconoSeccion = 'inicio' | 'plan' | 'flow' | 'check' | 'dinero' | 'grafica' | 'widgets';
export interface Seccion { id: string; titulo: string; alias: string[]; icono: IconoSeccion; subsecciones: SubSeccion[] }
/** Cualquier lugar al que se puede navegar: una sección ('comercial') o una subsección ('comercial:solicitudes'). */
export interface Destino { id: string; titulo: string; alias: string[] }

const sub = (id: string, titulo: string): SubSeccion => ({ id, titulo });

const S: Record<string, Seccion> = {
  ejecutivo: { id: 'ejecutivo', titulo: 'Dashboard ejecutivo', alias: ['direccion', 'resumen', 'inicio'], icono: 'inicio',
    subsecciones: [sub('resumen', 'Resumen'), sub('indicadores-rectores', 'Indicadores rectores'), sub('prospectos-propuestas', 'Prospectos y propuestas'), sub('seguimientos', 'Seguimientos'), sub('proyectos-entregables', 'Proyectos y entregables'), sub('tiempo-administrativo', 'Tiempo administrativo'), sub('ventas', 'Ventas'), sub('alertas', 'Alertas')] },
  comercial: { id: 'comercial', titulo: 'Gestión comercial', alias: ['prospectos', 'oportunidades', 'clientes'], icono: 'grafica',
    subsecciones: [sub('solicitudes', 'Solicitudes'), sub('ficha-cliente', 'Ficha de cliente / oportunidad'), sub('necesidades', 'Necesidades'), sub('oportunidades-estados', 'Oportunidades y estados'), sub('responsables-acciones', 'Responsables y próximas acciones'), sub('seguimientos-realizados-vencidos', 'Seguimientos realizados y vencidos'), sub('historial-comercial', 'Historial comercial')] },
  propuestas: { id: 'propuestas', titulo: 'Propuestas inteligentes', alias: ['cotizacion', 'alcance', 'honorarios'], icono: 'plan',
    subsecciones: [sub('plantillas', 'Plantillas'), sub('antecedentes', 'Antecedentes'), sub('alcances-entregables', 'Alcances y entregables'), sub('borradores', 'Borradores'), sub('versiones', 'Versiones'), sub('aprobaciones', 'Aprobaciones de Dirección')] },
  proyectos: { id: 'proyectos', titulo: 'Proyectos y entregables', alias: ['servicios', 'actividades', 'evidencias'], icono: 'flow',
    subsecciones: [sub('servicios-contratados', 'Servicios contratados'), sub('actividades-calendario', 'Actividades y calendario'), sub('entregables', 'Entregables'), sub('evidencias', 'Evidencias'), sub('documentos', 'Documentos'), sub('estado', 'Estado'), sub('cierre-resultados', 'Cierre y resultados')] },
  biblioteca: { id: 'biblioteca', titulo: 'Biblioteca de conocimiento', alias: ['metodologias', 'plantillas', 'materiales'], icono: 'check',
    subsecciones: [sub('metodologias', 'Metodologías'), sub('presentaciones', 'Presentaciones'), sub('materiales', 'Materiales'), sub('casos-autorizados', 'Casos autorizados'), sub('plantillas', 'Plantillas'), sub('documentacion', 'Documentación'), sub('busqueda-inteligente', 'Búsqueda y consulta inteligente')] },
  finanzas: { id: 'finanzas', titulo: 'Finanzas por servicio', alias: ['honorarios', 'cobranza', 'margen'], icono: 'dinero',
    subsecciones: [sub('honorarios-contratados', 'Honorarios contratados'), sub('ingresos-cobranza', 'Ingresos facturados y cobranza'), sub('gastos-costos', 'Gastos y costos por proyecto'), sub('margen-servicio', 'Margen de contribución por servicio'), sub('fechas-pago-saldos', 'Fechas de pago y saldos'), sub('flujo-proyectado', 'Flujo proyectado'), sub('pendientes-facturacion', 'Proyectos pendientes de facturación')] },
  datos: { id: 'datos', titulo: 'Datos y gobierno', alias: ['drive', 'gobierno documental', 'seguridad'], icono: 'grafica',
    subsecciones: [sub('fuentes', 'Fuentes'), sub('gobierno-documental', 'Gobierno documental'), sub('calidad-datos', 'Calidad de datos'), sub('seguridad-respaldos', 'Seguridad y respaldos')] },
  widgets: { id: 'widgets', titulo: 'Widgets', alias: ['galeria', 'graficas'], icono: 'widgets', subsecciones: [] },
};

/** Visibilidad de cada sección por rol, igual a la notación [Rol, Rol] del encargo. */
export const SECCIONES_POR_ROL: Record<Rol, Seccion[]> = {
  direccion: ['ejecutivo', 'comercial', 'propuestas', 'proyectos', 'biblioteca', 'finanzas', 'datos', 'widgets'].map(k => S[k]),
  comercial: ['comercial', 'propuestas', 'biblioteca', 'widgets'].map(k => S[k]),
  servicio: ['proyectos', 'biblioteca', 'widgets'].map(k => S[k]),
  contabilidad: ['finanzas', 'widgets'].map(k => S[k]),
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
