import type { Rol } from '../auth/types';
export type { Rol };

// Formas de mock.json y del store. Todo registro lleva `origen: 'mock'` — un campo interno, no
// visible en la UI, que permite hacer swap a API sin confundir estos datos con datos reales. No
// se muestran etiquetas de "dato de ejemplo" en dashboards, tablas ni tarjetas: las vistas se
// pueblan con datos completos y creíbles.
export type Origen = 'mock';

export type Sector = 'Automotriz' | 'Médico' | 'Industrial';
export type TipoCliente = 'Tier 1 automotriz' | 'Distribuidor médico' | 'Tier 1 industrial';
export type EstatusCliente = 'Activo' | 'Inactivo';

export interface Cliente {
  id: string;
  nombre: string;
  tipo: TipoCliente;
  sector: Sector;
  ciudad: string;
  estatus: EstatusCliente;
  fechaAlta: string;
  origen: Origen;
}

export interface ProductoPieza {
  id: string;
  codigo: string;
  nombre: string;
  sector: Sector;
  moldeId: string;
  piezasPorHora: number;
  origen: Origen;
}

export type EstatusMolde = 'Operativo' | 'En mantenimiento' | 'Fuera de servicio';

export interface MoldeHerramental {
  id: string;
  codigo: string;
  nombre: string;
  estatus: EstatusMolde;
  origen: Origen;
}

export type EstatusMaquina = 'Operativa' | 'En mantenimiento' | 'Detenida';

export interface Maquina {
  id: string;
  nombre: string;
  turnoCapacidadHoras: number;
  estatus: EstatusMaquina;
  utilizacionPct: number;
  origen: Origen;
}

export type TipoMaterial = 'Resina' | 'Pigmento' | 'Aditivo' | 'Empaque';

export interface Material {
  id: string;
  nombre: string;
  tipo: TipoMaterial;
  unidad: string;
  existencia: number;
  comprometido: number;
  faltanteProyectado: number;
  origen: Origen;
}

export type TipoRestriccion = 'Material' | 'Capacidad' | 'Personal' | 'Técnica';

export interface Restriccion {
  id: string;
  descripcion: string;
  tipo: TipoRestriccion;
  activa: boolean;
  origen: Origen;
}

/** Pedido de cliente — punto de entrada del flujo productivo. */
export type PrioridadPedido = 'Alta' | 'Media' | 'Baja';
export type EstatusPedido = 'Activo' | 'Cerrado';

export interface Pedido {
  id: string;
  clienteId: string;
  piezaId: string;
  cantidad: number;
  fechaSolicitud: string;
  fechaCompromiso: string;
  prioridad: PrioridadPedido;
  estatus: EstatusPedido;
  origen: Origen;
}

export interface RequerimientoProduccion {
  id: string;
  pedidoId: string;
  descripcion: string;
  completo: boolean;
  fecha: string;
  origen: Origen;
}

/** Escenario de planeación — comparable entre sí, nunca ejecuta cambios por sí solo. */
export type TipoEscenario = 'Base' | 'Alternativa';

export interface Escenario {
  id: string;
  nombre: string;
  tipo: TipoEscenario;
  cumplimientoPct: number;
  horasExtra: number;
  cambiosNoProgramados: number;
  costoEstimado: number;
  utilizacionPct: number;
  origen: Origen;
}

/** Orden de producción — el programa autorizado se mueve por estas etapas; la simulación nunca
 * cambia el programa directamente, solo una persona autorizada avanza una orden real. */
export type EstadoOrdenProduccion = 'Planeada' | 'En producción' | 'En inspección de calidad' | 'Entregada';

export interface OrdenProduccion {
  id: string;
  pedidoId: string;
  maquinaId: string;
  moldeId: string;
  piezaId: string;
  cantidad: number;
  fechaInicio: string;
  fechaEntregaEstimada: string;
  fechaEntregaReal: string | null;
  estado: EstadoOrdenProduccion;
  origen: Origen;
}

export type TipoCompra = 'Normal' | 'Urgente';
export type EstadoCompra = 'Solicitada' | 'Autorizada' | 'Pedida' | 'Recibida';

export interface Proveedor {
  id: string;
  nombre: string;
  materialPrincipal: string;
  confiabilidadPct: number;
  tiempoEntregaDias: number;
  origen: Origen;
}

