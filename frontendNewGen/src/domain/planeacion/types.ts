import type { Rol } from '../auth/types';
export type { Rol };

// Formas de mock.json y del store. Cada registro relevante lleva `origen`:
// 'real' (vendría de Arenia/Excel ya conectado), 'importado' (cargado desde Arenia u hojas de cálculo)
// o 'simulado' (dato de ejemplo para esta demo — no es una cifra real de Bisa's).
export type Origen = 'real' | 'importado' | 'simulado';

export type Segmento = 'Parejas' | 'Familias' | 'Grupos' | 'Empresas' | 'Clientes recurrentes' | 'Viajeros con requerimientos particulares';

export interface Canal {
  nombre: string;
  prospectosGenerados: number;
  costoTotal: number;
}

export interface Campana {
  id: string;
  nombre: string;
  canal: string;
  inversion: number;
  prospectosGenerados: number;
  fechaInicio: string;
  fechaFin: string;
}

export interface Contacto {
  nombre: string;
  telefono: string;
  email: string;
  clienteId?: string;
}

export type EstatusCliente = 'Activo' | 'Inactivo';

export interface Cliente {
  id: string;
  nombre: string;
  segmento: Segmento;
  estatus: EstatusCliente;
  fechaAlta: string;
  origen: Origen;
}

export interface Preferencia {
  clienteId: string;
  tipoViaje: string; // "Playa", "Aventura", "Cultural", "Lujo", "Negocios"...
  presupuestoAprox: number;
  destinosInteres: string[];
  notas: string;
}

export type EtapaProspecto = 'Atracción' | 'Contacto' | 'Identificación de necesidades' | 'Diseño del viaje' | 'Propuesta' | 'Seguimiento' | 'Confirmación';

export interface Prospecto {
  id: string;
  nombre: string;
  segmento: Segmento;
  canal: string;
  campanaId: string | null;
  etapa: EtapaProspecto;
  valorEstimado: number;
  responsable: string;
  fechaAlta: string;
  origen: Origen;
}

export type TipoResultado = 'Venta' | 'Pérdida';

export interface Resultado {
  id: string;
  prospectoId: string;
  tipo: TipoResultado;
  motivo: string | null;
  satisfaccion: number | null; // 1–5, solo cuando hubo venta y viaje concluido
  fecha: string;
}

export type EstatusReserva = 'Confirmada' | 'Por confirmar' | 'Cancelada' | 'Completada';

export interface Reserva {
  id: string;
  clienteId: string;
  segmento: Segmento;
  destinos: string[];
  fechaSalida: string;
  fechaRegreso: string;
  /** Lo que paga el cliente — no confundir con el ingreso neto de la agencia. */
  valorTotal: number;
  /** Comisión/honorario/margen que efectivamente se queda la agencia. */
  ingresoNeto: number;
  anticipoPagado: number;
  estatus: EstatusReserva;
  origen: Origen;
}

export type TipoServicio = 'Hospedaje' | 'Transporte' | 'Tour' | 'Seguro' | 'Otro';

export interface Proveedor {
  id: string;
  nombre: string;
  tipo: TipoServicio;
  ciudad: string;
  calificacion: number; // 1–5
}

export type EstatusServicio = 'Confirmado' | 'Pendiente' | 'Cancelado';

export interface Servicio {
  id: string;
  reservaId: string;
  proveedorId: string;
  tipo: TipoServicio;
  fechaInicio: string;
  fechaFin: string;
  /** Lo que se le paga al proveedor — costo, no ingreso de la agencia. */
  costo: number;
  estatus: EstatusServicio;
  condiciones: string;
}

export type EstatusPago = 'Pagado' | 'Pendiente';

export interface PagoProveedor {
  id: string;
  servicioId: string;
  proveedorId: string;
  fecha: string;
  monto: number;
  estatus: EstatusPago;
}

export type EstadoVersion = 'pendiente' | 'aprobada' | 'rechazada';

/** Registro versionable genérico (cotización/propuesta): lo usan Ejecutiva, CRM y Experiencias.
 * `contratoId` aquí enlaza con el id de una Reserva cuando la cotización ya tiene viaje asociado. */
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
  /** Valor total propuesto al cliente (no el ingreso neto) — pinta la línea de tiempo. */
  delta_inversion?: number;
  restaurada_de?: string;
}

/** Una línea de la bitácora de actividad — "Marisol (Dirección) aprobó la cotización X, 14:32". */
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
  preferencias: Preferencia[];
  prospectos: Prospecto[];
  resultados: Resultado[];
  reservas: Reserva[];
  proveedores: Proveedor[];
  servicios: Servicio[];
  pagosProveedor: PagoProveedor[];
  versiones: Version[];
  canales: Canal[];
  campanas: Campana[];
}

export const ACTOR_POR_ROL: Record<Rol, string> = {
  direccion: 'Marisol (Dirección)', asesor: 'Diego (Asesor comercial)', administracion: 'Héctor (Administración)',
};
export const INICIALES_POR_ROL: Record<Rol, string> = { direccion: 'MD', asesor: 'DA', administracion: 'HA' };
