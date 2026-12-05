import type { ComponentType } from 'react';
import type { VistaProps } from './compartido/util';
import { BibliotecaVista } from './BibliotecaVista';
import { ComercialVista } from './ComercialVista';
import { DatosIntegracionVista } from './DatosIntegracionVista';
import { EjecutivaVista } from './EjecutivaVista';
import { FinanzasVista } from './FinanzasVista';
import { PropuestasVista } from './PropuestasVista';
import { ProyectosVista } from './ProyectosVista';
import { WidgetsVista } from './WidgetsVista';

/** id de sección → vista. Agregar una sección nueva = una línea aquí + su entrada en domain/navegacion. */
export const VISTAS: Record<string, ComponentType<VistaProps>> = {
  ejecutivo: EjecutivaVista, comercial: ComercialVista, propuestas: PropuestasVista, proyectos: ProyectosVista,
  biblioteca: BibliotecaVista, finanzas: FinanzasVista, datos: DatosIntegracionVista, widgets: WidgetsVista,
};
