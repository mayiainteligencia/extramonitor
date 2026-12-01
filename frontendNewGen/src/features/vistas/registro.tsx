import type { ComponentType } from 'react';
import { EjecutivaVista } from './EjecutivaVista';
import type { VistaProps } from './compartido/util';
import { FinanzasRentabilidadVista } from './FinanzasRentabilidadVista';
import { InteligenciaComercialVista } from './InteligenciaComercialVista';
import { InventariosComprasVista } from './InventariosComprasVista';
import { LaboratorioDisenoVista } from './LaboratorioDisenoVista';
import { ModelosColeccionesVista } from './ModelosColeccionesVista';
import { ProduccionCalidadVista } from './ProduccionCalidadVista';
import { WidgetsVista } from './WidgetsVista';

/** id de sección → vista. Agregar una sección nueva = una línea aquí + su entrada en domain/navegacion. */
export const VISTAS: Record<string, ComponentType<VistaProps>> = {
  ejecutiva: EjecutivaVista, comercial: InteligenciaComercialVista, diseno: LaboratorioDisenoVista, modelos: ModelosColeccionesVista,
  inventarios: InventariosComprasVista, produccion: ProduccionCalidadVista, finanzas: FinanzasRentabilidadVista, widgets: WidgetsVista,
};
