import type { Rol } from '../auth/types';
export type { Rol };

// Formas de mock.json y del store. Cada registro relevante lleva `origen`:
// 'real' (vendría de Microsip/manufactura/Wintook ya conectado), 'importado' (conciliado desde
// esas fuentes), 'simulado' (dato de ejemplo para esta demo) o 'declarado' (cifra que la empresa
// reporta de palabra, sin verificación — p. ej. el crecimiento de ingresos 1.32% entre 2025 y
// 2026, los 20 días hábiles de fabricación de báscula camionera, o los tiempos de ejemplo de
// etapas de fabricación especial — nunca se trata como dato verificado ni como plazo estándar).
export type Origen = 'real' | 'importado' | 'simulado' | 'declarado';

/** Líneas de negocio con estructura de costos distinta — no deben mezclarse en un mismo cálculo. */
export type LineaNegocio = 'Báscula de línea' | 'Fabricación especial' | 'Mantenimiento y servicio' | 'Renta';
export type TipoBascula = 'Camionera' | 'De piso' | 'Contadora' | 'Grúa' | 'Plataforma industrial' | 'Especial a medida';

export type TipoClientePrecicell = 'Empresa' | 'Gobierno' | 'Distribuidor';
export type EstatusCliente = 'Activo' | 'Inactivo';

export interface Cliente {
  id: string;
  nombre: string;
  tipo: TipoClientePrecicell;
  ciudad: string;
  estatus: EstatusCliente;
  fechaAlta: string;
  origen: Origen;
}

export type CanalCaptacion = 'Wintook' | 'Teléfono' | 'Referido' | 'Visita' | 'Correo';
export type EstatusSolicitud = 'Nueva' | 'En calificación' | 'Cerrada';

export interface SolicitudComercial {
  id: string;
  clienteId: string;
  canal: CanalCaptacion;
  fecha: string;
  estatus: EstatusSolicitud;
  origen: Origen;
}

export type EstadoOportunidad = 'Nueva' | 'Calificada' | 'En cotización' | 'Negociación' | 'Ganada' | 'Perdida';
export type CausaPerdida = 'Precio' | 'Tiempo de entrega' | 'Especificación no cubierta' | 'Elegió otro proveedor' | 'Proyecto cancelado';

/** Oportunidad: identificador único — el estado del proceso comercial vive aquí. */
export interface Oportunidad {
  id: string;
  solicitudId: string;
  clienteId: string;
  lineaNegocio: LineaNegocio;
  responsable: string;
  estado: EstadoOportunidad;
  causaPerdida: CausaPerdida | null;
  fecha: string;
  origen: Origen;
}

export interface Especificacion {
  id: string;
  oportunidadId: string;
  descripcion: string;
  tipoBascula: TipoBascula;
  completa: boolean;
  origen: Origen;
}

export interface Material {
  id: string;
  nombre: string;
  unidad: string;
  costoVigente: number;
  fechaVigencia: string;
  critico: boolean;
  origen: Origen;
}

export interface ListaMaterial {
  id: string;
  cotizacionId: string;
  materialId: string;
  cantidad: number;
  origen: Origen;
}

export interface Proveedor {
  id: string;
  nombre: string;
  materiales: string[];
  tiempoEntregaDias: number;
  cumplimientoPct: number;
  origen: Origen;
}

export type EstatusCotizacion = 'Borrador' | 'En revisión' | 'Aprobada' | 'Enviada' | 'Aceptada' | 'Rechazada' | 'Vencida';

/** La cotización separa las tres aprobaciones (técnica, financiera y comercial) — ninguna la
 * otorga la IA; el margen autorizado y las condiciones contractuales quedan bajo supervisión humana. */
export interface Cotizacion {
  id: string;
  oportunidadId: string;
  clienteId: string;
  lineaNegocio: LineaNegocio;
  tipoBascula: TipoBascula;
  precio: number;
  margenPrevistoPct: number;
  version: number;
  aprobacionTecnica: boolean;
  aprobacionFinanciera: boolean;
  aprobacionComercial: boolean;
  estatus: EstatusCotizacion;
  fecha: string;
  origen: Origen;
}

export type EstadoProyecto = 'Pedido confirmado' | 'En ingeniería' | 'En producción' | 'Calidad y calibración' | 'Entrega e instalación' | 'Seguimiento' | 'Cerrado';

/** El proyecto recorre las 12 etapas del ciclo (captación → ... → seguimiento) colapsadas en
 * estados operativos — un mismo identificador de oportunidad/proyecto se sigue de principio a fin. */
export interface Proyecto {
  id: string;
  cotizacionId: string;
  clienteId: string;
  lineaNegocio: LineaNegocio;
  tipoBascula: TipoBascula;
  responsableComercial: string;
  responsableProduccion: string;
  responsableInstalacion: string;
  fechaComprometida: string;
  fechaCierreReal: string | null;
  estado: EstadoProyecto;
  origen: Origen;
}

