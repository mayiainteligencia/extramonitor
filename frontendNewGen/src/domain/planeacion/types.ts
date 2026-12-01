import type { Rol } from '../auth/types';
export type { Rol };

// Formas de mock.json y del store. Cada registro relevante lleva `origen`:
// 'real' (vendría de CRM/ERP ya conectado), 'importado' (cargado desde Excel/Aspel)
// o 'simulado' (dato de ejemplo para esta demo — no es una cifra real de CAE).
export type Origen = 'real' | 'importado' | 'simulado';

export type ModeloNegocio = 'B2C' | 'B2B' | 'B2B2C';

export interface Contacto {
  nombre: string;
  puesto: string | null;
  telefono: string;
  email: string;
  empresaId?: string;
}

export interface Empresa {
  id: string;
  nombre: string;
  sector: string;
  tamano: string; // "1-50", "51-200", "201+"
  ciudad: string;
  modelo: ModeloNegocio;
  origen: Origen;
}

export type EtapaProspecto = 'Captación' | 'Calificación' | 'Diagnóstico' | 'Propuesta' | 'Contratación';

export interface Prospecto {
  id: string;
  nombre: string;
  empresaId: string | null;
  canal: string; // "Referido", "Web", "Llamada fría", "Evento"
  etapa: EtapaProspecto;
  valorEstimado: number;
  responsable: string;
  fechaAlta: string;
  modelo: ModeloNegocio;
  origen: Origen;
}

export type EstatusCliente = 'Activo' | 'Inactivo';

export interface Cliente {
  id: string;
  nombre: string;
  empresaId: string | null;
  modelo: ModeloNegocio;
  estatus: EstatusCliente;
  fechaAlta: string;
  origen: Origen;
}

export interface Programa {
  id: string;
  nombre: string;
  nivel: string;
  modalidad: 'Presencial' | 'Online' | 'Híbrido';
  duracionSemanas: number;
  costoVariablePorAlumno: number;
}

export interface Plan {
  id: string;
  nombre: string;
  horas: number;
  precio: number;
  vigenciaMeses: number;
}

export type EstatusContrato = 'Vigente' | 'Por vencer' | 'Vencido' | 'Cancelado';

export interface Contrato {
  id: string;
  clienteId: string;
  programaId: string | null;
  planId: string;
  modelo: ModeloNegocio;
  fechaInicio: string;
  fechaFin: string;
  valorTotal: number;
  estatus: EstatusContrato;
  origen: Origen;
}

export type EstatusParticipante = 'Activo' | 'Egresado' | 'Baja';

export interface Participante {
  id: string;
  nombre: string;
  clienteId: string | null;
  programaId: string;
  grupoId: string | null;
  nivel: string;
  estatus: EstatusParticipante;
  asistenciaPct: number;
  origen: Origen;
}

export interface Instructor {
  id: string;
  nombre: string;
  especialidad: string;
  certificacion: string;
}

export interface Grupo {
  id: string;
  nombre: string;
  programaId: string;
  instructorId: string;
  horario: string;
  cupo: number;
  inscritos: number;
}

export type EstatusSesion = 'Programada' | 'Impartida' | 'Cancelada';

export interface Sesion {
  id: string;
  grupoId: string;
  fecha: string;
  hora: string;
  tema: string;
  estatus: EstatusSesion;
  horasImpartidas: number;
}

export interface Evaluacion {
  id: string;
  participanteId: string;
  tipo: 'Diagnóstico' | 'Parcial' | 'Final';
  fecha: string;
  calificacion: number;
  nivelAlcanzado: string;
}

export type EstatusFactura = 'Pagada' | 'Pendiente' | 'Vencida';

export interface Factura {
  id: string;
  folio: string;
  clienteId: string;
  contratoId: string | null;
  fecha: string;
  fechaVencimiento: string;
  monto: number;
  estatus: EstatusFactura;
  origen: Origen;
}

export interface Pago {
  id: string;
  facturaId: string;
  fecha: string;
  monto: number;
  metodo: 'Transferencia' | 'Tarjeta' | 'Efectivo';
}

export type EstatusRenovacion = 'Próxima' | 'En gestión' | 'Renovada' | 'Perdida';

export interface Renovacion {
  id: string;
  contratoId: string;
  clienteId: string;
  fechaVencimiento: string;
  estatus: EstatusRenovacion;
  responsable: string;
  probabilidad: number;
}

export interface Sector {
  nombre: string;
  empresas: number;
  conversionPct: number;
}

export interface CuentaObjetivo {
  nombre: string;
  sector: string;
  potencial: number;
  etapa: EtapaProspecto;
}

export type EstadoVersion = 'pendiente' | 'aprobada' | 'rechazada';

/** Registro versionable genérico (cotización/propuesta/aprobación): lo usan Ejecutiva, CRM y Contratos. */
export interface Version {
  id: string;
  origen: Origen;
  /** A qué se refiere la propuesta: un prospecto/cliente o un contrato. */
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
  /** Monto que propone la versión (cotización, descuento, ajuste de plan) — pinta la línea de tiempo. */
  delta_inversion?: number;
  restaurada_de?: string;
}

/** Una línea de la bitácora de actividad — "Diego (Comercial) movió Grupo ABC a Propuesta, 14:32". */
export interface BitacoraEntry {
  id: string;
  fecha: string;
  autor: string;
  rol: Rol;
  mensaje: string;
}

export interface MockData {
  meta: { generado_en: string; fuentes: string[] };
  empresas: Empresa[];
  contactos: Contacto[];
  prospectos: Prospecto[];
  clientes: Cliente[];
  contratos: Contrato[];
  programas: Programa[];
  planes: Plan[];
  participantes: Participante[];
  grupos: Grupo[];
  instructores: Instructor[];
  sesiones: Sesion[];
  evaluaciones: Evaluacion[];
  facturas: Factura[];
  pagos: Pago[];
  renovaciones: Renovacion[];
  versiones: Version[];
  sectores: Sector[];
  cuentasObjetivo: CuentaObjetivo[];
}

export const ACTOR_POR_ROL: Record<Rol, string> = {
  direccion: 'Fernanda (Dirección)', comercial: 'Diego (Comercial)', academica: 'Paola (Académica)', finanzas: 'Héctor (Finanzas)',
};
export const INICIALES_POR_ROL: Record<Rol, string> = { direccion: 'FD', comercial: 'DC', academica: 'PA', finanzas: 'HF' };
