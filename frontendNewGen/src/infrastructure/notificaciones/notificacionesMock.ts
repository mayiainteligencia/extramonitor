import type { Notificacion } from '../../domain/notificaciones/types';

export const NOTIFICACIONES_MOCK: Notificacion[] = [
  { id: 1, tipo: 'urgente', titulo: 'Devolución con diferencia', mensaje: 'Un equipo regresó con daño no reportado en la salida. Revisa Control de devoluciones → Diferencias y faltantes.', tiempo: 'Hace 3 min', leida: false },
  { id: 2, tipo: 'alerta', titulo: 'Diferencia de inventario', mensaje: 'Un activo fue reportado en dos ubicaciones distintas.', tiempo: 'Hace 22 min', leida: false },
  { id: 3, tipo: 'exito', titulo: 'Evento cerrado', mensaje: 'Un evento quedó cerrado con devolución conciliada e inspección conforme.', tiempo: 'Hace 1 hora', leida: true },
  { id: 4, tipo: 'info', titulo: 'Autorización pendiente', mensaje: 'Hay una autorización pendiente en Gestión de eventos → Cierre operativo.', tiempo: 'Hace 2 horas', leida: true },
];
