import type { Rol } from '../auth/types';
import { norm } from '../comun/texto';

export interface SubSeccion { id: string; titulo: string }
export type IconoSeccion = 'inicio' | 'plan' | 'flow' | 'check' | 'dinero' | 'grafica' | 'widgets';
export interface Seccion { id: string; titulo: string; alias: string[]; icono: IconoSeccion; subsecciones: SubSeccion[] }
/** Cualquier lugar al que se puede navegar: una sección ('inventarios') o una subsección ('inventarios:movimientos'). */
export interface Destino { id: string; titulo: string; alias: string[] }

const sub = (id: string, titulo: string): SubSeccion => ({ id, titulo });

const S: Record<string, Seccion> = {
  ejecutiva: { id: 'ejecutiva', titulo: 'Ejecutiva', alias: ['direccion', 'resumen', 'inicio'], icono: 'inicio',
    subsecciones: [sub('resumen', 'Resumen'), sub('indicadores-rectores', 'Indicadores rectores'), sub('excepciones-alertas', 'Excepciones y alertas'), sub('aprobaciones-pendientes', 'Aprobaciones pendientes')] },
  inventarios: { id: 'inventarios', titulo: 'Inventarios', alias: ['existencias', 'movimientos', 'ajustes', 'rotacion'], icono: 'flow',
    subsecciones: [sub('inventario-centralizado', 'Inventario centralizado'), sub('existencias-ubicacion', 'Existencias por ubicación'), sub('movimientos', 'Movimientos'), sub('ajustes-diferencias', 'Ajustes y diferencias'), sub('rotacion-dias', 'Rotación y días de inventario'), sub('alertas', 'Alertas')] },
  consignaciones: { id: 'consignaciones', titulo: 'Consignaciones', alias: ['material por cliente', 'conciliacion', 'reposicion'], icono: 'plan',
    subsecciones: [sub('material-cliente', 'Material por cliente'), sub('registro-entregas', 'Registro de entregas'), sub('reporte-consumo', 'Reporte de consumo'), sub('conciliacion', 'Conciliación'), sub('facturacion-condiciones', 'Facturación según condiciones'), sub('reposicion-devolucion', 'Reposición o devolución')] },
  compras: { id: 'compras', titulo: 'Compras y abastecimiento', alias: ['proveedores', 'reposicion', 'materiales criticos'], icono: 'check',
    subsecciones: [sub('niveles-min-max', 'Niveles mínimos y máximos'), sub('reposicion', 'Reposición'), sub('proveedores-precios', 'Proveedores y precios'), sub('fechas-entrega', 'Fechas de entrega'), sub('materiales-criticos', 'Materiales críticos'), sub('alertas-recomendaciones', 'Alertas y recomendaciones')] },
  rentabilidad: { id: 'rentabilidad', titulo: 'Rentabilidad', alias: ['margen', 'costos', 'capital de trabajo'], icono: 'dinero',
    subsecciones: [sub('margen-producto', 'Margen por producto'), sub('margen-linea', 'Margen por línea'), sub('margen-cliente', 'Margen por cliente'), sub('costos-directos-indirectos', 'Costos directos e indirectos'), sub('desviaciones', 'Desviaciones'), sub('retrabajos-devoluciones', 'Retrabajos y devoluciones'), sub('capital-trabajo', 'Capital de trabajo')] },
  ventas: { id: 'ventas', titulo: 'Ventas y clientes', alias: ['clientes recurrentes', 'cotizaciones', 'ecommerce'], icono: 'grafica',
    subsecciones: [sub('ventas-linea', 'Ventas por línea'), sub('ventas-cliente', 'Ventas por cliente'), sub('clientes-recurrentes', 'Clientes recurrentes'), sub('frecuencia-recompra', 'Frecuencia de recompra'), sub('solicitudes-especiales', 'Solicitudes especiales y urgentes'), sub('seguimiento-cotizaciones', 'Seguimiento de cotizaciones'), sub('comercio-electronico', 'Comercio electrónico')] },
  calidad: { id: 'calidad', titulo: 'Calidad y conocimiento técnico', alias: ['procedimientos', 'fichas tecnicas', 'no conformidades'], icono: 'check',
    subsecciones: [sub('control-documental', 'Control documental'), sub('versiones-aprobadas', 'Versiones aprobadas'), sub('procedimientos', 'Procedimientos'), sub('fichas-tecnicas', 'Fichas técnicas'), sub('registros-calidad', 'Registros de calidad'), sub('acciones-correctivas', 'Acciones correctivas'), sub('biblioteca-tecnica', 'Biblioteca técnica')] },
  datos: { id: 'datos', titulo: 'Datos maestros', alias: ['fuentes', 'excel', 'microsoft 365', 'duplicados'], icono: 'grafica',
    subsecciones: [sub('clientes', 'Clientes'), sub('productos', 'Productos'), sub('materiales', 'Materiales'), sub('proveedores', 'Proveedores'), sub('fuentes', 'Fuentes'), sub('reglas-responsables', 'Reglas y responsables de actualización')] },
  widgets: { id: 'widgets', titulo: 'Widgets', alias: ['galeria', 'graficas'], icono: 'widgets', subsecciones: [] },
};

/** Visibilidad de cada sección por rol, igual a la notación [Rol, Rol] del encargo. */
export const SECCIONES_POR_ROL: Record<Rol, Seccion[]> = {
  direccion: ['ejecutiva', 'inventarios', 'consignaciones', 'compras', 'rentabilidad', 'ventas', 'calidad', 'datos', 'widgets'].map(k => S[k]),
  ventas: ['consignaciones', 'ventas', 'widgets'].map(k => S[k]),
  operaciones: ['inventarios', 'consignaciones', 'compras', 'calidad', 'widgets'].map(k => S[k]),
  administracion: ['inventarios', 'consignaciones', 'compras', 'rentabilidad', 'datos', 'widgets'].map(k => S[k]),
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
