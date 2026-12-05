import type { Rol } from '../auth/types';
export type { Rol };

// Formas de mock.json y del store. Cada registro relevante lleva `origen`:
// 'real' (vendría de Oorder/Office/correo ya conectado), 'importado' (conciliado desde esas
// fuentes), 'simulado' (dato de ejemplo para esta demo) o 'declarado' (cifra que la empresa
// reporta de palabra, sin verificación — nunca se trata como dato real ni como margen).
export type Origen = 'real' | 'importado' | 'simulado' | 'declarado';

/** Todo importe conserva su moneda y tipo de cambio originales: nunca se pierde la referencia
 * para poder auditar cómo se llegó a la cifra en moneda de reporte. */
export interface Importe {
  monedaOriginal: 'MXN' | 'USD';
  importeOriginal: number;
  tipoCambio: number;
  fechaReferencia: string;
  monedaReporte: 'MXN';
  importeReporte: number;
}

export type ModalidadTransporte = 'Terrestre' | 'Marítima' | 'Aérea';
export type TipoCliente = 'Empresa' | 'Distribuidor';
export type EstatusCliente = 'Activo' | 'Inactivo';

export interface Cliente {
  id: string;
  nombre: string;
  tipo: TipoCliente;
  sector: string;
  ciudad: string;
  estatus: EstatusCliente;
  fechaAlta: string;
  origen: Origen;
}

export type EstatusSolicitud = 'Nueva' | 'En cotización' | 'Cerrada';

export interface Solicitud {
  id: string;
  clienteId: string;
  modalidad: ModalidadTransporte;
  origenCiudad: string;
  destinoCiudad: string;
  fecha: string;
  estatus: EstatusSolicitud;
  origen: Origen;
}

export type EstatusCotizacion = 'Borrador' | 'Enviada' | 'Aceptada' | 'Rechazada' | 'Vencida';

export interface Cotizacion {
  id: string;
  solicitudId: string;
  clienteId: string;
  modalidad: ModalidadTransporte;
  importe: Importe;
  margenPrevistoPct: number;
  fecha: string;
  estatus: EstatusCotizacion;
  origen: Origen;
}

export type EstatusOperacion = 'Coordinación' | 'En tránsito' | 'Liberada' | 'Conciliada' | 'Facturada' | 'Cobrada';

/** Expediente único: una misma operación debe poder seguirse de la oportunidad comercial al cierre
 * financiero — origen/destino/modalidad vienen de la cotización que la originó. */
export interface Operacion {
  id: string;
  clienteId: string;
  cotizacionId: string;
  proveedorId: string;
  modalidad: ModalidadTransporte;
  origenCiudad: string;
  destinoCiudad: string;
  fechaInicio: string;
  fechaEstimadaLiberacion: string;
  fechaRealLiberacion: string | null;
  estatus: EstatusOperacion;
  responsable: string;
  origen: Origen;
}

export type ModalidadProveedor = ModalidadTransporte;

export interface Proveedor {
  id: string;
  nombre: string;
  modalidades: ModalidadProveedor[];
  paisesCobertura: string[];
  origen: Origen;
}

export interface Tarifa {
  id: string;
  proveedorId: string;
  modalidad: ModalidadTransporte;
  origenCiudad: string;
  destinoCiudad: string;
  monto: Importe;
  vigenciaInicio: string;
  vigenciaFin: string;
  origen: Origen;
}

export interface CostoPrevisto {
  id: string;
  operacionId: string;
  concepto: string;
  monto: Importe;
  origen: Origen;
}

export interface CostoReal {
  id: string;
  operacionId: string;
  concepto: string;
  monto: Importe;
  origen: Origen;
}

export interface CargoAdicional {
  id: string;
  operacionId: string;
  concepto: string;
  monto: Importe;
  autorizado: boolean;
  origen: Origen;
}

export type TipoDocumentoOperacion = 'BL / Guía' | 'Factura de proveedor' | 'Packing list' | 'Pedimento' | 'Comprobante de entrega';

export interface DocumentoOperacion {
  id: string;
  operacionId: string;
  tipo: TipoDocumentoOperacion;
  nombre: string;
  fecha: string;
  origen: Origen;
}

export type EstatusFactura = 'Pendiente' | 'Validada' | 'Enviada' | 'Rechazada' | 'Refacturada' | 'Pagada';

export interface Factura {
  id: string;
  operacionId: string;
  clienteId: string;
  importe: Importe;
  fechaEmision: string;
  fechaVencimiento: string;
  estatus: EstatusFactura;
  origen: Origen;
}

export interface Cobro {
  id: string;
  facturaId: string;
  monto: Importe;
  fecha: string;
  metodo: string;
  origen: Origen;
}

export type EstatusPagoProveedor = 'Programado' | 'Pagado' | 'Vencido';

export interface PagoProveedor {
  id: string;
  proveedorId: string;
  operacionId: string;
  monto: Importe;
  fechaCompromiso: string;
  fechaPago: string | null;
  estatus: EstatusPagoProveedor;
  origen: Origen;
}

export type EstatusCompromiso = 'Pendiente' | 'Cumplido' | 'Incumplido';

export interface CompromisoPago {
  id: string;
  facturaId: string;
  fechaCompromiso: string;
  monto: Importe;
  estatus: EstatusCompromiso;
  origen: Origen;
}

export type EstatusIncidencia = 'Abierta' | 'En seguimiento' | 'Resuelta';

export interface Incidencia {
  id: string;
  operacionId: string;
  descripcion: string;
  fecha: string;
  estatus: EstatusIncidencia;
  origen: Origen;
}

export type EstadoVersion = 'pendiente' | 'aprobada' | 'rechazada';

/** Registro versionable genérico (autorización/decisión en revisión): lo usan Operación y
 * seguimiento logístico (historial de decisiones y autorizaciones), y Ejecutiva (aprobaciones
 * pendientes). `contratoId` enlaza con el id de una Operación o Factura cuando el borrador ya
 * tiene un avance asociado. */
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

/** Una línea de la bitácora de actividad — "Laura (Dirección) autorizó el pago X, 14:32". */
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
  solicitudes: Solicitud[];
  cotizaciones: Cotizacion[];
  operaciones: Operacion[];
  proveedores: Proveedor[];
  tarifas: Tarifa[];
  costosPrevistos: CostoPrevisto[];
  costosReales: CostoReal[];
  cargosAdicionales: CargoAdicional[];
  documentos: DocumentoOperacion[];
  facturas: Factura[];
  cobros: Cobro[];
  pagosProveedor: PagoProveedor[];
  compromisosPago: CompromisoPago[];
  incidencias: Incidencia[];
  versiones: Version[];
}

export const ACTOR_POR_ROL: Record<Rol, string> = {
  direccion: 'Laura (Dirección)', comercial: 'Marco (Comercial)', operaciones: 'Raúl (Operaciones)', administracion: 'Sofía (Administración)',
};
export const INICIALES_POR_ROL: Record<Rol, string> = { direccion: 'LD', comercial: 'MC', operaciones: 'RO', administracion: 'SA' };
