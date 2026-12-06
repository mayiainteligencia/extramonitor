import type { Rol } from '../auth/types';
import { norm } from '../comun/texto';

export interface SubSeccion { id: string; titulo: string }
export type IconoSeccion = 'inicio' | 'plan' | 'flow' | 'check' | 'dinero' | 'grafica' | 'widgets';
export interface Seccion { id: string; titulo: string; alias: string[]; icono: IconoSeccion; subsecciones: SubSeccion[] }
/** Cualquier lugar al que se puede navegar: una sección ('planeador') o una subsección ('planeador:capacidad'). */
export interface Destino { id: string; titulo: string; alias: string[] }

const sub = (id: string, titulo: string): SubSeccion => ({ id, titulo });

const S: Record<string, Seccion> = {
  ejecutivo: { id: 'ejecutivo', titulo: 'Dashboard ejecutivo', alias: ['direccion', 'resumen', 'inicio'], icono: 'inicio',
    subsecciones: [sub('tablero-kpis', 'Tablero ejecutivo'), sub('indicadores-rectores', 'Indicadores rectores'), sub('cumplimiento', 'Cumplimiento'), sub('alertas', 'Alertas')] },
  planeador: { id: 'planeador', titulo: 'Planeador inteligente', alias: ['pedidos', 'capacidad', 'programa'], icono: 'plan',
    subsecciones: [sub('pedidos-requerimientos', 'Pedidos y requerimientos'), sub('modelo-capacidad', 'Modelo de capacidad'), sub('moldes-herramentales', 'Moldes y herramentales'), sub('restricciones', 'Restricciones'), sub('generador-escenarios', 'Generador de escenarios'), sub('comparador-economico', 'Comparador económico'), sub('recomendador-planes', 'Recomendador de planes'), sub('aprobacion-humana', 'Aprobación humana'), sub('seguimiento-plan-ejecutado', 'Seguimiento plan vs ejecutado'), sub('programa-autorizado', 'Programa autorizado')] },
  simulador: { id: 'simulador', titulo: 'Simulador de escenarios', alias: ['escenarios', 'alternativas'], icono: 'flow',
    subsecciones: [sub('escenario-base', 'Escenario base'), sub('cambio-pedidos', 'Cambio de pedidos'), sub('capacidad', 'Capacidad'), sub('materiales', 'Materiales'), sub('personal', 'Personal'), sub('costos', 'Costos'), sub('riesgos', 'Riesgos'), sub('comparador-ejecutivo', 'Comparador ejecutivo')] },
  inventarios: { id: 'inventarios', titulo: 'Inventarios y compras', alias: ['materiales', 'proveedores', 'compras urgentes'], icono: 'grafica',
    subsecciones: [sub('inventario-disponible', 'Inventario disponible'), sub('inventario-comprometido', 'Inventario comprometido'), sub('requerimientos-programa', 'Requerimientos por programa'), sub('faltantes-anticipados', 'Faltantes anticipados'), sub('alertas-compra', 'Alertas de compra'), sub('compras-urgentes', 'Compras urgentes'), sub('comparacion-proveedores', 'Comparación de proveedores'), sub('rotacion-capital', 'Rotación y capital inmovilizado')] },
  produccion: { id: 'produccion', titulo: 'Producción y productividad', alias: ['avance', 'maquinas', 'inyectoras'], icono: 'flow',
    subsecciones: [sub('avance-planeado-real', 'Avance planeado vs real'), sub('tiempos-desviaciones', 'Tiempos y desviaciones'), sub('utilizacion-maquina', 'Utilización por máquina o línea'), sub('horas-extra', 'Horas y horas extra'), sub('cambios-no-programados', 'Cambios no programados'), sub('incidencias', 'Incidencias')] },
  calidad: { id: 'calidad', titulo: 'Calidad y scrap', alias: ['rechazos', 'pareto', 'causas'], icono: 'check',
    subsecciones: [sub('conformes-rechazadas', 'Unidades conformes y rechazadas'), sub('causas', 'Registro de causas'), sub('analisis-producto-proceso', 'Análisis por producto y proceso'), sub('comparacion-periodos', 'Comparación de periodos'), sub('alertas-desviaciones', 'Alertas de desviaciones'), sub('recomendaciones-supervisadas', 'Recomendaciones supervisadas'), sub('inspeccion-visual', 'Inspección visual por visión computacional')] },
  costos: { id: 'costos', titulo: 'Costos y rentabilidad', alias: ['margen', 'presupuesto', 'inversion'], icono: 'dinero',
    subsecciones: [sub('costos-materiales', 'Costos de materiales'), sub('mano-obra', 'Mano de obra'), sub('costos-operacion', 'Costos de operación'), sub('costos-extraordinarios', 'Costos extraordinarios'), sub('presupuesto-real', 'Presupuesto vs real'), sub('rentabilidad-producto', 'Rentabilidad por producto o pedido'), sub('costo-unidad-conforme', 'Costo por unidad conforme'), sub('flujo-capital', 'Flujo y capital de trabajo'), sub('escenarios-inversion', 'Escenarios de inversión')] },
  clientes: { id: 'clientes', titulo: 'Clientes y cotizaciones', alias: ['cotizador', 'ventas', 'pedidos cliente'], icono: 'dinero',
    subsecciones: [sub('cotizador-industrial', 'Cotizador industrial inteligente'), sub('pedidos-cumplimiento', 'Pedidos y cumplimiento'), sub('dashboard-cliente', 'Dashboard por cliente'), sub('concentracion-clientes', 'Concentración de clientes'), sub('seguimiento-comercial', 'Seguimiento comercial')] },
  datos: { id: 'datos', titulo: 'Datos y gobierno', alias: ['aspel', 'excel', 'seguridad', 'piloto'], icono: 'grafica',
    subsecciones: [sub('fuentes', 'Fuentes'), sub('integraciones', 'Integraciones'), sub('calidad-datos', 'Calidad de datos'), sub('seguridad-continuidad', 'Seguridad y continuidad'), sub('reglas-ia', 'Reglas de uso de IA'), sub('hoja-ruta-piloto', 'Hoja de ruta y piloto')] },
  widgets: { id: 'widgets', titulo: 'Widgets', alias: ['galeria', 'graficas'], icono: 'widgets', subsecciones: [] },
};

/** Visibilidad de cada sección por rol, igual a la notación [Rol, Rol] del encargo. Una persona
 * puede tener varios roles; no son uno por persona. */
export const SECCIONES_POR_ROL: Record<Rol, Seccion[]> = {
  direccion: ['ejecutivo', 'planeador', 'simulador', 'inventarios', 'costos', 'clientes', 'datos', 'widgets'].map(k => S[k]),
  produccion: ['ejecutivo', 'planeador', 'simulador', 'inventarios', 'produccion', 'calidad', 'widgets'].map(k => S[k]),
  operaciones: ['ejecutivo', 'planeador', 'simulador', 'produccion', 'widgets'].map(k => S[k]),
  compras: ['inventarios', 'widgets'].map(k => S[k]),
  ventas: ['clientes', 'widgets'].map(k => S[k]),
  finanzas: ['ejecutivo', 'inventarios', 'costos', 'widgets'].map(k => S[k]),
  calidad: ['calidad', 'widgets'].map(k => S[k]),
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
