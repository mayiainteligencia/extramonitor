import type { Notificacion } from '../../domain/notificaciones/types';

export const NOTIFICACIONES_MOCK: Notificacion[] = [
  { id: 1, tipo: 'urgente', titulo: 'Fecha comprometida vencida', mensaje: 'Un rubro no cerró en la fecha comprometida con el cliente.', tiempo: 'Hace 3 min', leida: false },
  { id: 2, tipo: 'alerta', titulo: 'Observación pendiente', mensaje: 'Hay una observación sin atender en un rubro con revisión en curso.', tiempo: 'Hace 22 min', leida: false },
  { id: 3, tipo: 'exito', titulo: 'Rubro supervisado', mensaje: 'La socia supervisó Pasivos y provisiones del encargo de Constructora Vial Guanajuato.', tiempo: 'Hace 1 hora', leida: true },
  { id: 4, tipo: 'info', titulo: 'Nueva versión pendiente', mensaje: 'Hay un papel de trabajo esperando aprobación en Calidad y trazabilidad.', tiempo: 'Hace 2 horas', leida: true },
];
