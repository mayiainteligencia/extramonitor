import type { ComponentType } from 'react';
import type { VistaProps } from './compartido/util';
import { ComercialVista } from './ComercialVista';
import { DatosIntegracionVista } from './DatosIntegracionVista';
import { DevolucionesVista } from './DevolucionesVista';
import { EjecutivaVista } from './EjecutivaVista';
import { EventosVista } from './EventosVista';
import { FinanzasVista } from './FinanzasVista';
import { InventariosVista } from './InventariosVista';
import { MantenimientoVista } from './MantenimientoVista';
import { WidgetsVista } from './WidgetsVista';

/** id de sección → vista. Agregar una sección nueva = una línea aquí + su entrada en domain/navegacion. */
export const VISTAS: Record<string, ComponentType<VistaProps>> = {
  ejecutivo: EjecutivaVista, inventarios: InventariosVista, eventos: EventosVista, devoluciones: DevolucionesVista,
  mantenimiento: MantenimientoVista, comercial: ComercialVista, finanzas: FinanzasVista, datos: DatosIntegracionVista,
  widgets: WidgetsVista,
};
