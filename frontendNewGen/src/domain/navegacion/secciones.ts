import type { Rol } from '../auth/types';
import { norm } from '../comun/texto';

export interface SubSeccion { id: string; titulo: string }
export type IconoSeccion = 'inicio' | 'plan' | 'flow' | 'check' | 'dinero' | 'grafica' | 'widgets';
export interface Seccion { id: string; titulo: string; alias: string[]; icono: IconoSeccion; subsecciones: SubSeccion[] }
/** Cualquier lugar al que se puede navegar: una sección ('operacion') o una subsección ('operacion:embarques'). */
export interface Destino { id: string; titulo: string; alias: string[] }

const sub = (id: string, titulo: string): SubSeccion => ({ id, titulo });

const S: Record<string, Seccion> = {
  ejecutiva: { id: 'ejecutiva', titulo: 'Ejecutiva', alias: ['direccion', 'resumen', 'inicio'], icono: 'inicio',
    subsecciones: [sub('resumen', 'Resumen'), sub('indicadores-rectores', 'Indicadores rectores'), sub('alertas', 'Alertas'), sub('aprobaciones-pendientes', 'Aprobaciones pendientes')] },
  comercial: { id: 'comercial', titulo: 'Inteligencia comercial y cotización', alias: ['clientes', 'cotizaciones', 'tarifas vigentes'], icono: 'grafica',
    subsecciones: [sub('clientes-solicitudes', 'Clientes y solicitudes'), sub('cotizaciones', 'Cotizaciones'), sub('tarifas-vigencias', 'Tarifas y vigencias'), sub('costos-margen-previsto', 'Costos y margen previsto'), sub('retencion-recompra', 'Retención y recompra'), sub('rentabilidad-cliente', 'Rentabilidad por cliente')] },
  operacion: { id: 'operacion', titulo: 'Operación y seguimiento logístico', alias: ['embarques', 'expediente', 'incidencias'], icono: 'flow',
    subsecciones: [sub('expediente-operacion', 'Expediente por operación'), sub('embarques', 'Embarques'), sub('estado-pendientes', 'Estado y pendientes'), sub('responsables-actividades', 'Responsables y actividades'), sub('incidencias', 'Incidencias'), sub('historial-decisiones', 'Historial de decisiones y autorizaciones'), sub('documentos', 'Documentos')] },
  costeo: { id: 'costeo', titulo: 'Costeo y rentabilidad', alias: ['margen', 'desviaciones', 'costos reales'], icono: 'dinero',
    subsecciones: [sub('costos-previstos-reales', 'Costos previstos vs reales'), sub('margen-cotizado-real', 'Margen cotizado vs real'), sub('cargos-extraordinarios', 'Cargos extraordinarios'), sub('rentabilidad-cliente-modalidad-proveedor', 'Rentabilidad por cliente / modalidad / proveedor'), sub('bajo-margen-objetivo', 'Operaciones bajo margen objetivo'), sub('desviaciones', 'Desviaciones')] },
  facturacion: { id: 'facturacion', titulo: 'Facturación', alias: ['refacturacion', 'cfdi', 'pendientes de facturar'], icono: 'check',
    subsecciones: [sub('pendientes-operacion', 'Pendientes por operación'), sub('validacion-importes', 'Validación de importes y documentos'), sub('incidencias-facturacion', 'Incidencias de facturación'), sub('refacturaciones-rechazadas', 'Refacturaciones y rechazadas'), sub('aprobacion-humana', 'Aprobación humana'), sub('tiempo-proceso', 'Tiempo de proceso')] },
  cobranza: { id: 'cobranza', titulo: 'Cobranza y cartera', alias: ['cartera vencida', 'compromisos de pago', 'cobros'], icono: 'dinero',
    subsecciones: [sub('cartera-consolidada', 'Cartera consolidada'), sub('vencimientos-antiguedad', 'Vencimientos y antigüedad'), sub('seguimiento-compromisos', 'Seguimiento y compromisos de pago'), sub('alertas', 'Alertas'), sub('cobros-realizados', 'Cobros realizados'), sub('borradores-comunicacion', 'Borradores de comunicación')] },
  finanzas: { id: 'finanzas', titulo: 'Finanzas y liquidez', alias: ['flujo de efectivo', 'liquidez', 'tipo de cambio'], icono: 'dinero',
    subsecciones: [sub('cuentas-cobrar', 'Cuentas por cobrar'), sub('cuentas-pagar', 'Cuentas por pagar y obligaciones con proveedores'), sub('calendario-vencimientos', 'Calendario de vencimientos'), sub('flujo-operativo-proyectado', 'Flujo operativo proyectado'), sub('brecha-liquidez', 'Brecha de liquidez'), sub('escenarios-cobranza', 'Escenarios de cobranza'), sub('moneda-tipo-cambio', 'Moneda y tipo de cambio')] },
  tarifas: { id: 'tarifas', titulo: 'Tarifas y proveedores', alias: ['historial de tarifas', 'proveedores', 'escenarios de flete'], icono: 'flow',
    subsecciones: [sub('historial-tarifas', 'Historial de tarifas'), sub('proveedores-modalidades', 'Proveedores y modalidades'), sub('vigencias-condiciones', 'Vigencias y condiciones'), sub('comparacion-alternativas', 'Comparación de alternativas'), sub('escenarios', 'Escenarios')] },
  datos: { id: 'datos', titulo: 'Datos e integración', alias: ['oorder', 'office', 'correo', 'calidad de datos'], icono: 'grafica',
    subsecciones: [sub('fuentes', 'Fuentes'), sub('catalogos-compartidos', 'Catálogos compartidos'), sub('conciliacion', 'Conciliación'), sub('calidad-datos', 'Calidad de datos')] },
  widgets: { id: 'widgets', titulo: 'Widgets', alias: ['galeria', 'graficas'], icono: 'widgets', subsecciones: [] },
};

/** Visibilidad de cada sección por rol, igual a la notación [Rol, Rol] del encargo. */
export const SECCIONES_POR_ROL: Record<Rol, Seccion[]> = {
  direccion: ['ejecutiva', 'comercial', 'operacion', 'costeo', 'facturacion', 'cobranza', 'finanzas', 'tarifas', 'datos', 'widgets'].map(k => S[k]),
  comercial: ['comercial', 'operacion', 'costeo', 'tarifas', 'widgets'].map(k => S[k]),
  operaciones: ['operacion', 'tarifas', 'widgets'].map(k => S[k]),
  administracion: ['costeo', 'facturacion', 'cobranza', 'finanzas', 'datos', 'widgets'].map(k => S[k]),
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
