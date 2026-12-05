import type { ComponentType } from 'react';
import type { VistaProps } from './compartido/util';
import { CotizadorVista } from './CotizadorVista';
import { CrmVista } from './CrmVista';
import { DatosIntegracionVista } from './DatosIntegracionVista';
import { EjecutivaVista } from './EjecutivaVista';
import { FacturacionRentabilidadVista } from './FacturacionRentabilidadVista';
import { InventariosVista } from './InventariosVista';
import { OrdenesVista } from './OrdenesVista';
import { RentaVista } from './RentaVista';
import { WidgetsVista } from './WidgetsVista';

/** id de sección → vista. Agregar una sección nueva = una línea aquí + su entrada en domain/navegacion. */
export const VISTAS: Record<string, ComponentType<VistaProps>> = {
  ejecutivo: EjecutivaVista, crm: CrmVista, cotizador: CotizadorVista, ordenes: OrdenesVista,
  inventarios: InventariosVista, renta: RentaVista, facturacion: FacturacionRentabilidadVista,
  datos: DatosIntegracionVista, widgets: WidgetsVista,
};
