import type { Rol } from '../auth/types';
export type { Rol };

// Formas de mock.json y del store. Cada registro relevante lleva `origen`:
// 'real' (vendría de Odoo/Excel ya conectado), 'importado' (conciliado desde esas fuentes),
// 'simulado' (dato de ejemplo para esta demo) o 'declarado' (cifra que la empresa reporta de
// palabra, sin verificación — el diagnóstico no tiene ingresos, utilidad, número de activos,
// capacidad instalada ni eventos al año, así que ninguna cifra financiera ni de inventario se
// presenta como real).
export type Origen = 'real' | 'importado' | 'simulado' | 'declarado';

export type TipoClienteProavi = 'Consumidor final' | 'Empresa' | 'Gobierno';
export type EstatusCliente = 'Activo' | 'Inactivo';

export interface Cliente {
  id: string;
  nombre: string;
  tipo: TipoClienteProavi;
  ciudad: string;
  estatus: EstatusCliente;
  fechaAlta: string;
  origen: Origen;
}

export type TipoEvento = 'Congreso' | 'Expo' | 'Boda' | 'Concierto' | 'Evento corporativo';
export type EstatusOportunidad = 'Nueva' | 'Calificada' | 'En cotización' | 'Negociación' | 'Ganada' | 'Perdida';

export interface Oportunidad {
  id: string;
  clienteId: string;
  tipoEvento: TipoEvento;
  responsable: string;
  estatus: EstatusOportunidad;
  fecha: string;
  origen: Origen;
}

export type EstatusCotizacion = 'Borrador' | 'Enviada' | 'Aceptada' | 'Rechazada' | 'Vencida';
export type TipoOperacion = 'Renta' | 'Venta';

/** Renta (el equipo regresa, utilización temporal) y venta (transferencia comercial, existencias
 * y garantía) no se administran igual — cada cotización distingue el tipo de operación. */
export interface Cotizacion {
  id: string;
  oportunidadId: string;
  clienteId: string;
  tipoOperacion: TipoOperacion;
  precio: number;
  margenPrevistoPct: number;
  estatus: EstatusCotizacion;
  fecha: string;
  origen: Origen;
}

export type CategoriaActivo = 'Pantalla LED' | 'Audio' | 'CCTV' | 'Iluminación' | 'Proyección' | 'Micrófonos';
export type TipoActivo = 'Activo rentable' | 'Producto comercializable' | 'Consumible' | 'Accesorio o componente';

/** Los 10 estados exactos del activo — un equipo devuelto NO pasa a Disponible automáticamente,
 * siempre requiere inspección. */
export type EstadoActivo =
  | 'Disponible' | 'Reservado' | 'En preparación' | 'En tránsito' | 'En evento'
  | 'Pendiente de devolución' | 'En inspección' | 'En mantenimiento' | 'Fuera de servicio' | 'Baja';

export interface Activo {
  id: string;
  nombre: string;
  numeroSerie: string;
  categoria: CategoriaActivo;
  tipo: TipoActivo;
  ubicacion: string;
  estado: EstadoActivo;
  valorReferencia: number;
  origen: Origen;
}

export interface PaqueteComercial {
  id: string;
  nombre: string;
  activosIds: string[];
  origen: Origen;
}

export type EstatusEvento = 'Programado' | 'En preparación' | 'En validación' | 'En tránsito' | 'En operación' | 'En desmontaje' | 'Cerrado';

/** Evento: cliente, fechas y ubicación — el ciclo completo (solicitud → cotización → reserva →
 * confirmación → preparación → validación → salida → transporte → instalación → operación →
 * desmontaje → retorno → inspección → reintegración o mantenimiento) se sigue con este id. */
export interface Evento {
  id: string;
  clienteId: string;
  cotizacionId: string | null;
  tipoEvento: TipoEvento;
  ubicacion: string;
  fechaInicio: string;
  fechaFin: string;
  responsable: string;
  estatus: EstatusEvento;
  origen: Origen;
}

export type EstatusReserva = 'Reservado' | 'Confirmado' | 'Liberado';

export interface Reserva {
  id: string;
  eventoId: string;
  activoId: string;
  estatus: EstatusReserva;
  origen: Origen;
}

export type TipoMovimiento = 'Salida' | 'Entrada';
export type EstatusMovimiento = 'Completo' | 'Pendiente' | 'Con diferencia';