export type TipoCostoReal = 'Material directo' | 'Merma y desperdicio' | 'Mano de obra directa' | 'Costos variables de producción' | 'Transporte e instalación' | 'Costos indirectos asignables';

export interface CostoReal {
  id: string;
  proyectoId: string;
  tipo: TipoCostoReal;
  monto: number;
  origen: Origen;
}

export interface Merma {
  id: string;
  proyectoId: string;
  materialId: string;
  cantidadMerma: number;
  porcentaje: number;
  origen: Origen;
}

export type TipoIncidencia = 'Producción' | 'Calidad' | 'Instalación' | 'Proveedor';
export type EstatusIncidencia = 'Abierta' | 'En acción' | 'Resuelta';

export interface Incidencia {
  id: string;
  proyectoId: string;
  tipo: TipoIncidencia;
  descripcion: string;
  fecha: string;
  estatus: EstatusIncidencia;
  origen: Origen;
}

export type TipoControlCalidad = 'Evidencia de calidad' | 'Calibración';

/** Los instrumentos de pesaje pueden estar sujetos a requisitos técnicos y metrológicos
 * (referencia NOM-010-SCFI-1994); la IA no aprueba por sí sola conformidad metrológica ni
 * resultados de calibración. */
export interface ControlCalidad {
  id: string;
  proyectoId: string;
  tipo: TipoControlCalidad;
  resultado: 'Conforme' | 'No conforme' | 'Pendiente';
  fecha: string;
  responsable: string;
  origen: Origen;
}

export type EstatusEntregaInstalacion = 'Programada' | 'Entregada' | 'Instalada' | 'Puesta en marcha';

export interface EntregaInstalacion {
  id: string;
  proyectoId: string;
  fecha: string;
  estatus: EstatusEntregaInstalacion;
  origen: Origen;
}

export type TipoServicio = 'Mantenimiento preventivo' | 'Mantenimiento correctivo' | 'Calibración de servicio';
export type EstatusServicio = 'Programado' | 'Realizado' | 'Vencido';

export interface ServicioMantenimiento {
  id: string;
  clienteId: string;
  tipo: TipoServicio;
  fechaProgramada: string;
  fechaRealizada: string | null;
  estatus: EstatusServicio;
  origen: Origen;
}

export type EstatusRenta = 'Activa' | 'Por vencer' | 'Vencida' | 'Cerrada';

export interface Renta {
  id: string;
  clienteId: string;
  tipoBascula: TipoBascula;
  fechaInicio: string;
  fechaFin: string;
  montoMensual: number;
  estatus: EstatusRenta;
  origen: Origen;
}

export type PlazoCliente = 15 | 30 | 60;
export type EstatusCuentaPorCobrar = 'Vigente' | 'Por vencer' | 'Vencida' | 'Pagada';

export interface CuentaPorCobrar {
  id: string;
  clienteId: string;
  proyectoId: string | null;
  monto: number;
  plazoDias: PlazoCliente;
  fechaEmision: string;
  fechaVencimiento: string;
  estatus: EstatusCuentaPorCobrar;
  origen: Origen;
}

export type EstatusPagoProgramado = 'Programado' | 'Pagado' | 'Vencido';

export interface PagoProgramado {
  id: string;
  proveedorId: string;
  monto: number;
  fechaCompromiso: string;
  estatus: EstatusPagoProgramado;
  origen: Origen;
}

export type EstadoVersion = 'pendiente' | 'aprobada' | 'rechazada';

/** Registro versionable genérico (autorización/decisión en revisión): lo usan Cotización
 * técnico-comercial (versiones y aprobación) y Proyectos y producción (incidencias y cierre). La
 * plataforma permite reconstruir qué información se usó, qué recomendó la IA y quién autorizó la
 * decisión final. `contratoId` enlaza con el id de una Cotización o Proyecto. */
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

/** Una línea de la bitácora de actividad — "Dirección aprobó la cotización X, 14:32". */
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
  solicitudes: SolicitudComercial[];
  oportunidades: Oportunidad[];
  especificaciones: Especificacion[];
  materiales: Material[];
  listasMateriales: ListaMaterial[];
  proveedores: Proveedor[];
  cotizaciones: Cotizacion[];
  proyectos: Proyecto[];
  costosReales: CostoReal[];
  mermas: Merma[];
  incidencias: Incidencia[];
  controlesCalidad: ControlCalidad[];
  entregas: EntregaInstalacion[];
  servicios: ServicioMantenimiento[];
  rentas: Renta[];
  cuentasPorCobrar: CuentaPorCobrar[];
  pagosProgramados: PagoProgramado[];
  versiones: Version[];
}

export const ACTOR_POR_ROL: Record<Rol, string> = {
  direccion: 'Dirección', comercial: 'Comercial', ingenieria: 'Ingeniería y producción', compras: 'Compras', finanzas: 'Finanzas', calidad: 'Calidad e instalación',
};
export const INICIALES_POR_ROL: Record<Rol, string> = { direccion: 'DI', comercial: 'CO', ingenieria: 'IP', compras: 'CP', finanzas: 'FI', calidad: 'CI' };
