import type { Notificacion } from '../../domain/notificaciones/types';

export const NOTIFICACIONES_MOCK: Notificacion[] = [
  { id: 1, tipo: 'urgente', titulo: 'Oportunidad sin seguimiento', mensaje: 'Una oportunidad lleva más de 15 días sin actividad registrada. Revisa CRM inteligente B2B → Alertas de actividades pendientes.', tiempo: 'Hace 3 min', leida: false },
  { id: 2, tipo: 'alerta', titulo: 'Proyecto en riesgo de fecha', mensaje: 'Un proyecto está próximo a su fecha de entrega estimada sin confirmación de avance.', tiempo: 'Hace 22 min', leida: false },
  { id: 3, tipo: 'exito', titulo: 'Cotización ganada', mensaje: 'Una cotización fue aceptada por el cliente y ya tiene proyecto asociado.', tiempo: 'Hace 1 hora', leida: true },
  { id: 4, tipo: 'info', titulo: 'Autorización pendiente', mensaje: 'Hay una cotización esperando revisión y autorización en Cotizador técnico-comercial.', tiempo: 'Hace 2 horas', leida: true },
];
