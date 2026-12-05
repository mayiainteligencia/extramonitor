import type { ComponentType } from 'react';
import type { VistaProps } from './compartido/util';
import { CobranzaVista } from './CobranzaVista';
import { ComercialVista } from './ComercialVista';
import { CosteoVista } from './CosteoVista';
import { DatosIntegracionVista } from './DatosIntegracionVista';
import { EjecutivaVista } from './EjecutivaVista';
import { FacturacionVista } from './FacturacionVista';
import { FinanzasVista } from './FinanzasVista';
import { OperacionVista } from './OperacionVista';
import { TarifasVista } from './TarifasVista';
import { WidgetsVista } from './WidgetsVista';

/** id de sección → vista. Agregar una sección nueva = una línea aquí + su entrada en domain/navegacion. */
export const VISTAS: Record<string, ComponentType<VistaProps>> = {
  ejecutiva: EjecutivaVista, comercial: ComercialVista, operacion: OperacionVista, costeo: CosteoVista,
  facturacion: FacturacionVista, cobranza: CobranzaVista, finanzas: FinanzasVista, tarifas: TarifasVista,
  datos: DatosIntegracionVista, widgets: WidgetsVista,
};
