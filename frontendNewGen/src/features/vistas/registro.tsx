import type { ComponentType } from 'react';
import type { VistaProps } from './compartido/util';
import { CalidadVista } from './CalidadVista';
import { ComprasVista } from './ComprasVista';
import { ConsignacionesVista } from './ConsignacionesVista';
import { DatosMaestrosVista } from './DatosMaestrosVista';
import { EjecutivaVista } from './EjecutivaVista';
import { InventariosVista } from './InventariosVista';
import { RentabilidadVista } from './RentabilidadVista';
import { VentasVista } from './VentasVista';
import { WidgetsVista } from './WidgetsVista';

/** id de sección → vista. Agregar una sección nueva = una línea aquí + su entrada en domain/navegacion. */
export const VISTAS: Record<string, ComponentType<VistaProps>> = {
  ejecutiva: EjecutivaVista, inventarios: InventariosVista, consignaciones: ConsignacionesVista, compras: ComprasVista,
  rentabilidad: RentabilidadVista, ventas: VentasVista, calidad: CalidadVista, datos: DatosMaestrosVista, widgets: WidgetsVista,
};
