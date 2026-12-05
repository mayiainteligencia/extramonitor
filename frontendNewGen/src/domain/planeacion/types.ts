import type { Rol } from '../auth/types';
export type { Rol };

// Formas de mock.json y del store. Cada registro relevante lleva `origen`:
// 'real' (vendría de Drive/correo/WhatsApp ya conectado), 'importado' (conciliado desde esas
// fuentes), 'simulado' (dato de ejemplo para esta demo) o 'declarado' (cifra o compromiso que la
// empresa reporta de palabra, sin verificación — p. ej. el compromiso de mapear el registro de
// prospectos, responsable Norma Gómez, revisión 2 de diciembre de 2026 — nunca se trata como dato
// verificado ni como algo ya ejecutado).
export type Origen = 'real' | 'importado' | 'simulado' | 'declarado';

export type TipoClienteNGomez = 'Persona' | 'Empresa' | 'Gobierno';
export type EstatusCliente = 'Activo' | 'Inactivo';

export interface Cliente {
  id: string;
  nombre: string;
  tipo: TipoClienteNGomez;
  ciudad: string;
  estatus: EstatusCliente;
  fechaAlta: string;
  origen: Origen;
}

export type AreaServicio = 'Marketing' | 'Ventas' | 'Herramientas digitales' | 'IA aplicada' | 'Competencias laborales';
export type EstatusSolicitud = 'Nueva' | 'En análisis' | 'Cerrada';

export interface Solicitud {
  id: string;
  clienteId: string;
  area: AreaServicio;
  fecha: string;
  estatus: EstatusSolicitud;
  origen: Origen;
}

export type EstadoOportunidad = 'Nueva' | 'En análisis' | 'Propuesta enviada' | 'Negociación' | 'Ganada' | 'Perdida';

/** Ficha de oportunidad: identificador único por oportunidad — el estado del proceso vive aquí,
 * aunque los documentos puedan vivir en Drive. */
export interface FichaOportunidad {
  id: string;
  solicitudId: string;
  clienteId: string;
  contacto: string;
  area: AreaServicio;
  contexto: string;
  responsable: string;
  estado: EstadoOportunidad;
  proximaAccion: string | null;
  fecha: string;
  origen: Origen;
}

export interface Necesidad {
  id: string;
  fichaId: string;
  descripcion: string;
  prioridad: 'Alta' | 'Media' | 'Baja';
  origen: Origen;
}

export type EstatusSeguimiento = 'Pendiente' | 'Realizado' | 'Vencido';

export interface Seguimiento {
  id: string;
  fichaId: string;
  fecha: string;
  responsable: string;
  nota: string;
  estatus: EstatusSeguimiento;
  origen: Origen;
}

export type EstatusPropuesta = 'Borrador' | 'En revisión' | 'Enviada' | 'Aceptada' | 'Rechazada' | 'Vencida';

export interface Propuesta {
  id: string;
  fichaId: string;
  clienteId: string;
  alcance: string;
  entregablesPropuestos: string;
  honorarios: number;
  version: number;
  estatus: EstatusPropuesta;
  fecha: string;
  origen: Origen;
}

export type ModalidadServicio = 'Alcance definido' | 'Recurrente' | 'Programa formativo';
export type EstadoServicio = 'Por iniciar' | 'En ejecución' | 'Entregables pendientes' | 'En revisión' | 'Cerrado';

export interface ServicioContratado {
  id: string;
  clienteId: string;
  propuestaId: string | null;
  area: AreaServicio;
  modalidad: ModalidadServicio;
  responsable: string;
  fechaInicio: string;
  fechaFinEstimada: string;
  estado: EstadoServicio;
  origen: Origen;
}

export interface Actividad {
  id: string;
  servicioId: string;
  descripcion: string;
  fecha: string;
  responsable: string;
  completada: boolean;
  origen: Origen;
}

export type EstatusEntregable = 'Pendiente' | 'En revisión' | 'Entregado';

export interface Entregable {
  id: string;
  servicioId: string;
  nombre: string;
  fechaCompromiso: string;
  fechaEntrega: string | null;
  estatus: EstatusEntregable;
  origen: Origen;
}

export interface Evidencia {
  id: string;
  entregableId: string;
  nombre: string;
  fecha: string;
  origen: Origen;
}

export type CategoriaDocumento = 'Metodología' | 'Presentación' | 'Material' | 'Caso autorizado' | 'Plantilla' | 'Documentación';
export type NivelConfidencialidad = 'Público' | 'Interno' | 'Confidencial';
export type EstatusDocumento = 'Borrador' | 'Vigente' | 'Obsoleto';

/** Metadatos de gobierno documental: el documento puede vivir en Drive, pero su estado y
 * trazabilidad viven aquí. */
export interface Documento {
  id: string;
  nombre: string;
  categoria: CategoriaDocumento;
  fecha: string;
  responsable: string;
  version: number;
  estado: EstatusDocumento;
  nivelConfidencialidad: NivelConfidencialidad;
  autorizacionUso: boolean;
  servicioId: string | null;
  origen: Origen;
}

export type TipoCostoProyecto = 'Materiales' | 'Subcontratación' | 'Traslados' | 'Herramientas digitales';

export interface GastoProyecto {
  id: string;
  servicioId: string;
  tipo: TipoCostoProyecto;
  monto: number;
  origen: Origen;
}

export interface Honorario {
  id: string;
  servicioId: string;
  clienteId: string;
  monto: number;
  fechaPactada: string;
  origen: Origen;
}

export type EstatusCobro = 'Facturado' | 'Pagado' | 'Pendiente' | 'Vencido';

export interface Cobro {
  id: string;
  honorarioId: string;
  monto: number;
  fecha: string;
  estatus: EstatusCobro;
  origen: Origen;
}

export type EstadoVersion = 'pendiente' | 'aprobada' | 'rechazada';

/** Registro versionable genérico (autorización/decisión en revisión): lo usan Propuestas
 * inteligentes (versiones y aprobaciones de Dirección) y Proyectos y entregables (cierre y
 * resultados). `contratoId` enlaza con el id de una Propuesta o Servicio contratado cuando el
 * borrador ya tiene un avance asociado. */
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

/** Una línea de la bitácora de actividad — "Norma (Dirección) aprobó la propuesta X, 14:32". */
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
  fichas: FichaOportunidad[];
  necesidades: Necesidad[];
  seguimientos: Seguimiento[];
  propuestas: Propuesta[];
  servicios: ServicioContratado[];
  actividades: Actividad[];
  entregables: Entregable[];
  evidencias: Evidencia[];
  documentos: Documento[];
  gastos: GastoProyecto[];
  honorarios: Honorario[];
  cobros: Cobro[];
  versiones: Version[];
}

export const ACTOR_POR_ROL: Record<Rol, string> = {
  direccion: 'Norma Gómez (Dirección)', comercial: 'Comercial (designado por Dirección)', servicio: 'Servicio y entregables', contabilidad: 'Contadora externa',
};
export const INICIALES_POR_ROL: Record<Rol, string> = { direccion: 'NG', comercial: 'CD', servicio: 'SE', contabilidad: 'CE' };
