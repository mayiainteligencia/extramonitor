import type { ComponentType } from 'react';
import { CaptacionVista } from './CaptacionVista';
import type { VistaProps } from './compartido/util';
import { CRMVista } from './CRMVista';
import { EjecutivaVista } from './EjecutivaVista';
import { ExperienciasVista } from './ExperienciasVista';
import { FidelizacionVista } from './FidelizacionVista';
import { FinanzasVista } from './FinanzasVista';
import { ReservasVista } from './ReservasVista';
import { WidgetsVista } from './WidgetsVista';

/** id de sección → vista. Agregar una sección nueva = una línea aquí + su entrada en domain/navegacion. */
export const VISTAS: Record<string, ComponentType<VistaProps>> = {
  ejecutiva: EjecutivaVista, crm: CRMVista, captacion: CaptacionVista, experiencias: ExperienciasVista,
  reservas: ReservasVista, finanzas: FinanzasVista, fidelizacion: FidelizacionVista, widgets: WidgetsVista,
};
