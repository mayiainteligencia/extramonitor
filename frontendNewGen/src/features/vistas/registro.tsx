import type { ComponentType } from 'react';
import { ActividadesEstadosVista } from './ActividadesEstadosVista';
import type { VistaProps } from './compartido/util';
import { CalidadTrazabilidadVista } from './CalidadTrazabilidadVista';
import { ClientesEncargosVista } from './ClientesEncargosVista';
import { EjecutivaVista } from './EjecutivaVista';
import { HorasProductividadVista } from './HorasProductividadVista';
import { PlanificacionAlertasVista } from './PlanificacionAlertasVista';
import { RubrosIndicesVista } from './RubrosIndicesVista';
import { WidgetsVista } from './WidgetsVista';

/** id de sección → vista. Agregar una sección nueva = una línea aquí + su entrada en domain/navegacion. */
export const VISTAS: Record<string, ComponentType<VistaProps>> = {
  ejecutiva: EjecutivaVista, clientes: ClientesEncargosVista, rubros: RubrosIndicesVista, actividades: ActividadesEstadosVista,
  horas: HorasProductividadVista, planificacion: PlanificacionAlertasVista, calidad: CalidadTrazabilidadVista, widgets: WidgetsVista,
};
