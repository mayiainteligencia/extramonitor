import type { ComponentType } from 'react';
import type { VistaProps } from './compartido/util';
import { CalidadVista } from './CalidadVista';
import { ComercialVista } from './ComercialVista';
import { ComprasVista } from './ComprasVista';
import { ConocimientoVista } from './ConocimientoVista';
import { CostosVista } from './CostosVista';
import { CotizacionVista } from './CotizacionVista';
import { DatosIntegracionVista } from './DatosIntegracionVista';
import { EjecutivaVista } from './EjecutivaVista';
import { FinanzasVista } from './FinanzasVista';
import { ProyectosVista } from './ProyectosVista';
import { WidgetsVista } from './WidgetsVista';

/** id de sección → vista. Agregar una sección nueva = una línea aquí + su entrada en domain/navegacion. */
export const VISTAS: Record<string, ComponentType<VistaProps>> = {
  ejecutivo: EjecutivaVista, comercial: ComercialVista, cotizacion: CotizacionVista, costos: CostosVista,
  proyectos: ProyectosVista, calidad: CalidadVista, compras: ComprasVista, finanzas: FinanzasVista,
  conocimiento: ConocimientoVista, datos: DatosIntegracionVista, widgets: WidgetsVista,
};
