import type { Rol } from '../auth/types';
export type { Rol };

// Formas de mock.json y del store. Todo registro lleva `origen: 'mock'` — un campo interno, no
// visible en la UI, que permite hacer swap a API sin confundir estos datos con datos reales. No
// se muestran etiquetas de "dato de ejemplo" en dashboards, tablas ni tarjetas: las vistas se
// pueblan con datos completos y creíbles.
export type Origen = 'mock';

export type Mercado = 'México' | 'Estados Unidos';
export type TipoClienteRackinsa = 'Empresa B2B' | 'Intermediario' | 'Consumidor final';
export type EstatusCliente = 'Activo' | 'Inactivo';

export interface Cliente {
  id: string;
  nombre: string;
  tipo: TipoClienteRackinsa;
  mercado: Mercado;
  ciudad: string;
  estatus: EstatusCliente;
  fechaAlta: string;
  origen: Origen;
}

export type SegmentoIndustrial = 'Logística' | 'Manufactura automotriz' | 'Alimentos y bebidas' | 'Retail' | 'Agroindustria' | 'Farmacéutica';
export type CanalProspecto = 'Referido' | 'Sitio web' | 'Llamada en frío' | 'Feria industrial' | 'LinkedIn';
export type EstatusProspecto = 'Nuevo' | 'Contactado' | 'Calificado' | 'Descartado';

export interface Prospecto {
  id: string;
  nombre: string;
  empresa: string;
  mercado: Mercado;
  segmento: SegmentoIndustrial;
  canal: CanalProspecto;
  fecha: string;
  estatus: EstatusProspecto;
  origen: Origen;
}

export interface CuentaObjetivo {
  id: string;
  nombre: string;
  segmento: SegmentoIndustrial;
  mercado: Mercado;
  prioridad: 'Alta' | 'Media' | 'Baja';
  origen: Origen;
}

/** Embudo comercial — estados exactos: Prospecto → Contactado → Requerimiento recibido →
 * Cotización en elaboración → Cotización enviada → Negociación → Ganada (proyecto) / Perdida. */
export type EtapaOportunidad =
  | 'Prospecto' | 'Contactado' | 'Requerimiento recibido' | 'Cotización en elaboración'
  | 'Cotización enviada' | 'Negociación' | 'Ganada' | 'Perdida';

export interface Oportunidad {
  id: string;
  clienteId: string;
  segmento: SegmentoIndustrial;
  mercado: Mercado;
  responsable: string;
  etapa: EtapaOportunidad;
  siguienteActividad: string | null;
  fecha: string;
  origen: Origen;
}

export interface Requerimiento {
  id: string;
  oportunidadId: string;
  descripcion: string;
  completo: boolean;
  fecha: string;
  origen: Origen;
}

/** Estados de cotización — distintos de la etapa de la oportunidad. */
export type EstadoCotizacion = 'Borrador' | 'En revisión' | 'Autorizada' | 'Enviada' | 'Ganada' | 'Perdida';
export type Moneda = 'MXN' | 'USD';

export interface Cotizacion {
  id: string;
  oportunidadId: string;
  clienteId: string;
  version: number;
  monto: number;
  moneda: Moneda;
  condicion: 'Nuevo' | 'Seminuevo';
  estado: EstadoCotizacion;
  fecha: string;
  origen: Origen;
}

export type LineaNegocio = 'Fabricación' | 'Instalación' | 'Venta de nuevos' | 'Venta de seminuevos' | 'Mantenimiento';
export type EstadoProyecto = 'Planeado' | 'En fabricación' | 'En instalación' | 'Entregado' | 'En servicio posterior';

export interface Proyecto {
  id: string;
  cotizacionId: string;
  clienteId: string;
  lineaNegocio: LineaNegocio;
  mercado: Mercado;
  responsable: string;
  fechaInicio: string;
  fechaEntregaEstimada: string;
  fechaEntregaReal: string | null;
  estado: EstadoProyecto;
  origen: Origen;
}

export type TipoRack = 'Selectivo' | 'Push back' | 'Drive-in' | 'Cantilever' | 'Dinámico';
export type CondicionRack = 'Nuevo' | 'Seminuevo';

