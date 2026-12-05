import type { Notificacion } from '../../domain/notificaciones/types';

export const NOTIFICACIONES_MOCK: Notificacion[] = [
  { id: 1, tipo: 'urgente', titulo: 'Pedido vencido', mensaje: 'Un pedido superó su fecha comprometida sin evidencia de entrega completa. Revisa Seguimiento de pedidos → Entregas atrasadas.', tiempo: 'Hace 3 min', leida: false },
  { id: 2, tipo: 'alerta', titulo: 'Faltante de EPP', mensaje: 'El respirador N95 industrial está por debajo del mínimo. Revisa Inventarios y disponibilidad → Faltantes.', tiempo: 'Hace 22 min', leida: false },
  { id: 3, tipo: 'exito', titulo: 'Entrega confirmada', mensaje: 'Un pedido quedó entregado y confirmado dentro de la fecha prometida.', tiempo: 'Hace 1 hora', leida: true },
  { id: 4, tipo: 'info', titulo: 'Decisión pendiente', mensaje: 'Hay una autorización pendiente en Inteligencia anticipativa → Decisión humana y responsables.', tiempo: 'Hace 2 horas', leida: true },
];
