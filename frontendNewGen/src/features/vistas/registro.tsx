import type { ComponentType } from 'react';
import type { VistaProps } from './compartido/util';
import { ClientesVista } from './ClientesVista';
import { CotizacionesVista } from './CotizacionesVista';
import { CotizadorIndustrialVista } from './CotizadorIndustrialVista';
import { DatosIntegracionVista } from './DatosIntegracionVista';
import { EjecutivaVista } from './EjecutivaVista';
import { FinanzasVista } from './FinanzasVista';
import { PedidosProduccionVista } from './PedidosProduccionVista';
import { WidgetsVista } from './WidgetsVista';

/** id de sección → vista. Agregar una sección nueva = una línea aquí + su entrada en domain/navegacion. */
export const VISTAS: Record<string, ComponentType<VistaProps>> = {
  ejecutiva: EjecutivaVista, cotizaciones: CotizacionesVista, clientes: ClientesVista, cotizador: CotizadorIndustrialVista,
  pedidos: PedidosProduccionVista, finanzas: FinanzasVista, datos: DatosIntegracionVista, widgets: WidgetsVista,
};
