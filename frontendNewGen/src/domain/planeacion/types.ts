import type { Rol } from '../auth/types';
export type { Rol };

// Formas de mock.json y del store. Cada registro relevante lleva `origen`:
// 'real' (vendría de SAP Business One/COI/NOI ya conectado), 'importado' (conciliado desde esas
// fuentes), 'simulado' (dato de ejemplo para esta demo) o 'declarado' (cifra o fecha que la
// empresa reporta de palabra, sin verificación — p.ej. la revisión con el cliente piloto del 8 de
// diciembre de 2026 — nunca se trata como dato real ni como algo ya ejecutado).
export type Origen = 'real' | 'importado' | 'simulado' | 'declarado';

export type TipoClienteMunseg = 'Empresa' | 'Distribuidor';
export type EstatusCliente = 'Activo' | 'Inactivo';

export interface Cliente {
  id: string;
  nombre: string;
  tipo: TipoClienteMunseg;
  ciudad: string;
  estatus: EstatusCliente;
  fechaAlta: string;
  origen: Origen;
}

/** Los 11 estados exactos del recorrido del pedido — no se abrevian ni se sustituyen. */
export type EstadoPedido =
  | 'Recibido' | 'En validación' | 'Confirmado' | 'Pendiente de inventario' | 'En preparación'
  | 'Listo para despacho' | 'En tránsito' | 'Entregado' | 'Entrega parcial' | 'En incidencia' | 'Cerrado';

export type TipoPedido = 'Convencional' | 'Proyecto especial';

/** Pedido: distingue fecha prometida (compromiso comercial vigente) de fecha estimada (cálculo
 * operativo) — la plataforma nunca modifica la fecha prometida automáticamente; los cambios se
 * autorizan y documentan en el historial (ver Version). */
export interface Pedido {
  id: string;
  clienteId: string;
  tipo: TipoPedido;
  fechaRecibido: string;
  fechaPrometida: string;
  fechaEstimada: string;
  responsable: string;
  estado: EstadoPedido;
  origen: Origen;
}

export interface Partida {
  id: string;
  pedidoId: string;
  productoId: string;
  cantidad: number;
  origen: Origen;
}

export type CategoriaEPP = 'Protección de cabeza' | 'Protección respiratoria' | 'Protección de manos' | 'Protección de pies' | 'Protección de caídas' | 'Ropa de trabajo';

/** El asistente puede recuperar fichas técnicas autorizadas, pero no sustituye la determinación
 * profesional del equipo requerido frente a riesgos laborales; no se afirma cumplimiento de
 * NOM-017-STPS-2024 ni ninguna certificación. */
export interface Producto {
  id: string;
  nombre: string;
  codigo: string;
  categoria: CategoriaEPP;
  precio: number;
  stock: number;
  stockMinimo: number;
  critico: boolean;
  origen: Origen;
}

export interface Proveedor {
  id: string;
  nombre: string;
  productos: string[];
  tiempoEntregaDias: number;
  origen: Origen;
}

export type EstatusOrdenCompra = 'Solicitada' | 'Confirmada' | 'Recibida' | 'Retrasada';

export interface OrdenCompra {
  id: string;
  productoId: string;
  proveedorId: string;
  cantidad: number;
  fechaSolicitud: string;
  fechaEntregaEstimada: string;
  fechaEntregaReal: string | null;
  estatus: EstatusOrdenCompra;
  origen: Origen;
}

export interface InventarioComprometido {
  id: string;
  productoId: string;
  pedidoId: string;
  cantidad: number;
  origen: Origen;
}

export type EstatusEntrega = 'Programada' | 'Completa' | 'Parcial' | 'Confirmada';

export interface Entrega {
  id: string;
  pedidoId: string;
  fecha: string;
  estatus: EstatusEntrega;
  cantidadEntregada: number;
  cantidadTotal: number;
  origen: Origen;
}

export type TipoIncidencia = 'Transporte' | 'Faltante de inventario' | 'Documentación' | 'Destino incompleto' | 'Recepción de proveedor';
export type EstatusIncidencia = 'Abierta' | 'En acción' | 'Resuelta';

export interface Incidencia {
  id: string;
  pedidoId: string;
  tipo: TipoIncidencia;
  descripcion: string;
  fecha: string;
  estatus: EstatusIncidencia;
  costoRegistrado: number | null;
  origen: Origen;
}

export type EstatusAccion = 'Pendiente' | 'En proceso' | 'Completada';

export interface Accion {
  id: string;
  incidenciaId: string;
  descripcion: string;
  responsable: string;
  fecha: string;
  estatus: EstatusAccion;
  origen: Origen;
}

export type EstatusFactura = 'Pendiente' | 'Validada' | 'Enviada' | 'Pagada' | 'Rechazada';

export interface Factura {
  id: string;
  pedidoId: string;
  clienteId: string;
  importe: number;
  fechaEmision: string;
  fechaVencimiento: string;
  estatus: EstatusFactura;
  origen: Origen;
}

export type TipoCosto = 'Flete' | 'Maniobras' | 'Entrega extraordinaria' | 'Reprogramación' | 'Almacenaje';

export interface CostoLogistico {
  id: string;
  pedidoId: string;
  tipo: TipoCosto;
  monto: number;
  origen: Origen;
}

export type EstadoVersion = 'pendiente' | 'aprobada' | 'rechazada';

/** Registro versionable genérico (decisión/autorización en revisión): lo usa Inteligencia
 * anticipativa (decisión humana y acciones) y Dashboard ejecutivo. `contratoId` enlaza con el id
 * de un Pedido o Incidencia cuando el borrador ya tiene un avance asociado. */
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

/** Una línea de la bitácora de actividad — "Margarita (Dirección) autorizó el cambio X, 14:32". */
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
  pedidos: Pedido[];
  partidas: Partida[];
  productos: Producto[];
  proveedores: Proveedor[];
  ordenesCompra: OrdenCompra[];
  inventarioComprometido: InventarioComprometido[];
  entregas: Entrega[];
  incidencias: Incidencia[];
  acciones: Accion[];
  facturas: Factura[];
  costosLogisticos: CostoLogistico[];
  versiones: Version[];
}

export const ACTOR_POR_ROL: Record<Rol, string> = {
  direccion: 'Margarita Mendiola (Dirección)', comercial: 'Marco (Comercial)', almacen: 'Sofía (Almacén y compras)', logistica: 'Raúl (Logística)', administracion: 'Lupita (Administración y finanzas)',
};
export const INICIALES_POR_ROL: Record<Rol, string> = { direccion: 'MM', comercial: 'MC', almacen: 'SA', logistica: 'RL', administracion: 'LA' };
