import type { Notificacion } from '../../domain/notificaciones/types';

export const NOTIFICACIONES_MOCK: Notificacion[] = [
  { id: 1, tipo: 'urgente', titulo: 'Material crítico en riesgo', mensaje: 'Las celdas de carga industriales están cerca de perder su vigencia de costo. Revisa Compras y proveedores → Disponibilidad y materiales críticos.', tiempo: 'Hace 3 min', leida: false },
  { id: 2, tipo: 'alerta', titulo: 'Margen por debajo de lo previsto', mensaje: 'Un proyecto muestra margen real por debajo del margen cotizado.', tiempo: 'Hace 22 min', leida: false },
  { id: 3, tipo: 'exito', titulo: 'Proyecto cerrado', mensaje: 'Un proyecto quedó cerrado con calibración conforme y puesta en marcha completada.', tiempo: 'Hace 1 hora', leida: true },
  { id: 4, tipo: 'info', titulo: 'Aprobación pendiente', mensaje: 'Hay una cotización esperando aprobación financiera en Cotización técnico-comercial.', tiempo: 'Hace 2 horas', leida: true },
];
