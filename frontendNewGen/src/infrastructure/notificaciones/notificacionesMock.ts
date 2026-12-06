import type { Notificacion } from '../../domain/notificaciones/types';

export const NOTIFICACIONES_MOCK: Notificacion[] = [
  { id: 1, tipo: 'urgente', titulo: 'Orden en riesgo de fecha', mensaje: 'Una orden de producción está próxima a su fecha comprometida sin confirmación de avance. Revisa Planeador inteligente → Seguimiento plan vs ejecutado.', tiempo: 'Hace 3 min', leida: false },
  { id: 2, tipo: 'alerta', titulo: 'Faltante anticipado de material', mensaje: 'Un material proyecta faltante frente al inventario comprometido. Revisa Inventarios y compras.', tiempo: 'Hace 22 min', leida: false },
  { id: 3, tipo: 'exito', titulo: 'Cotización ganada', mensaje: 'Una cotización fue aceptada por el cliente y ya puede programarse como pedido.', tiempo: 'Hace 1 hora', leida: true },
  { id: 4, tipo: 'info', titulo: 'Programa pendiente de autorización', mensaje: 'Hay una propuesta de programa esperando aprobación humana en Planeador inteligente.', tiempo: 'Hace 2 horas', leida: true },
];
