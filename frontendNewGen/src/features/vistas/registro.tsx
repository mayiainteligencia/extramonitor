import type { ComponentType } from 'react';
import type { VistaProps } from './compartido/util';
import { ComercialVista } from './ComercialVista';
import { DatosIntegracionVista } from './DatosIntegracionVista';
import { EjecutivaVista } from './EjecutivaVista';
import { FinanzasVista } from './FinanzasVista';
import { InteligenciaVista } from './InteligenciaVista';
import { InventariosVista } from './InventariosVista';
import { LogisticaVista } from './LogisticaVista';
import { PedidosVista } from './PedidosVista';
import { VendingVista } from './VendingVista';
import { WidgetsVista } from './WidgetsVista';

/** id de sección → vista. Agregar una sección nueva = una línea aquí + su entrada en domain/navegacion. */
export const VISTAS: Record<string, ComponentType<VistaProps>> = {
  ejecutivo: EjecutivaVista, pedidos: PedidosVista, inteligencia: InteligenciaVista, inventarios: InventariosVista,
  logistica: LogisticaVista, comercial: ComercialVista, finanzas: FinanzasVista, vending: VendingVista,
  datos: DatosIntegracionVista, widgets: WidgetsVista,
};
