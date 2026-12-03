import type { Rol } from '../auth/types';
export type { Rol };

// Formas de mock.json y del store. Cada registro relevante lleva `origen`:
// 'real' (vendría de Microsoft 365/facturación electrónica/Excel ya conectado), 'importado' (conciliado
// desde esas fuentes), 'simulado' (dato de ejemplo para esta demo) o 'declarado' (cifra que la empresa
// reporta de palabra, sin verificación — nunca se trata como dato real).
export type Origen = 'real' | 'importado' | 'simulado' | 'declarado';

export type LineaNegocio =
  | 'Fabricación estándar' | 'Fabricación especial' | 'Recubrimientos y vulcanización'
  | 'Comercialización de suministros' | 'Equipo de protección personal'
  | 'Material en consignación' | 'Comercio electrónico';

export type EstatusCliente = 'Activo' | 'Inactivo';

export interface Cliente {
  id: string;
  nombre: string;
  sector: string;
  ciudad: string;
  estatus: EstatusCliente;
  fechaAlta: string;
  origen: Origen;
}

export interface Producto {
  id: string;
  nombre: string;
  linea: LineaNegocio;
  unidad: string;
  precioLista: number;
  origen: Origen;
}

export interface Material {
  id: string;
  nombre: string;
  unidad: string;
  stockMinimo: number;
  stockMaximo: number;
  critico: boolean;
  origen: Origen;
}

export interface Proveedor {
  id: string;
  nombre: string;
  materiales: string[];
  tiempoEntregaDias: number;
  origen: Origen;
}

export type TipoMovimientoInventario = 'Entrada' | 'Salida' | 'Ajuste' | 'Transferencia';
export type EstadoCalidadMovimiento = 'Aprobado' | 'Cuarentena' | 'Rechazado';

export interface MovimientoInventario {
  id: string;
  codigo: string;
  descripcion: string;
  unidad: string;
  cantidad: number;
  ubicacion: string;
  tipoMovimiento: TipoMovimientoInventario;
  fecha: string;
  responsable: string;
  documento: string;
  lote: string;
  estadoCalidad: EstadoCalidadMovimiento;
  costoAutorizado: number;
  motivoAjuste: string | null;
  origen: Origen;
}

export type EstatusConsignacion = 'Entregado' | 'Confirmado' | 'Conciliado' | 'Facturado' | 'Devuelto';

/** La consignación nunca es venta definitiva ni existencia en planta: el material sale físicamente
 * pero la titularidad jurídica y el momento económico (facturación) quedan separados hasta conciliar. */
export interface Consignacion {
  id: string;
  clienteId: string;
  productoId: string;
  cantidadEntregada: number;
  cantidadConsumida: number;
  cantidadDisponible: number;
  fechaEntrega: string;
  estatus: EstatusConsignacion;
  origen: Origen;
}

export type EstatusCompra = 'Solicitada' | 'Confirmada' | 'Recibida' | 'Retrasada';

export interface Compra {
  id: string;
  materialId: string;
  proveedorId: string;
  cantidad: number;
  fechaSolicitud: string;
  fechaEntregaEstimada: string;
  fechaEntregaReal: string | null;
  estatus: EstatusCompra;
  origen: Origen;
}

export type CanalVenta = 'Directo' | 'Comercio electrónico';

export interface Venta {
  id: string;
  clienteId: string;
  productoId: string;
  linea: LineaNegocio;
  cantidad: number;
  importe: number;
  fecha: string;
  canal: CanalVenta;
  origen: Origen;
}

export type TipoCosto = 'Directo' | 'Indirecto';

export interface Costo {
  id: string;
  ventaId: string;
  tipo: TipoCosto;
  monto: number;
  origen: Origen;
}

export type TipoDocumentoCalidad = 'Procedimiento' | 'Ficha técnica' | 'Registro de calidad';

export interface DocumentoCalidad {
  id: string;
  nombre: string;
  tipo: TipoDocumentoCalidad;
  version: string;
  vigente: boolean;
  fechaVigencia: string;
  permisos: Rol[];
  origen: Origen;
}

export type EstatusNoConformidad = 'Abierta' | 'En acción correctiva' | 'Cerrada';

export interface NoConformidad {
  id: string;
  descripcion: string;
  fecha: string;
  estatus: EstatusNoConformidad;
  origen: Origen;
}

export type EstatusAccionCorrectiva = 'Pendiente' | 'En proceso' | 'Completada';

export interface AccionCorrectiva {
  id: string;
  noConformidadId: string;
  descripcion: string;
  responsable: string;
  fecha: string;
  estatus: EstatusAccionCorrectiva;
  origen: Origen;
}

export type EstadoVersion = 'pendiente' | 'aprobada' | 'rechazada';

/** Registro versionable genérico (documento técnico/de calidad en revisión): lo usa Calidad y
 * conocimiento técnico, y Ejecutiva para aprobaciones pendientes. `contratoId` enlaza con el id de un
 * Documento de calidad o Consignación cuando el borrador ya tiene un avance asociado. */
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
  /** Importe que propone la versión — pinta la línea de tiempo. */
  delta_inversion?: number;
  restaurada_de?: string;
}

/** Una línea de la bitácora de actividad — "Laura (Dirección General) aprobó el documento X, 14:32". */
export interface BitacoraEntry {
  id: string;
  fecha: string;
  autor: string;
  rol: Rol;
  mensaje: string;
}

export interface MockData {
  meta: { generado_en: string; fuentes: string[] };
  clientes: Cliente[];
  productos: Producto[];
  materiales: Material[];
  proveedores: Proveedor[];
  movimientosInventario: MovimientoInventario[];
  consignaciones: Consignacion[];
  compras: Compra[];
  ventas: Venta[];
  costos: Costo[];
  documentosCalidad: DocumentoCalidad[];
  noConformidades: NoConformidad[];
  accionesCorrectivas: AccionCorrectiva[];
  versiones: Version[];
}

export const ACTOR_POR_ROL: Record<Rol, string> = {
  direccion: 'Laura (Dirección General)', ventas: 'Marco (Ventas)', operaciones: 'Raúl (Operaciones)', administracion: 'Sofía (Administración)',
};
export const INICIALES_POR_ROL: Record<Rol, string> = { direccion: 'LD', ventas: 'MV', operaciones: 'RO', administracion: 'SA' };
