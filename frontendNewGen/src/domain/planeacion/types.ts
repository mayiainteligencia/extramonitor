import type { Rol } from '../auth/types';
export type { Rol };

// Formas de mock.json y del store. Cada registro relevante lleva `origen`:
// 'real' (vendría de CRM/contabilidad/inventarios ya conectado), 'importado' (conciliado desde
// esas fuentes), 'simulado' (dato de ejemplo para esta demo) o 'declarado' (cifra que la empresa
// reporta de palabra, sin verificación — nunca se trata como dato real). El diagnóstico no
// confirma ingresos, volumen de servicios, márgenes ni ROI: ninguna cifra financiera se presenta
// como real en esta demo.
export type Origen = 'real' | 'importado' | 'simulado' | 'declarado';

export type TipoOperacion = 'Venta de refacciones' | 'Venta de llantas' | 'Renta' | 'Mantenimiento preventivo' | 'Mantenimiento correctivo';
export type TipoClienteGID = 'Empresa' | 'Consumidor final';
export type EstatusCliente = 'Activo' | 'Inactivo';

export interface Cliente {
  id: string;
  nombre: string;
  tipo: TipoClienteGID;
  ciudad: string;
  estatus: EstatusCliente;
  fechaAlta: string;
  origen: Origen;
}

export type CanalOrigen = 'WhatsApp' | 'Teléfono' | 'Referido' | 'Sitio web' | 'Visita';
export type ClasificacionLead = 'Nuevo' | 'Calificado' | 'Descartado';
export type EstatusLead = 'Abierto' | 'Convertido' | 'Perdido';

export interface Lead {
  id: string;
  nombre: string;
  clienteId: string | null;
  canalOrigen: CanalOrigen;
  clasificacion: ClasificacionLead;
  fecha: string;
  proximaActividad: string | null;
  estatus: EstatusLead;
  origen: Origen;
}

/** Equipo del cliente que entra a servicio — no es parte de la flota de renta de GID. */
export interface Equipo {
  id: string;
  clienteId: string;
  marca: string;
  modelo: string;
  serie: string;
  tipoCombustible: 'Gas LP' | 'Diésel' | 'Eléctrico';
  horasUso: number;
  origen: Origen;
}

export type EstatusSolicitud = 'Nueva' | 'En cotización' | 'Cerrada';

export interface Solicitud {
  id: string;
  clienteId: string;
  equipoId: string | null;
  tipoOperacion: TipoOperacion;
  descripcion: string;
  fecha: string;
  estatus: EstatusSolicitud;
  origen: Origen;
}

export type CategoriaProducto = 'Refacción' | 'Llanta';

/** Catálogo visual: refacciones y llantas con fotografía, código y especificaciones — la
 * identificación por fotografía no sustituye la validación de compatibilidad por un responsable autorizado. */
export interface Producto {
  id: string;
  nombre: string;
  codigo: string;
  categoria: CategoriaProducto;
  especificaciones: string;
  precio: number;
  stock: number;
  stockMinimo: number;
  fotografiaValida: boolean;
  activo: boolean;
  origen: Origen;
}

export interface ItemCotizacion {
  productoId: string;
  cantidad: number;
  precioUnitario: number;
}

export type EstatusCotizacion = 'Borrador' | 'Enviada' | 'Aceptada' | 'Rechazada' | 'Vencida';

export interface Cotizacion {
  id: string;
  solicitudId: string;
  clienteId: string;
  items: ItemCotizacion[];
  total: number;
  margenPrevistoPct: number;
  validaInventario: boolean;
  fecha: string;
  estatus: EstatusCotizacion;
  origen: Origen;
}

export type EstatusOrden = 'Abierta' | 'En diagnóstico' | 'En ejecución' | 'Esperando refacción' | 'Concluida' | 'Facturada';

/** La orden es el expediente: cliente → equipo → (cotización) → ejecución → facturación. */
export interface OrdenTrabajo {
  id: string;
  clienteId: string;
  equipoId: string | null;
  cotizacionId: string | null;
  tipoOperacion: TipoOperacion;
  responsable: string;
  fechaApertura: string;
  fechaCierreEstimada: string;
  fechaCierreReal: string | null;
  estatus: EstatusOrden;
  origen: Origen;
}

export interface HallazgoTecnico {
  id: string;
  ordenId: string;
  descripcion: string;
  fecha: string;
  requiereTrabajoAdicional: boolean;
  origen: Origen;
}

