import type { Rol } from '../auth/types';
export type { Rol };

// Formas de mock.json y del store. Cada registro relevante lleva `origen`:
// 'real' (vendría del ERP/CONTPAQ/Excel ya conectado), 'importado' (conciliado
// desde esas fuentes) o 'simulado' (dato de ejemplo para esta demo).
export type Origen = 'real' | 'importado' | 'simulado';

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

export interface Contacto {
  nombre: string;
  puesto: string;
  telefono: string;
  email: string;
  clienteId: string;
}

export type EstatusSolicitud = 'Nueva' | 'En revisión técnica' | 'Cotizada';

export interface Solicitud {
  id: string;
  clienteId: string;
  descripcion: string;
  requerimientosTecnicos: string;
  documentos: string[]; // nombres de archivo/plano, sin contenido real
  fecha: string;
  responsable: string;
  estatus: EstatusSolicitud;
  origen: Origen;
}

export type EtapaOportunidad = 'Nueva' | 'Calificada' | 'Cotizando' | 'Negociación' | 'Ganada' | 'Perdida';

export interface Oportunidad {
  id: string;
  clienteId: string;
  nombre: string;
  canal: string;
  responsable: string;
  fechaAlta: string;
  valorEstimado: number;
  etapa: EtapaOportunidad;
  motivoPerdida: string | null;
  origen: Origen;
}

/** Única fuente de los estados de cotización. */
export type EstadoCotizacion = 'Pendiente' | 'Enviada' | 'En seguimiento' | 'En negociación' | 'Aceptada' | 'Rechazada';

export interface Cotizacion {
  id: string;
  oportunidadId: string | null;
  clienteId: string;
  productoServicio: string;
  importe: number;
  fechaSolicitud: string;
  fechaEnvio: string | null;
  responsable: string;
  etapa: EstadoCotizacion;
  ultimoContacto: string | null;
  proximaActividad: string | null;
  resultado: string | null;
  motivoPerdida: string | null;
  origen: Origen;
}

export interface ActividadSeguimiento {
  id: string;
  cotizacionId: string;
  fecha: string;
  autor: string;
  nota: string;
}

export type EstatusPedido = 'Confirmado' | 'En producción' | 'Entregado' | 'Cancelado';

export interface Pedido {
  id: string;
  cotizacionId: string;
  clienteId: string;
  descripcion: string;
  importe: number;
  fechaConfirmacion: string;
  fechaCompromiso: string;
  fechaEntregaReal: string | null;
  estatus: EstatusPedido;
  origen: Origen;
}

export type EtapaProduccion = 'Corte' | 'Maquinado' | 'Soldadura' | 'Ensamble' | 'Acabado' | 'Empaque';
export type EstatusOrden = 'En proceso' | 'Completada' | 'Retrasada';

export interface OrdenProduccion {
  id: string;
  pedidoId: string;
  etapa: EtapaProduccion;
  responsable: string;
  fechaInicio: string;
  fechaEstimada: string;
  fechaReal: string | null;
  estatus: EstatusOrden;
  origen: Origen;
}

export type TipoIncidenciaProduccion = 'Retraso' | 'Material' | 'Calidad' | 'Capacidad';

export interface IncidenciaProduccion {
  id: string;
  pedidoId: string;
  tipo: TipoIncidenciaProduccion;
  descripcion: string;
  fecha: string;
}

export type TipoCosto = 'Material' | 'Mano de obra' | 'Procesos' | 'Servicios externos' | 'Transporte';

export interface Costo {
  id: string;
  pedidoId: string;
  tipo: TipoCosto;
  monto: number;
}

export type EstatusFactura = 'Pagada' | 'Pendiente' | 'Vencida';

export interface Factura {
  id: string;
  folio: string;
  pedidoId: string;
  clienteId: string;
  fecha: string;
  fechaVencimiento: string;
  monto: number;
  estatus: EstatusFactura;
  origen: Origen;
}

export interface Cobro {
  id: string;
  facturaId: string;
  fecha: string;
  monto: number;
  metodo: 'Transferencia' | 'Cheque' | 'Efectivo';
}

export type EstatusCuentaPorPagar = 'Pagada' | 'Pendiente';

export interface CuentaPorPagar {
  id: string;
  proveedor: string;
  concepto: string;
  monto: number;
  fechaVencimiento: string;
  estatus: EstatusCuentaPorPagar;
  origen: Origen;
}

export type EstadoVersion = 'pendiente' | 'aprobada' | 'rechazada';

/** Registro versionable genérico (borrador de cotización / revisión técnica): lo usa Cotizador industrial.
 * `contratoId` enlaza con el id de una Solicitud o Cotización cuando el borrador ya tiene un avance asociado. */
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

/** Una línea de la bitácora de actividad — "Laura (Dirección) aprobó la cotización X, 14:32". */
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
  contactos: Contacto[];
  solicitudes: Solicitud[];
  oportunidades: Oportunidad[];
  cotizaciones: Cotizacion[];
  actividadesSeguimiento: ActividadSeguimiento[];
  pedidos: Pedido[];
  ordenesProduccion: OrdenProduccion[];
  incidenciasProduccion: IncidenciaProduccion[];
  costos: Costo[];
  facturas: Factura[];
  cobros: Cobro[];
  cuentasPorPagar: CuentaPorPagar[];
  versiones: Version[];
}

export const ACTOR_POR_ROL: Record<Rol, string> = {
  direccion: 'Laura (Dirección)', comercial: 'Marco (Comercial)', administracion: 'Sofía (Administración)', produccion: 'Raúl (Producción)',
};
export const INICIALES_POR_ROL: Record<Rol, string> = { direccion: 'LD', comercial: 'MC', administracion: 'SA', produccion: 'RP' };
