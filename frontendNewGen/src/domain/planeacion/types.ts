import type { Rol } from '../auth/types';
export type { Rol };

// Formas de mock.json y del store. Cada registro relevante lleva `origen`:
// 'real' (vendría de SYS FACTORY/CONTPAQ ya conectado), 'importado' (cargado desde
// SYS FACTORY, CONTPAQ o el sistema de inventarios) o 'simulado' (dato de ejemplo
// para esta demo — no es una cifra real de Scandalo).
export type Origen = 'real' | 'importado' | 'simulado';

export type TipoCanal = 'Consumidor final' | 'Empresas' | 'Distribuidores';

export type EstadoDesarrolloModelo = 'Concepto' | 'Desarrollo' | 'Costeo' | 'Validado' | 'Catálogo' | 'Descontinuado';

export interface Coleccion {
  id: string;
  nombre: string;
  temporada: 'Primavera-Verano' | 'Otoño-Invierno';
  anio: number;
}

export interface Modelo {
  id: string;
  nombre: string;
  coleccionId: string;
  categoria: string; // "Casual", "Formal", "Deportivo", "Bota"...
  estadoDesarrollo: EstadoDesarrolloModelo;
  costoMaterial: number;
  costoManoObra: number;
  costoEmpaqueLogistica: number;
  precioVenta: number;
  origen: Origen;
}

export interface Variante {
  id: string;
  modeloId: string;
  talla: string;
  color: string;
  sku: string;
}

export interface Proveedor {
  id: string;
  nombre: string;
  tipoMaterial: string;
  ciudad: string;
  calificacion: number; // 1–5
}

export interface Material {
  id: string;
  nombre: string;
  tipo: 'Cuero' | 'Textil' | 'Suela' | 'Herraje' | 'Empaque';
  unidad: string;
  costoUnitario: number;
  proveedorId: string;
}

export type EstatusCliente = 'Activo' | 'Inactivo';

export interface Cliente {
  id: string;
  nombre: string;
  canal: TipoCanal;
  ciudad: string;
  estatus: EstatusCliente;
  fechaAlta: string;
  origen: Origen;
}

export interface Distribuidor {
  id: string;
  nombre: string;
  zona: string;
  estatus: EstatusCliente;
  fechaAlta: string;
  origen: Origen;
}

export type EstatusPedido = 'Confirmado' | 'En proceso' | 'Entregado' | 'Cancelado';

export interface Pedido {
  id: string;
  clienteId: string | null;
  distribuidorId: string | null;
  canal: TipoCanal;
  modeloId: string;
  varianteId: string;
  cantidad: number;
  precioUnitario: number;
  fecha: string;
  estatus: EstatusPedido;
  origen: Origen;
}

export interface Venta {
  id: string;
  pedidoId: string;
  modeloId: string;
  canal: TipoCanal;
  fecha: string;
  unidades: number;
  ingresoNeto: number;
  costoVariable: number;
}

export type EtapaProduccion = 'Corte' | 'Costura' | 'Montado' | 'Acabado' | 'Empaque';
export type EstatusOrden = 'En proceso' | 'Completada' | 'Retrasada';

export interface OrdenProduccion {
  id: string;
  modeloId: string;
  cantidad: number;
  etapa: EtapaProduccion;
  responsable: string;
  fechaInicio: string;
  fechaEstimada: string;
  fechaReal: string | null;
  estatus: EstatusOrden;
  origen: Origen;
}

export type TipoIncidencia = 'Retrabajo' | 'Defecto' | 'Merma';

export interface IncidenciaCalidad {
  id: string;
  ordenId: string;
  tipo: TipoIncidencia;
  descripcion: string;
  fecha: string;
  costoRetrabajo: number;
}

export interface InventarioMateriaPrima {
  materialId: string;
  cantidadDisponible: number;
  cantidadMinima: number;
}

export interface InventarioProductoTerminado {
  varianteId: string;
  cantidadDisponible: number;
  cantidadMinima: number;
}

export type TipoMovimiento = 'Entrada' | 'Salida';

export interface MovimientoInventario {
  id: string;
  tipo: TipoMovimiento;
  referencia: string; // materialId o varianteId
  cantidad: number;
  fecha: string;
  motivo: string;
}

export type EstadoVersion = 'pendiente' | 'aprobada' | 'rechazada';

/** Registro versionable genérico (versión de diseño / aprobación): lo usan Ejecutiva y Laboratorio de diseño.
 * `contratoId` aquí enlaza con el id de un Modelo o Colección cuando la versión ya tiene un desarrollo asociado. */
export interface Version {
  id: string;
  origen: Origen;
  prospectoId?: string | null;
  contratoId?: string | null;
  etiqueta: string;
  motivo: string;
  autor: string;
  rol?: Rol;
  fecha: string;
  hora?: string;
  estado: EstadoVersion;
  comentarioResolucion?: string;
  /** Costo o impacto económico que propone la versión — pinta la línea de tiempo. */
  delta_inversion?: number;
  restaurada_de?: string;
}

/** Una línea de la bitácora de actividad — "Renata (Diseño) aprobó la versión X, 14:32". */
export interface BitacoraEntry {
  id: string;
  fecha: string;
  autor: string;
  rol: Rol;
  mensaje: string;
}

export interface MockData {
  meta: { generado_en: string; fuentes: string[] };
  colecciones: Coleccion[];
  modelos: Modelo[];
  variantes: Variante[];
  proveedores: Proveedor[];
  materiales: Material[];
  clientes: Cliente[];
  distribuidores: Distribuidor[];
  pedidos: Pedido[];
  ventas: Venta[];
  ordenesProduccion: OrdenProduccion[];
  incidenciasCalidad: IncidenciaCalidad[];
  inventarioMateriaPrima: InventarioMateriaPrima[];
  inventarioProductoTerminado: InventarioProductoTerminado[];
  movimientosInventario: MovimientoInventario[];
  versiones: Version[];
}

export const ACTOR_POR_ROL: Record<Rol, string> = {
  direccion: 'Marisol (Dirección)', comercial: 'Diego (Comercial)', diseno: 'Renata (Diseño)',
  operaciones: 'Héctor (Operaciones)', finanzas: 'Claudia (Finanzas)',
};
export const INICIALES_POR_ROL: Record<Rol, string> = {
  direccion: 'MD', comercial: 'DC', diseno: 'RD', operaciones: 'HO', finanzas: 'CF',
};
