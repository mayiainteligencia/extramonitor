import type { Rol } from '../auth/types';
export type { Rol };

// Formas de mock.json y del store. Cada registro relevante lleva `origen`:
// 'real' (vendría del software de cartera ya conectado), 'importado' (conciliado desde
// cartera/documentos/Excel/correo/WhatsApp), 'simulado' (dato de ejemplo para esta demo) o
// 'declarado' (cifra o meta que la empresa reporta de palabra, sin verificación — p. ej.
// facturación mensual aproximada, cobranza a ~30 días, capital de trabajo, metas de crecimiento —
// nunca se trata como dato verificado ni como resultado de la IA).
export type Origen = 'real' | 'importado' | 'simulado' | 'declarado';

/** Condición esencial del modelo: todo dato extraído de un documento se distingue como
 * información original, extraída por IA o validada por una persona — una cifra extraída de un
 * PDF no se considera confirmada hasta pasar los controles. Esta dimensión es independiente de
 * `Origen` (que describe de dónde viene el dato de la demo, no su grado de validación). */
export type EstadoValidacionDato = 'original' | 'extraido_ia' | 'validado';

export type TipoClienteNeosis = 'Persona física' | 'Persona moral' | 'Gobierno';
export type EstatusCliente = 'Activo' | 'Inactivo';

export interface Cliente {
  id: string;
  nombre: string;
  tipo: TipoClienteNeosis;
  ciudad: string;
  estatus: EstatusCliente;
  fechaAlta: string;
  origen: Origen;
}

export type Ramo = 'Vida' | 'Gastos médicos' | 'Daños' | 'Autos';
export type CanalProspecto = 'Referido' | 'Teléfono' | 'Correo' | 'WhatsApp' | 'Visita';
export type EstatusProspecto = 'Nuevo' | 'En seguimiento' | 'Convertido' | 'Perdido';

export interface Prospecto {
  id: string;
  nombre: string;
  ramo: Ramo;
  canal: CanalProspecto;
  fecha: string;
  clienteId: string | null;
  estatus: EstatusProspecto;
  origen: Origen;
}

export type EstatusSolicitud = 'Nueva' | 'En cotización' | 'Cerrada';

export interface SolicitudCotizacion {
  id: string;
  clienteId: string;
  ramo: Ramo;
  fecha: string;
  estatus: EstatusSolicitud;
  origen: Origen;
}

export interface Aseguradora {
  id: string;
  nombre: string;
  ramos: Ramo[];
  origen: Origen;
}

export type TipoDocumento = 'PDF de aseguradora' | 'Identificación' | 'Evidencia de siniestro' | 'Comparativo generado';

/** Cada dato extraído muestra referencia al documento y página de origen (`paginaOrigen`). Los
 * expedientes mock son ficticios y anonimizados — ver aviso "datos anonimizados" en las vistas de
 * siniestros y cotizaciones. */
export interface Documento {
  id: string;
  solicitudId: string | null;
  polizaId: string | null;
  siniestroId: string | null;
  nombre: string;
  tipo: TipoDocumento;
  paginaOrigen: number | null;
  estadoValidacion: EstadoValidacionDato;
  origen: Origen;
}

export interface CotizacionAseguradora {
  id: string;
  solicitudId: string;
  aseguradoraId: string;
  documentoId: string;
  prima: number;
  deducible: number;
  coaseguroPct: number;
  sumaAsegurada: number;
  vigenciaMeses: number;
  estadoValidacion: EstadoValidacionDato;
  origen: Origen;
}

export interface Cobertura {
  id: string;
  cotizacionId: string;
  nombre: string;
  incluida: boolean;
  exclusion: string | null;
  origen: Origen;
}

export interface Comparativo {
  id: string;
  solicitudId: string;
  generadoEn: string;
  aprobadoPorDireccion: boolean;
  origen: Origen;
}

export type EstatusPoliza = 'Activa' | 'Por vencer' | 'Vencida' | 'Cancelada';

export interface Poliza {
  id: string;
  clienteId: string;
  aseguradoraId: string;
  ramo: Ramo;
  numero: string;
  prima: number;
  comisionPct: number;
  vigenciaInicio: string;
  vigenciaFin: string;
  estatus: EstatusPoliza;
  origen: Origen;
}

export type EstadoRenovacion = 'Pendiente' | 'En gestión' | 'Renovada' | 'Perdida';

/** La alerta de renovación se resuelve con reglas (60 y 30 días antes), nunca con una predicción. */
export interface Renovacion {
  id: string;
  polizaId: string;
  estado: EstadoRenovacion;
  responsable: string;
  origen: Origen;
}

export type TipoReclamacion = 'Gastos médicos' | 'Daños materiales' | 'Robo' | 'Responsabilidad civil' | 'Fallecimiento';
export type EstadoSiniestro = 'Registrado' | 'Documentación pendiente' | 'En revisión' | 'En autorización' | 'Resuelto' | 'Cerrado';

export interface Siniestro {
  id: string;
  polizaId: string;
  clienteId: string;
  tipoReclamacion: TipoReclamacion;
  fecha: string;
  estado: EstadoSiniestro;
  origen: Origen;
}

export interface Requisito {
  id: string;
  siniestroId: string;
  descripcion: string;
  entregado: boolean;
  origen: Origen;
}

export type TipoComision = 'Prevista' | 'Cobrada' | 'Pendiente';

export interface Comision {
  id: string;
  polizaId: string;
  tipo: TipoComision;
  monto: number;
  fecha: string;
  origen: Origen;
}

export interface Pago {
  id: string;
  comisionId: string;
  fecha: string;
  monto: number;
  origen: Origen;
}

export type MedioContacto = 'Teléfono' | 'Correo' | 'WhatsApp' | 'Visita';

export interface Contacto {
  id: string;
  clienteId: string | null;
  prospectoId: string | null;
  fecha: string;
  medio: MedioContacto;
  nota: string;
  origen: Origen;
}

export type EstadoVersion = 'pendiente' | 'aprobada' | 'rechazada';

/** Registro versionable genérico (autorización/decisión en revisión): lo usa Multicotizador
 * inteligente (validación profesional) y Siniestros y expedientes (revisión y autorización
 * humana). `contratoId` enlaza con el id de una Solicitud, Comparativo o Siniestro cuando el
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

/** Una línea de la bitácora de actividad — "Mónica (Dirección) aprobó el comparativo X, 14:32". */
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
  prospectos: Prospecto[];
  solicitudes: SolicitudCotizacion[];
  aseguradoras: Aseguradora[];
  documentos: Documento[];
  cotizacionesAseguradora: CotizacionAseguradora[];
  coberturas: Cobertura[];
  comparativos: Comparativo[];
  polizas: Poliza[];
  renovaciones: Renovacion[];
  siniestros: Siniestro[];
  requisitos: Requisito[];
  comisiones: Comision[];
  pagos: Pago[];
  contactos: Contacto[];
  versiones: Version[];
}

export const ACTOR_POR_ROL: Record<Rol, string> = {
  direccion: 'Mónica Cabrera (Dirección)', ejecutiva: 'Liliana Lozornio (Ejecutiva)',
};
export const INICIALES_POR_ROL: Record<Rol, string> = { direccion: 'MC', ejecutiva: 'LL' };
