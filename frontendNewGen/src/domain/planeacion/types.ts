import type { Rol } from '../auth/types';
export type { Rol };

// Formas de mock.json y del store. Cada registro relevante lleva `origen`:
// 'real' (vendría de SGI/Auditor Legajo/Odoo/CONTPAQi ya conectado), 'importado'
// (conciliado desde esos sistemas) o 'simulado' (dato de ejemplo para esta demo —
// nunca un cliente, expediente ni colaborador real). El SGI nacional sigue siendo
// el sistema oficial de horas; esta plataforma lo complementa, no lo sustituye.
export type Origen = 'real' | 'importado' | 'simulado';

/** Única fuente de los estados técnicos — todo lo demás (rubros, actividades) los reusa. */
export type EstadoTecnico = 'Pendiente' | 'En proceso' | 'Preparado' | 'En revisión' | 'Observado' | 'Revisado' | 'Supervisado' | 'Cerrado';

export type TipoServicio = 'Auditoría financiera' | 'Revisión fiscal' | 'Consultoría' | 'Dictamen';
export type EstatusCliente = 'Activo' | 'Inactivo';

/** Clientes solo por clave interna o nombre ficticio — nunca un cliente real. */
export interface Cliente {
  id: string; // clave interna, p. ej. "CLI-014"
  nombre: string; // ficticio
  sector: string;
  ciudad: string;
  estatus: EstatusCliente;
  origen: Origen;
}

export type EstatusEncargo = 'Activo' | 'Concluido';

export interface Encargo {
  id: string;
  clienteId: string;
  tipoServicio: TipoServicio;
  periodo: string; // "Ejercicio 2025"
  socioId: string;
  supervisorId: string;
  fechaInicio: string;
  fechaCompromiso: string;
  fechaReal: string | null;
  estatus: EstatusEncargo;
  origen: Origen;
}

export interface Equipo {
  id: string;
  nombre: string;
  supervisorId: string;
}

export interface Colaborador {
  id: string;
  nombre: string; // ficticio
  rol: Rol;
  equipoId: string;
  horasDisponiblesSemana: number;
}

export interface Rubro {
  id: string;
  encargoId: string;
  nombre: string; // "Caja y bancos", "Cuentas por cobrar"...
  responsableId: string;
  estadoTecnico: EstadoTecnico;
  horasPresupuestadas: number;
  horasRegistradas: number;
  fechaCompromiso: string;
  fechaReal: string | null;
  origen: Origen;
}

export interface Indice {
  id: string;
  rubroId: string;
  nombre: string; // subíndice del rubro
  estadoTecnico: EstadoTecnico;
}

export interface Actividad {
  id: string;
  rubroId: string;
  indiceId: string | null;
  descripcion: string;
  responsableId: string;
  fecha: string;
  horas: number;
  estadoTecnico: EstadoTecnico;
  origen: Origen;
}

export interface RegistroHoras {
  id: string;
  colaboradorId: string;
  actividadId: string;
  fecha: string;
  horas: number;
  origen: Origen;
}

export type EstatusObservacion = 'Pendiente' | 'Atendida';

export interface Observacion {
  id: string;
  rubroId: string;
  descripcion: string;
  autorId: string;
  fecha: string;
  estatus: EstatusObservacion;
}

export type ResultadoRevision = 'Aprobado' | 'Con observaciones';

export interface Revision {
  id: string;
  rubroId: string;
  revisorId: string;
  fecha: string;
  resultado: ResultadoRevision;
}

export interface Supervision {
  id: string;
  rubroId: string;
  supervisorId: string;
  fecha: string;
  resultado: ResultadoRevision;
}

export type EstadoVersion = 'pendiente' | 'aprobada' | 'rechazada';

/** Registro versionable genérico (versión de papel de trabajo / aprobación): lo usan Ejecutiva y Calidad y trazabilidad.
 * `contratoId` aquí enlaza con el id de un Rubro o Encargo cuando la versión ya tiene un avance asociado. */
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
  /** Horas u otro impacto que propone la versión — pinta la línea de tiempo. */
  delta_inversion?: number;
  restaurada_de?: string;
}

/** Una línea de la bitácora de actividad — "Renata (Supervisor) supervisó Caja y bancos, 14:32". */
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
  encargos: Encargo[];
  equipos: Equipo[];
  colaboradores: Colaborador[];
  rubros: Rubro[];
  indices: Indice[];
  actividades: Actividad[];
  registrosHoras: RegistroHoras[];
  observaciones: Observacion[];
  revisiones: Revision[];
  supervisiones: Supervision[];
  versiones: Version[];
}

export const ACTOR_POR_ROL: Record<Rol, string> = {
  socia: 'Marisol (Socia)', supervisor: 'Renata (Supervisor)', auditor: 'Diego (Auditor)', sistemas: 'Héctor (Sistemas)',
};
export const INICIALES_POR_ROL: Record<Rol, string> = { socia: 'MS', supervisor: 'RS', auditor: 'DA', sistemas: 'HS' };