export interface Compra {
  id: string;
  materialId: string;
  proveedorId: string;
  tipo: TipoCompra;
  cantidad: number;
  fechaSolicitud: string;
  estado: EstadoCompra;
  origen: Origen;
}

export interface LoteCalidad {
  id: string;
  ordenId: string;
  piezaId: string;
  cantidadProducida: number;
  conformes: number;
  rechazados: number;
  fecha: string;
  origen: Origen;
}

export type TipoCausaScrap = 'Rechupe' | 'Flash' | 'Quemadura' | 'Alabeo' | 'Contaminación' | 'Corto de llenado';

export interface CausaScrap {
  id: string;
  loteId: string;
  causa: TipoCausaScrap;
  cantidad: number;
  origen: Origen;
}

export type TipoIncidencia = 'Paro no programado' | 'Cambio urgente' | 'Falla de molde';

export interface Incidencia {
  id: string;
  maquinaId: string;
  descripcion: string;
  tipo: TipoIncidencia;
  fecha: string;
  resuelta: boolean;
  origen: Origen;
}

export type TipoCosto = 'Materiales' | 'Mano de obra' | 'Operación' | 'Extraordinario';

export interface Costo {
  id: string;
  ordenId: string;
  tipo: TipoCosto;
  presupuestado: number;
  real: number;
  origen: Origen;
}

/** Cotizador industrial — borradores sujetos a revisión comercial y técnica. */
export type EstadoCotizacion = 'Borrador' | 'En revisión' | 'Autorizada' | 'Enviada' | 'Ganada' | 'Perdida';

export interface Cotizacion {
  id: string;
  clienteId: string;
  piezaId: string;
  cantidad: number;
  monto: number;
  estado: EstadoCotizacion;
  fecha: string;
  origen: Origen;
}

/** Escenario de inversión (cuarto limpio) — comparación, no un beneficio ya demostrado. */
export interface EscenarioInversion {
  id: string;
  nombre: string;
  inversionInicial: number;
  adecuacion: number;
  operacionMantenimientoAnual: number;
  capacidadAdicionalPct: number;
  margenEsperadoPct: number;
  periodoRecuperacionMeses: number;
  riesgos: string[];
  origen: Origen;
}

export type EstadoVersion = 'pendiente' | 'aprobada' | 'rechazada';

/** Registro versionable genérico (autorización/decisión en revisión): lo usa Planeador
 * inteligente (aprobación de programa), Clientes y cotizaciones (revisión comercial/técnica) y
 * Costos y rentabilidad (escenarios de inversión). `contratoId` enlaza con el id del registro. */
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

/** Una línea de la bitácora de actividad — "Producción autorizó el programa X, 14:32". */
export interface BitacoraEntry {
  id: string;
  fecha: string;
  autor: string;
  rol: Rol;
  mensaje: string;
}

export interface SerieMensual {
  mes: string;
  scrapPct: number;
  horasExtra: number;
  cumplimientoPct: number;
  cambiosNoProgramados: number;
  inventarioDias: number;
  margenPct: number;
  ventasActual: number;
  ventasAnioAnterior: number;
}

export interface MockData {
  meta: { generado_en: string; fuentes: string[]; cobranzaPromedioDias: number };
  clientes: Cliente[];
  piezas: ProductoPieza[];
  moldes: MoldeHerramental[];
  maquinas: Maquina[];
  materiales: Material[];
  restricciones: Restriccion[];
  pedidos: Pedido[];
  requerimientos: RequerimientoProduccion[];
  escenarios: Escenario[];
  ordenes: OrdenProduccion[];
  proveedores: Proveedor[];
  compras: Compra[];
  lotesCalidad: LoteCalidad[];
  causasScrap: CausaScrap[];
  incidencias: Incidencia[];
  costos: Costo[];
  cotizaciones: Cotizacion[];
  inversiones: EscenarioInversion[];
  serieMensual: SerieMensual[];
  versiones: Version[];
}

export const ACTOR_POR_ROL: Record<Rol, string> = {
  direccion: 'Dirección General', produccion: 'Producción', operaciones: 'Operaciones', compras: 'Compras y almacén', ventas: 'Ventas', finanzas: 'Finanzas', calidad: 'Calidad', tecnologia: 'Tecnología',
};
export const INICIALES_POR_ROL: Record<Rol, string> = { direccion: 'DG', produccion: 'PR', operaciones: 'OP', compras: 'CA', ventas: 'VE', finanzas: 'FI', calidad: 'CL', tecnologia: 'TE' };
