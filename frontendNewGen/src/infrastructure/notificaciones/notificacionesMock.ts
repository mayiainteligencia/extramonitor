import type { Notificacion } from '../../domain/notificaciones/types';

export const NOTIFICACIONES_MOCK: Notificacion[] = [
  { id: 1, tipo: 'urgente', titulo: 'Seguimiento vencido', mensaje: 'Un seguimiento comercial lleva más de 15 días sin atenderse. Revisa Gestión comercial → Seguimientos realizados y vencidos.', tiempo: 'Hace 3 min', leida: false },
  { id: 2, tipo: 'alerta', titulo: 'Entregable en riesgo', mensaje: 'Un entregable está próximo a su fecha comprometida sin completarse.', tiempo: 'Hace 22 min', leida: false },
  { id: 3, tipo: 'exito', titulo: 'Propuesta aceptada', mensaje: 'Una propuesta fue aceptada por el cliente y ya tiene servicio contratado asociado.', tiempo: 'Hace 1 hora', leida: true },
  { id: 4, tipo: 'info', titulo: 'Aprobación pendiente', mensaje: 'Hay una propuesta esperando aprobación de Dirección en Propuestas inteligentes.', tiempo: 'Hace 2 horas', leida: true },
];
