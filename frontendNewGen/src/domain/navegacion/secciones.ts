import type { Rol } from '../auth/types';
import { norm } from '../comun/texto';

export interface SubSeccion { id: string; titulo: string }
export type IconoSeccion = 'inicio' | 'plan' | 'flow' | 'check' | 'dinero' | 'grafica' | 'widgets';
export interface Seccion { id: string; titulo: string; alias: string[]; icono: IconoSeccion; subsecciones: SubSeccion[] }
/** Cualquier lugar al que se puede navegar: una sección ('eventos') o una subsección ('eventos:calendario'). */
export interface Destino { id: string; titulo: string; alias: string[] }

const sub = (id: string, titulo: string): SubSeccion => ({ id, titulo });

const S: Record<string, Seccion> = {
  ejecutivo: { id: 'ejecutivo', titulo: 'Dashboard ejecutivo', alias: ['direccion', 'resumen', 'inicio'], icono: 'inicio',
    subsecciones: [sub('resumen', 'Resumen'), sub('indicadores-rectores', 'Indicadores rectores'), sub('disponibilidad', 'Disponibilidad'), sub('equipos-reservados-fuera', 'Equipos reservados y fuera de almacén'), sub('devoluciones', 'Devoluciones'), sub('incidencias', 'Incidencias'), sub('eventos', 'Eventos'), sub('utilizacion', 'Utilización'), sub('rentabilidad', 'Rentabilidad'), sub('alertas', 'Alertas')] },
  inventarios: { id: 'inventarios', titulo: 'Inventarios inteligentes', alias: ['activos', 'catalogo', 'movimientos'], icono: 'check',
    subsecciones: [sub('catalogo', 'Catálogo'), sub('activos-individuales', 'Activos individuales'), sub('ubicaciones', 'Ubicaciones'), sub('movimientos', 'Movimientos'), sub('estados-activo', 'Estados del activo'), sub('conciliacion', 'Conciliación'), sub('alertas-inconsistencias', 'Alertas de inconsistencias')] },
  eventos: { id: 'eventos', titulo: 'Gestión de eventos', alias: ['calendario', 'reservas', 'instalacion'], icono: 'flow',
    subsecciones: [sub('calendario-eventos', 'Calendario de eventos'), sub('clientes-proyectos', 'Clientes y proyectos'), sub('reservas', 'Reservas'), sub('equipos-asignados', 'Equipos asignados'), sub('responsables', 'Responsables'), sub('preparacion-validacion', 'Preparación y validación'), sub('transporte', 'Transporte'), sub('instalacion-operacion', 'Instalación y operación'), sub('desmontaje', 'Desmontaje'), sub('cierre-operativo', 'Cierre operativo')] },
  devoluciones: { id: 'devoluciones', titulo: 'Control de devoluciones', alias: ['retornos', 'inspeccion', 'faltantes'], icono: 'check',
    subsecciones: [sub('equipos-esperados', 'Equipos esperados'), sub('equipos-recibidos', 'Equipos recibidos'), sub('diferencias-faltantes', 'Diferencias y faltantes'), sub('inspeccion', 'Inspección'), sub('incidencias', 'Incidencias'), sub('aprobaciones', 'Aprobaciones')] },
  mantenimiento: { id: 'mantenimiento', titulo: 'Mantenimiento', alias: ['reparaciones', 'fallas', 'inspecciones'], icono: 'plan',
    subsecciones: [sub('historial-tecnico', 'Historial técnico'), sub('inspecciones', 'Inspecciones'), sub('mantenimiento-preventivo', 'Mantenimiento preventivo'), sub('reporte-fallas', 'Reporte de fallas'), sub('reparaciones', 'Reparaciones'), sub('periodos-fuera-servicio', 'Periodos fuera de servicio'), sub('costos-mantenimiento', 'Costos de mantenimiento')] },
  comercial: { id: 'comercial', titulo: 'Comercial y cotizaciones', alias: ['oportunidades', 'propuestas', 'paquetes'], icono: 'grafica',
    subsecciones: [sub('oportunidades', 'Oportunidades'), sub('disponibilidad-fecha', 'Disponibilidad por fecha'), sub('paquetes', 'Paquetes'), sub('propuestas', 'Propuestas'), sub('reservas', 'Reservas'), sub('seguimiento', 'Seguimiento'), sub('cliente-tipo-evento', 'Cliente y tipo de evento')] },
  finanzas: { id: 'finanzas', titulo: 'Rentabilidad y finanzas', alias: ['ingresos', 'margen', 'inversion'], icono: 'dinero',
    subsecciones: [sub('ingresos-renta-venta', 'Ingresos por renta y por venta'), sub('costos-evento', 'Costos por evento'), sub('margen-evento', 'Margen de contribución por evento'), sub('rentabilidad-activo', 'Rentabilidad por activo y categoría'), sub('utilizacion-activos', 'Utilización de activos'), sub('inversion-capital', 'Inversión en equipos y capital comprometido'), sub('alternativas-inversion', 'Alternativas de inversión')] },
  datos: { id: 'datos', titulo: 'Datos e integración', alias: ['odoo', 'excel', 'seguridad'], icono: 'grafica',
    subsecciones: [sub('fuentes', 'Fuentes'), sub('datos-maestros', 'Datos maestros'), sub('calidad-datos', 'Calidad de datos'), sub('seguridad-respaldos', 'Seguridad y respaldos')] },
  widgets: { id: 'widgets', titulo: 'Widgets', alias: ['galeria', 'graficas'], icono: 'widgets', subsecciones: [] },
};

/** Visibilidad de cada sección por rol, igual a la notación [Rol, Rol] del encargo. Una persona
 * puede tener varios roles; no son uno por persona. */
export const SECCIONES_POR_ROL: Record<Rol, Seccion[]> = {
  direccion: ['ejecutivo', 'inventarios', 'eventos', 'devoluciones', 'mantenimiento', 'comercial', 'finanzas', 'datos', 'widgets'].map(k => S[k]),
  comercial: ['eventos', 'comercial', 'widgets'].map(k => S[k]),
  almacen: ['inventarios', 'eventos', 'devoluciones', 'mantenimiento', 'datos', 'widgets'].map(k => S[k]),
  operaciones: ['inventarios', 'eventos', 'widgets'].map(k => S[k]),
  tecnicos: ['inventarios', 'devoluciones', 'mantenimiento', 'widgets'].map(k => S[k]),
  administracion: ['finanzas', 'datos', 'widgets'].map(k => S[k]),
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
