import type { Rol } from '../auth/types';
export type { Rol };

// Formas de mock.json y del store. Cada registro relevante lleva `origen`:
// 'real' (vendría de CRM/contabilidad/inventarios ya conectado), 'importado' (conciliado desde
// esas fuentes), 'simulado' (dato de ejemplo para esta demo) o 'declarado' (cifra que la empresa
// reporta de palabra, sin verificación — nunca se trata como dato real). El diagnóstico no
// confirma ingresos, volumen de servicios, márgenes ni ROI: ninguna cifra financiera se presenta
// como real en esta demo.
export type Origen = 'real' | 'importado' | 'simulado' | 'declarado';

export type TipoOperacion =
  | 'Venta de refacciones'
  | 'Venta de llantas'
  | 'Prensado de llantas'
  | 'Venta de montacargas'
  | 'Renta'
  | 'Mantenimiento preventivo'
  | 'Mantenimiento correctivo';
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

export type CategoriaProducto = 'Refacción' | 'Llanta' | 'Equipo';
export type PrefijoSKU = 'FIL' | 'GAS' | 'ENC' | 'ELE' | 'MOT' | 'TRA' | 'HID' | 'FRE' | 'ROD' | 'SEG' | 'LLA' | 'MON' | 'GEN';
export type UnidadMedida = 'PZA' | 'JGO' | 'KIT' | 'LT' | 'MT' | 'UNIDAD';
export type EstatusInventarioExcel = 'OK' | 'REORDENAR' | 'SIN EXISTENCIA';
export type EstatusPedidoSeguimiento = 'Cotización' | 'Confirmado' | 'En espera de proveedor' | 'Listo para entrega' | 'Entregado' | 'Facturado' | 'Cancelado';

export interface FamiliaPrefijo {
  prefijo: PrefijoSKU;
  categoria: string;
  zona: string;
}

export interface ReglaEstatusPedido {
  estatus: EstatusPedidoSeguimiento;
  apartaStock: boolean;
}

export interface ParametrosNegocio {
  margenVentaPct: number;
  ivaPct: number;
  tipoCambioUsd: number;
  familiasPrefijo: FamiliaPrefijo[];
  reglasEstatusPedido: ReglaEstatusPedido[];
}

/** Catálogo visual: refacciones, llantas y montacargas con fotografía, código y especificaciones — la
 * identificación por fotografía no sustituye la validación de compatibilidad por un responsable autorizado. */
export interface Producto {
  id: string;
  nombre: string;
  codigo: string;
  prefijo: PrefijoSKU;
  familia: string;
  categoria: CategoriaProducto;
  referenciaParte: string;
  aplicacionTecnica: string;
  especificaciones: string;
  ubicacion: string;
  unidad: UnidadMedida;
  existenciaInicial: number;
  entradas: number;
  salidas: number;
  stock: number;
  apartadoPedidos: number;
  disponible: number;
  stockMinimo: number;
  estatusExcel: EstatusInventarioExcel;
  costoUnitario: number;
  costoUsd: number | null;
  precio: number;
  precioConIva: number;
  valorInventarioCosto: number;
  fotografiaValida: boolean;
  activo: boolean;
  origen: Origen;
}

export interface PedidoSeguimiento {
  id: string;
  folio: string;
  fechaPedido: string;
  clienteId: string;
  contacto: string;
  telefonoCorreo: string;
  tipoVenta: TipoOperacion;
  productoId: string;
  requerimiento: string;
  cantidad: number;
  surtimiento: 'Surtir de stock' | 'Pedir a proveedor';
  proveedor: string;
  fechaLlegadaProveedor: string | null;
  precioListaSinIva: number;
  precioPactadoSinIva: number;
  subtotal: number;
  iva: number;
  total: number;
  anticipo: number;
  saldo: number;
  fechaCompromiso: string;
  estatus: EstatusPedidoSeguimiento;
  apartaStock: boolean;
  facturaId: string | null;
  observaciones: string;
  origen: Origen;
}

export interface TarifaRentaModelo {
  id: string;
  modelo: string;
  capacidadLb: string;
  combustible: string;
  tarifaDia: number;
  tarifaSemana: number;
  tarifaMes: number;
}

export interface TarifaPrensadoLlanta {
  id: string;
  medida: string;
  tipoLlanta: string;
  precioSinIva: number;
  notas: string;
}

export interface ItemCotizacion {
  productoId: string;
  cantidad: number;
  precioUnitario: number;
}

export type EstatusCotizacion = 'Borrador' | 'Enviada' | 'Aceptada' | 'Rechazada' | 'Vencida';

export interface Cotizacion {
  id: string;
  /** null cuando el borrador nace del cotizador visual, sin solicitud previa. */
  solicitudId: string | null;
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
  folioVale: string;
  productoId: string;
  tipoMovimiento: TipoMovimientoInventario;
  cantidad: number;
  fecha: string;
  referencia: string;
  contraparte: string;
  responsable: string;
  entregadoPor: string;
  recibidoPor: string;
  ordenId: string | null;
  existenciaResultante: number;
  notas: string;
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
  parametros: ParametrosNegocio;
  clientes: Cliente[];
  leads: Lead[];
  equipos: Equipo[];
  solicitudes: Solicitud[];
  productos: Producto[];
  cotizaciones: Cotizacion[];
  pedidosSeguimiento: PedidoSeguimiento[];
  ordenes: OrdenTrabajo[];
  hallazgos: HallazgoTecnico[];
  trabajosAdicionales: TrabajoAdicional[];
  movimientosInventario: MovimientoInventario[];
  montacargasRenta: MontacargasRenta[];
  contratosRenta: ContratoRenta[];
  mantenimientos: ServicioMantenimiento[];
  tarifarioRenta: TarifaRentaModelo[];
  tarifarioPrensado: TarifaPrensadoLlanta[];
  facturas: Factura[];
  costos: Costo[];
  versiones: Version[];
}

export const ACTOR_POR_ROL: Record<Rol, string> = {
  direccion: 'Alejandro Méndez (Dirección)',
  comercial: 'Marco Ríos (Comercial)',
  servicio: 'Raúl Salazar (Servicio técnico)',
  inventarios: 'Sofía Navarro (Inventarios)',
  administracion: 'Lucía Paredes (Administración y finanzas)',
};
export const INICIALES_POR_ROL: Record<Rol, string> = { direccion: 'AM', comercial: 'MR', servicio: 'RS', inventarios: 'SN', administracion: 'LP' };
