import type { ComponentType } from 'react';
import { AcademicaVista } from './AcademicaVista';
import type { VistaProps } from './compartido/util';
import { B2BVista } from './B2BVista';
import { ContratosVista } from './ContratosVista';
import { CRMVista } from './CRMVista';
import { EjecutivaVista } from './EjecutivaVista';
import { FinanzasVista } from './FinanzasVista';
import { RenovacionesVista } from './RenovacionesVista';
import { WidgetsVista } from './WidgetsVista';

/** id de sección → vista. Agregar una sección nueva = una línea aquí + su entrada en domain/navegacion. */
export const VISTAS: Record<string, ComponentType<VistaProps>> = {
  ejecutiva: EjecutivaVista, crm: CRMVista, contratos: ContratosVista, academica: AcademicaVista,
  finanzas: FinanzasVista, renovaciones: RenovacionesVista, b2b: B2BVista, widgets: WidgetsVista,
};
