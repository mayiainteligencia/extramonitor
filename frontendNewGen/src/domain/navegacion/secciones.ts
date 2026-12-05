import type { Rol } from '../auth/types';
import { norm } from '../comun/texto';

export interface SubSeccion { id: string; titulo: string }
export type IconoSeccion = 'inicio' | 'plan' | 'flow' | 'check' | 'dinero' | 'grafica' | 'widgets';
export interface Seccion { id: string; titulo: string; alias: string[]; icono: IconoSeccion; subsecciones: SubSeccion[] }
/** Cualquier lugar al que se puede navegar: una sección ('logistica') o una subsección ('logistica:despacho'). */
export interface Destino { id: string; titulo: string; alias: string[] }

const sub = (id: string, titulo: string): SubSeccion => ({ id, titulo });

const S: Record<string, Seccion> = {
  ejecutivo: { id: 'ejecutivo', titulo: 'Dashboard ejecutivo', alias: ['direccion', 'resumen', 'inicio'], icono: 'inicio',
    subsecciones: [sub('resumen', 'Resumen'), sub('indicador-rector', 'Indicador rector'), sub('pedidos-riesgo', 'Pedidos en riesgo'), sub('incidencias', 'Incidencias'), sub('clientes', 'Clientes'), sub('inventarios', 'Inventarios'), sub('alertas', 'Alertas')] },
  pedidos: { id: 'pedidos', titulo: 'Seguimiento de pedidos', alias: ['ordenes', 'entregas', 'estado del pedido'], icono: 'flow',
    subsecciones: [sub('pedidos-abiertos', 'Pedidos abiertos'), sub('pedidos-por-estado', 'Pedidos por estado'), sub('entregas-proximas', 'Entregas próximas'), sub('entregas-atrasadas', 'Entregas atrasadas'), sub('entregas-parciales', 'Entregas parciales'), sub('historial-seguimiento', 'Historial de seguimiento')] },
  inteligencia: { id: 'inteligencia', titulo: 'Inteligencia anticipativa', alias: ['semaforo de riesgo', 'alertas', 'priorizacion'], icono: 'plan',
    subsecciones: [sub('semaforo-riesgo', 'Semáforo de riesgo'), sub('reglas-riesgo', 'Reglas de riesgo'), sub('alertas-causas', 'Alertas y causas'), sub('priorizacion-acciones', 'Priorización de acciones'), sub('decision-responsables', 'Decisión humana y responsables'), sub('historial-acciones', 'Historial de acciones'), sub('precision-anticipacion', 'Precisión y anticipación de alertas')] },
  inventarios: { id: 'inventarios', titulo: 'Inventarios y disponibilidad', alias: ['existencias', 'faltantes', 'reposicion'], icono: 'check',
    subsecciones: [sub('existencias', 'Existencias'), sub('comprometido', 'Inventario comprometido'), sub('faltantes', 'Faltantes'), sub('abastecimiento-pendiente', 'Abastecimiento pendiente y órdenes de compra'), sub('productos-criticos', 'Productos críticos'), sub('disponibilidad-pedido-producto', 'Disponibilidad por pedido y producto'), sub('alertas', 'Alertas'), sub('reposicion-proveedores', 'Reposición y proveedores')] },
  logistica: { id: 'logistica', titulo: 'Logística y entregas', alias: ['despacho', 'transporte', 'confirmacion de entrega'], icono: 'flow',
    subsecciones: [sub('preparacion', 'Preparación'), sub('despacho', 'Despacho'), sub('transporte', 'Transporte'), sub('confirmacion-entrega', 'Confirmación de entrega'), sub('incidencias', 'Incidencias'), sub('acciones-responsables', 'Acciones y responsables')] },
  comercial: { id: 'comercial', titulo: 'Comercial y clientes', alias: ['cuentas', 'proyectos especiales', 'recurrencia'], icono: 'grafica',
    subsecciones: [sub('pedidos-cliente', 'Pedidos por cliente'), sub('cumplimiento-cuenta', 'Cumplimiento por cuenta'), sub('incidencias-recurrentes', 'Incidencias recurrentes'), sub('clientes-riesgo', 'Clientes con pedidos en riesgo'), sub('historial-frecuencia', 'Historial y frecuencia de compra'), sub('recurrencia', 'Recurrencia'), sub('compromisos', 'Compromisos'), sub('proyectos-especiales', 'Proyectos especiales')] },
  finanzas: { id: 'finanzas', titulo: 'Finanzas y rentabilidad', alias: ['margenes', 'cobranza', 'capital de trabajo'], icono: 'dinero',
    subsecciones: [sub('pedidos-ingresos', 'Pedidos e ingresos'), sub('costos-logisticos', 'Costos logísticos'), sub('entregas-extraordinarias', 'Entregas extraordinarias y reprogramaciones'), sub('margen-pedido', 'Margen de contribución por pedido'), sub('capital-comprometido', 'Capital comprometido y capital de trabajo'), sub('facturacion-cobranza', 'Facturación y cobranza'), sub('control-documentos', 'Control de documentos y estados del pedido')] },
  vending: { id: 'vending', titulo: 'Suministro automatizado (vending)', alias: ['vending', 'consumo', 'reposicion automatica'], icono: 'check',
    subsecciones: [sub('consumo-historico', 'Consumo histórico'), sub('reposicion', 'Reposición'), sub('alertas', 'Alertas'), sub('pedidos-recurrentes', 'Pedidos recurrentes')] },
  datos: { id: 'datos', titulo: 'Datos e integración', alias: ['sap business one', 'coi', 'noi', 'accesos'], icono: 'grafica',
    subsecciones: [sub('fuentes', 'Fuentes'), sub('consolidacion-normalizacion', 'Consolidación y normalización'), sub('calidad-datos', 'Calidad de datos'), sub('accesos-permisos', 'Accesos y permisos')] },
  widgets: { id: 'widgets', titulo: 'Widgets', alias: ['galeria', 'graficas'], icono: 'widgets', subsecciones: [] },
};

/** Visibilidad de cada sección por rol, igual a la notación [Rol, Rol] del encargo. */
export const SECCIONES_POR_ROL: Record<Rol, Seccion[]> = {
  direccion: ['ejecutivo', 'pedidos', 'inteligencia', 'inventarios', 'logistica', 'comercial', 'finanzas', 'vending', 'datos', 'widgets'].map(k => S[k]),
  comercial: ['pedidos', 'comercial', 'vending', 'widgets'].map(k => S[k]),
  almacen: ['inventarios', 'logistica', 'vending', 'widgets'].map(k => S[k]),
  logistica: ['pedidos', 'inteligencia', 'inventarios', 'logistica', 'widgets'].map(k => S[k]),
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