/** Cada movimiento registra: identificación del equipo, serie, cantidad, fecha y hora, evento,
 * responsable, ubicación de origen y destino, estado técnico, evidencia, autorización y
 * observaciones. */
export interface Movimiento {
  id: string;
  activoId: string;
  tipo: TipoMovimiento;
  cantidad: number;
  fechaHora: string;
  eventoId: string | null;
  responsable: string;
  ubicacionOrigen: string;
  ubicacionDestino: string;
  estadoTecnico: string;
  evidencia: boolean;
  autorizado: boolean;
  observaciones: string | null;
  estatus: EstatusMovimiento;
  origen: Origen;
}

export type EstatusDevolucion = 'Esperada' | 'Recibida' | 'Con diferencia' | 'Conciliada';

export interface Devolucion {
  id: string;
  eventoId: string;
  activoId: string;
  fechaEsperada: string;
  fechaRecibida: string | null;
  estatus: EstatusDevolucion;
  origen: Origen;
}

export type ResultadoInspeccion = 'Conforme' | 'Con daño' | 'Requiere limpieza' | 'Pendiente';

export interface Inspeccion {
  id: string;
  devolucionId: string;
  activoId: string;
  resultado: ResultadoInspeccion;
  fecha: string;
  responsable: string;
  origen: Origen;
}

export type TipoIncidencia = 'Faltante' | 'Daño' | 'Retraso' | 'Diferencia de inventario';
export type EstatusIncidencia = 'Abierta' | 'En revisión' | 'Resuelta';

export interface Incidencia {
  id: string;
  eventoId: string | null;
  activoId: string | null;
  tipo: TipoIncidencia;
  descripcion: string;
  fecha: string;
  estatus: EstatusIncidencia;
  origen: Origen;
}

export type TipoMantenimiento = 'Preventivo' | 'Correctivo';
export type EstatusMantenimiento = 'Programado' | 'En proceso' | 'Realizado';

export interface Mantenimiento {
  id: string;
  activoId: string;
  tipo: TipoMantenimiento;
  fechaProgramada: string;
  fechaRealizada: string | null;
  costo: number | null;
  estatus: EstatusMantenimiento;
  origen: Origen;
}

export type TipoIngreso = 'Renta' | 'Venta';

export interface Ingreso {
  id: string;
  eventoId: string | null;
  clienteId: string;
  tipo: TipoIngreso;
  monto: number;
  fecha: string;
  origen: Origen;
}

export type TipoCostoEvento = 'Transporte' | 'Mano de obra' | 'Consumibles' | 'Mantenimiento asociado';

export interface CostoEvento {
  id: string;
  eventoId: string;
  tipo: TipoCostoEvento;
  monto: number;
  origen: Origen;
}

export type EstadoVersion = 'pendiente' | 'aprobada' | 'rechazada';

/** Registro versionable genérico (autorización/decisión en revisión): lo usan Gestión de eventos
 * (validación y confirmación) y Control de devoluciones (aprobaciones). Bajas de activos y
 * ajustes de inventario también se documentan aquí — ninguno lo decide la IA por su cuenta.
 * `contratoId` enlaza con el id de un Evento, Activo o Devolución. */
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

/** Una línea de la bitácora de actividad — "Dirección autorizó la baja del activo X, 14:32". */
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
  oportunidades: Oportunidad[];
  cotizaciones: Cotizacion[];
  activos: Activo[];
  paquetes: PaqueteComercial[];
  eventos: Evento[];
  reservas: Reserva[];
  movimientos: Movimiento[];
  devoluciones: Devolucion[];
  inspecciones: Inspeccion[];
  incidencias: Incidencia[];
  mantenimientos: Mantenimiento[];
  ingresos: Ingreso[];
  costosEvento: CostoEvento[];
  versiones: Version[];
}

export const ACTOR_POR_ROL: Record<Rol, string> = {
  direccion: 'Grecia Guevara (Dirección)', comercial: 'Comercial', almacen: 'Almacén e inventario', operaciones: 'Operaciones', tecnicos: 'Técnicos', administracion: 'Administración',
};
export const INICIALES_POR_ROL: Record<Rol, string> = { direccion: 'GG', comercial: 'CO', almacen: 'AI', operaciones: 'OP', tecnicos: 'TE', administracion: 'AD' };
