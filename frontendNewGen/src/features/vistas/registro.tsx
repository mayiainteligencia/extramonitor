import type { ComponentType } from 'react';
import type { VistaProps } from './compartido/util';
import { ComercialVista } from './ComercialVista';
import { CotizadorVista } from './CotizadorVista';
import { DatosIntegracionVista } from './DatosIntegracionVista';
import { DocumentosVista } from './DocumentosVista';
import { EjecutivaVista } from './EjecutivaVista';
import { FinanzasVista } from './FinanzasVista';
import { MantenimientoVista } from './MantenimientoVista';
import { ProspeccionVista } from './ProspeccionVista';
import { ProyectosVista } from './ProyectosVista';
import { WidgetsVista } from './WidgetsVista';

/** id de sección → vista. Agregar una sección nueva = una línea aquí + su entrada en domain/navegacion. */
export const VISTAS: Record<string, ComponentType<VistaProps>> = {
  ejecutivo: EjecutivaVista, crm: ComercialVista, prospeccion: ProspeccionVista, cotizador: CotizadorVista,
  proyectos: ProyectosVista, mantenimiento: MantenimientoVista, rentabilidad: FinanzasVista,
  documentos: DocumentosVista, datos: DatosIntegracionVista, widgets: WidgetsVista,
};
