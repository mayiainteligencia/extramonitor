import type { ComponentType } from 'react';
import type { VistaProps } from './compartido/util';
import { CalidadVista } from './CalidadVista';
import { ClientesVista } from './ClientesVista';
import { CostosVista } from './CostosVista';
import { DatosIntegracionVista } from './DatosIntegracionVista';
import { EjecutivaVista } from './EjecutivaVista';
import { InventariosVista } from './InventariosVista';
import { PlaneadorVista } from './PlaneadorVista';
import { ProduccionVista } from './ProduccionVista';
import { SimuladorVista } from './SimuladorVista';
import { WidgetsVista } from './WidgetsVista';

/** id de sección → vista. Agregar una sección nueva = una línea aquí + su entrada en domain/navegacion. */
export const VISTAS: Record<string, ComponentType<VistaProps>> = {
  ejecutivo: EjecutivaVista, planeador: PlaneadorVista, simulador: SimuladorVista, inventarios: InventariosVista,
  produccion: ProduccionVista, calidad: CalidadVista, costos: CostosVista,
  clientes: ClientesVista, datos: DatosIntegracionVista, widgets: WidgetsVista,
};
