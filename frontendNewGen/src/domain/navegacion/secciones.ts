import type { Rol } from '../auth/types';
import { norm } from '../comun/texto';

export interface SubSeccion { id: string; titulo: string; alias?: string[] }
export type IconoSeccion = 'inicio' | 'plan' | 'flow' | 'check' | 'dinero' | 'grafica' | 'widgets';
export interface Seccion { id: string; titulo: string; alias: string[]; icono: IconoSeccion; subsecciones: SubSeccion[] }
/** Cualquier lugar al que se puede navegar: una sección ('ordenes') o una subsección ('ordenes:diagnostico-tecnico'). */
export interface Destino { id: string; titulo: string; alias: string[] }

const sub = (id: string, titulo: string, alias?: string[]): SubSeccion => ({ id, titulo, alias });

const S: Record<string, Seccion> = {
  ejecutivo: { id: 'ejecutivo', titulo: 'Dashboard ejecutivo', alias: ['direccion', 'resumen', 'inicio'], icono: 'inicio',
    subsecciones: [sub('resumen', 'Resumen'), sub('indicadores-rectores', 'Indicadores rectores'), sub('alertas', 'Alertas'), sub('pendientes-autorizacion', 'Pendientes de autorización')] },
  crm: { id: 'crm', titulo: 'CRM inteligente', alias: ['leads', 'prospectos', 'seguimiento'], icono: 'grafica',
    subsecciones: [sub('leads-solicitudes', 'Leads y solicitudes'), sub('clasificacion-canal', 'Clasificación y canal de origen'), sub('historial-contacto', 'Historial de contacto'), sub('proximas-actividades', 'Próximas actividades'), sub('alertas-seguimiento', 'Alertas de seguimiento'), sub('conversion', 'Conversión'), sub('clientes-recurrentes', 'Clientes recurrentes y recompra')] },
  cotizador: { id: 'cotizador', titulo: 'Cotizador visual', alias: ['catalogo', 'refacciones', 'llantas'], icono: 'plan',
    subsecciones: [sub('registro-solicitud', 'Registro de solicitud'), sub('seguimiento-pedidos', 'Seguimiento de pedidos', ['pedidos', 'anticipos', 'saldos', 'surtimiento']), sub('catalogo-visual', 'Catálogo visual'), sub('identificacion-asistida', 'Identificación asistida'), sub('verificacion-compatibilidad', 'Verificación técnica de compatibilidad'), sub('disponibilidad-alternativas', 'Disponibilidad y alternativas'), sub('costeo-precio', 'Costeo y precio'), sub('generador-cotizacion', 'Generador de cotización'), sub('control-versiones', 'Control de versiones y autorizaciones')] },
  ordenes: { id: 'ordenes', titulo: 'Órdenes y servicio técnico', alias: ['diagnostico', 'trabajos adicionales', 'evidencias'], icono: 'flow',
    subsecciones: [sub('ordenes-abiertas-concluidas', 'Órdenes abiertas y concluidas'), sub('registro-equipo-cliente', 'Registro de equipo y cliente'), sub('diagnostico-tecnico', 'Diagnóstico técnico'), sub('actividades-responsables', 'Actividades y responsables'), sub('refacciones-requeridas', 'Refacciones requeridas'), sub('evidencias-fotograficas', 'Evidencias fotográficas'), sub('trabajos-adicionales', 'Trabajos adicionales y cotizaciones complementarias'), sub('cierre-autorizacion', 'Cierre y autorización')] },
  inventarios: { id: 'inventarios', titulo: 'Inventarios y compras', alias: ['existencias', 'faltantes', 'reposicion'], icono: 'check',
    subsecciones: [sub('catalogo-productos', 'Catálogo de productos'), sub('existencias', 'Existencias'), sub('vale-almacen', 'Vale de entrada / salida', ['vale', 'formato de salida', 'almacen']), sub('trazabilidad-pieza', 'Historial por pieza', ['trazabilidad', 'kardex', 'log pieza']), sub('comprometidos', 'Productos comprometidos'), sub('faltantes', 'Faltantes'), sub('movimientos', 'Movimientos'), sub('reposicion', 'Reposición'), sub('alertas', 'Alertas'), sub('rotacion-valor', 'Rotación y valor de inventario')] },
  renta: { id: 'renta', titulo: 'Renta y mantenimiento', alias: ['montacargas', 'contratos', 'mantenimiento preventivo'], icono: 'flow',
    subsecciones: [sub('catalogo-montacargas', 'Catálogo de montacargas y estado del equipo'), sub('tarifarios', 'Tarifarios de renta y prensado', ['tarifario', 'prensado', 'precios renta']), sub('disponibilidad-reservaciones', 'Disponibilidad y reservaciones'), sub('contratos-periodos', 'Contratos y periodos de renta'), sub('entregas-devoluciones', 'Entregas y devoluciones'), sub('mantenimiento-preventivo', 'Mantenimiento preventivo'), sub('historial-servicio', 'Historial de servicio'), sub('alertas-calendario', 'Alertas por calendario'), sub('rentabilidad-equipo', 'Rentabilidad por equipo')] },
  facturacion: { id: 'facturacion', titulo: 'Facturación y rentabilidad', alias: ['cobranza', 'margenes', 'cfdi'], icono: 'dinero',
    subsecciones: [sub('pendientes-facturacion', 'Pendientes de facturación'), sub('validacion-documental', 'Validación documental'), sub('importes-costos-orden', 'Importes y costos por orden'), sub('cobranza', 'Cobranza'), sub('margenes-servicio-linea', 'Márgenes por servicio / línea de negocio'), sub('comparativos', 'Comparativos')] },
  datos: { id: 'datos', titulo: 'Datos e integración', alias: ['crm', 'contabilidad', 'whatsapp', 'seguridad'], icono: 'grafica',
    subsecciones: [sub('fuentes', 'Fuentes'), sub('catalogos-datos-maestros', 'Catálogos y datos maestros'), sub('calidad-datos', 'Calidad de datos'), sub('seguridad-accesos', 'Seguridad y accesos')] },
  widgets: { id: 'widgets', titulo: 'Widgets', alias: ['galeria', 'graficas'], icono: 'widgets', subsecciones: [] },
};