export interface Rack {
  id: string;
  nombre: string;
  tipo: TipoRack;
  condicion: CondicionRack;
  stock: number;
  ubicacion: string;
  origen: Origen;
}

export type EstatusInstalacion = 'Programada' | 'En proceso' | 'Concluida';

export interface Instalacion {
  id: string;
  proyectoId: string;
  clienteId: string;
  fecha: string;
  direccion: string;
  estatus: EstatusInstalacion;
  origen: Origen;
}

export type TipoServicioPosterior = 'Inspección' | 'Reparación' | 'Reconfiguración';
export type EstatusServicioPosterior = 'Programado' | 'En proceso' | 'Realizado';

export interface ServicioPosterior {
  id: string;
  instalacionId: string;
  clienteId: string;
  tipo: TipoServicioPosterior;
  fecha: string;
  estatus: EstatusServicioPosterior;
  origen: Origen;
}

export type MedioInteraccion = 'Correo' | 'Teléfono' | 'WhatsApp' | 'Visita' | 'Videollamada';

export interface Interaccion {
  id: string;
  oportunidadId: string;
  fecha: string;
  medio: MedioInteraccion;
  nota: string;
  origen: Origen;
}

export interface Actividad {
  id: string;
  oportunidadId: string;
  descripcion: string;
  fechaCompromiso: string;
  responsable: string;
  completada: boolean;
  origen: Origen;
}

export type TipoCostoProyecto = 'Materiales' | 'Mano de obra' | 'Instalación' | 'Transporte';

export interface CostoProyecto {
  id: string;
  proyectoId: string;
  tipo: TipoCostoProyecto;
  presupuestado: number;
  real: number;
  origen: Origen;
}

export type CategoriaDocumento = 'Contrato' | 'Cotización firmada' | 'Plano técnico' | 'Factura' | 'Expediente de cliente';
export type EstatusDocumento = 'Vigente' | 'En revisión' | 'Incompleto';

export interface Documento {
  id: string;
  nombre: string;
  categoria: CategoriaDocumento;
  clienteId: string | null;
  proyectoId: string | null;
  fecha: string;
  responsable: string;
  estatus: EstatusDocumento;
  origen: Origen;
}

export type EstadoVersion = 'pendiente' | 'aprobada' | 'rechazada';

/** Registro versionable genérico (autorización/decisión en revisión): lo usa Cotizador
 * técnico-comercial (revisiones y autorizaciones) y Proyectos e instalación (seguimiento por
 * etapa). `contratoId` enlaza con el id de una Cotización o Proyecto. */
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

/** Una línea de la bitácora de actividad — "Dirección autorizó la cotización X, 14:32". */
export interface BitacoraEntry {
  id: string;
  fecha: string;
  autor: string;
  rol: Rol;
  mensaje: string;
}

export interface SerieMensual {
  mes: string;
  pipeline: number;
  conversionPct: number;
  cotizaciones: number;
  margenPct: number;
}

export interface MockData {
  meta: { generado_en: string; fuentes: string[] };
  clientes: Cliente[];
  prospectos: Prospecto[];
  cuentasObjetivo: CuentaObjetivo[];
  oportunidades: Oportunidad[];
  requerimientos: Requerimiento[];
  cotizaciones: Cotizacion[];
  proyectos: Proyecto[];
  racks: Rack[];
  instalaciones: Instalacion[];
  serviciosPosteriores: ServicioPosterior[];
  interacciones: Interaccion[];
  actividades: Actividad[];
  costosProyecto: CostoProyecto[];
  documentos: Documento[];
  serieMensual: SerieMensual[];
  versiones: Version[];
}

export const ACTOR_POR_ROL: Record<Rol, string> = {
  direccion: 'Dirección', comercial: 'Comercial', ingenieria: 'Ingeniería y cotización', operaciones: 'Operaciones', finanzas: 'Finanzas y administración', tecnologia: 'Tecnología y datos',
};
export const INICIALES_POR_ROL: Record<Rol, string> = { direccion: 'DI', comercial: 'CO', ingenieria: 'IC', operaciones: 'OP', finanzas: 'FA', tecnologia: 'TD' };