export type EstatusTrabajoAdicional = 'Pendiente' | 'Autorizado' | 'Rechazado';

/** Ningún trabajo adicional se considera autorizado solo por recomendación de IA. */
export interface TrabajoAdicional {
  id: string;
  ordenId: string;
  descripcion: string;
  monto: number;
  estatus: EstatusTrabajoAdicional;
  origen: Origen;
}

export type TipoMovimientoInventario = 'Entrada' | 'Salida' | 'Ajuste' | 'Comprometido';

export interface MovimientoInventario {
  id: string;
  productoId: string;
  tipoMovimiento: TipoMovimientoInventario;
  cantidad: number;
  fecha: string;
  responsable: string;
  ordenId: string | null;
  origen: Origen;
}

export type EstadoMontacargas = 'Disponible' | 'Rentado' | 'En mantenimiento';

/** Flota propia de GID para renta — distinta del Equipo del cliente que entra a servicio. */
export interface MontacargasRenta {
  id: string;
  marca: string;
  modelo: string;
  serie: string;
  estado: EstadoMontacargas;
  origen: Origen;
}

export type EstatusContratoRenta = 'Activo' | 'Próximo a vencer' | 'Vencido' | 'Cerrado';

export interface ContratoRenta {
  id: string;
  clienteId: string;
  montacargasId: string;
  fechaInicio: string;
  fechaFin: string;
  montoMensual: number;
  estatus: EstatusContratoRenta;
  origen: Origen;
}

export type TipoMantenimiento = 'Preventivo' | 'Correctivo';
export type EstatusMantenimiento = 'Programado' | 'Realizado' | 'Vencido';

/** El registro digital de mantenimiento apoya el control documental pero no es certificación
 * automática de condiciones seguras ni sustituye procedimientos, inspecciones u obligaciones
 * aplicables (NOM-006-STPS-2023). */
export interface ServicioMantenimiento {
  id: string;
  equipoId: string | null;
  montacargasId: string | null;
  tipo: TipoMantenimiento;
  fechaProgramada: string;
  fechaRealizada: string | null;
  responsable: string;
  estatus: EstatusMantenimiento;
  origen: Origen;
}

export type EstatusFactura = 'Pendiente' | 'Validada' | 'Enviada' | 'Pagada' | 'Rechazada';

export interface Factura {
  id: string;
  ordenId: string | null;
  contratoRentaId: string | null;
  clienteId: string;
  importe: number;
  fechaEmision: string;
  fechaVencimiento: string;
  estatus: EstatusFactura;
  origen: Origen;
}

export type TipoCosto = 'Refacciones' | 'Mano de obra' | 'Servicios externos' | 'Traslados' | 'Costo de renta';

export interface Costo {
  id: string;
  ordenId: string | null;
  contratoRentaId: string | null;
  tipo: TipoCosto;
  monto: number;
  origen: Origen;
}

export type EstadoVersion = 'pendiente' | 'aprobada' | 'rechazada';

/** Registro versionable genérico (autorización en revisión): lo usan Órdenes y servicio técnico
 * (trabajos adicionales y cierre) y Dashboard ejecutivo (pendientes de autorización). `contratoId`
 * enlaza con el id de una Orden o Trabajo adicional cuando el borrador ya tiene un avance asociado. */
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

/** Una línea de la bitácora de actividad — "Verónica (Dirección) autorizó el trabajo X, 14:32". */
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
  leads: Lead[];
  equipos: Equipo[];
  solicitudes: Solicitud[];
  productos: Producto[];
  cotizaciones: Cotizacion[];
  ordenes: OrdenTrabajo[];
  hallazgos: HallazgoTecnico[];
  trabajosAdicionales: TrabajoAdicional[];
  movimientosInventario: MovimientoInventario[];
  montacargasRenta: MontacargasRenta[];
  contratosRenta: ContratoRenta[];
  mantenimientos: ServicioMantenimiento[];
  facturas: Factura[];
  costos: Costo[];
  versiones: Version[];
}

export const ACTOR_POR_ROL: Record<Rol, string> = {
  direccion: 'Verónica Soto (Dirección)', comercial: 'Marco (Comercial)', servicio: 'Raúl (Servicio técnico)', inventarios: 'Sofía (Inventarios)', administracion: 'Lupita (Administración y finanzas)',
};
export const INICIALES_POR_ROL: Record<Rol, string> = { direccion: 'VS', comercial: 'MC', servicio: 'RS', inventarios: 'SI', administracion: 'LA' };
