import type { ComponentType } from 'react';
import type { VistaProps } from './compartido/util';
import { AsesoriaVista } from './AsesoriaVista';
import { CarteraVista } from './CarteraVista';
import { ComercialVista } from './ComercialVista';
import { DatosIntegracionVista } from './DatosIntegracionVista';
import { EjecutivaVista } from './EjecutivaVista';
import { FinanzasVista } from './FinanzasVista';
import { MulticotizadorVista } from './MulticotizadorVista';
import { SiniestrosVista } from './SiniestrosVista';
import { WidgetsVista } from './WidgetsVista';

/** id de sección → vista. Agregar una sección nueva = una línea aquí + su entrada en domain/navegacion. */
export const VISTAS: Record<string, ComponentType<VistaProps>> = {
  ejecutivo: EjecutivaVista, multicotizador: MulticotizadorVista, cartera: CarteraVista, siniestros: SiniestrosVista,
  comercial: ComercialVista, finanzas: FinanzasVista, datos: DatosIntegracionVista, asesoria: AsesoriaVista,
  widgets: WidgetsVista,
};
