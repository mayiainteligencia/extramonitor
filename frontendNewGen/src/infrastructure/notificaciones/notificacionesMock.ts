import type { Notificacion } from '../../domain/notificaciones/types';

export const NOTIFICACIONES_MOCK: Notificacion[] = [
  { id: 1, tipo: 'urgente', titulo: 'Orden retrasada', mensaje: 'Una orden de producción lleva más de 3 días de retraso frente a su fecha estimada.', tiempo: 'Hace 3 min', leida: false },
  { id: 2, tipo: 'alerta', titulo: 'Material bajo mínimo', mensaje: 'Un material de cuero está por debajo del nivel mínimo de inventario.', tiempo: 'Hace 22 min', leida: false },
  { id: 3, tipo: 'exito', titulo: 'Versión aprobada', mensaje: 'Dirección aprobó el pase a catálogo de Bota Moto Urbana.', tiempo: 'Hace 1 hora', leida: true },
  { id: 4, tipo: 'info', titulo: 'Nuevo concepto pendiente', mensaje: 'Hay un concepto de diseño esperando validación en Laboratorio de diseño.', tiempo: 'Hace 2 horas', leida: true },
];