/** Visibilidad de cada sección por rol, igual a la notación [Rol, Rol] del encargo. */
export const SECCIONES_POR_ROL: Record<Rol, Seccion[]> = {
  direccion: ['ejecutivo', 'crm', 'cotizador', 'ordenes', 'inventarios', 'renta', 'facturacion', 'datos', 'widgets'].map(k => S[k]),
  comercial: ['crm', 'cotizador', 'ordenes', 'renta', 'widgets'].map(k => S[k]),
  servicio: ['ordenes', 'renta', 'widgets'].map(k => S[k]),
  inventarios: ['cotizador', 'inventarios', 'widgets'].map(k => S[k]),
  administracion: ['facturacion', 'datos', 'widgets'].map(k => S[k]),
};

/** Secciones + subsecciones aplanadas, para el buscador y el asistente. */
export const destinosDe = (secciones: Seccion[]): Destino[] =>
  secciones.flatMap(s => [
    { id: s.id, titulo: s.titulo, alias: s.alias },
    ...s.subsecciones.map(x => ({ id: `${s.id}:${x.id}`, titulo: `${x.titulo} · ${s.titulo}`, alias: [x.titulo, ...(x.alias ?? [])] })),
  ]);

/** Coincidencia por título o alias, sin acentos ni mayúsculas. */
export function buscarDestino(destinos: Destino[], q: string): Destino[] {
  const t = norm(q).trim();
  if (!t) return [];
  return destinos.filter(s => [s.titulo, ...s.alias].some(a => norm(a).includes(t)));
}
