import type { Notificacion } from '../../domain/notificaciones/types';

export const NOTIFICACIONES_MOCK: Notificacion[] = [
  { id: 1, tipo: 'urgente', titulo: 'Servicio sin confirmar', mensaje: 'Hay un viaje próximo con servicios de proveedor todavía pendientes de confirmar.', tiempo: 'Hace 3 min', leida: false },
  { id: 2, tipo: 'alerta', titulo: 'Saldo pendiente', mensaje: 'Un cliente tiene saldo pendiente de pago con el viaje cerca de la fecha de salida.', tiempo: 'Hace 22 min', leida: false },
  { id: 3, tipo: 'exito', titulo: 'Reserva confirmada', mensaje: 'Se confirmó la reserva de Laura y Fernando Castillo a Riviera Maya.', tiempo: 'Hace 1 hora', leida: true },
  { id: 4, tipo: 'info', titulo: 'Nueva cotización pendiente', mensaje: 'Hay una propuesta esperando revisión en Experiencias.', tiempo: 'Hace 2 horas', leida: true },
];
