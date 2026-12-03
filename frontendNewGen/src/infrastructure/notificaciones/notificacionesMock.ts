import type { Notificacion } from '../../domain/notificaciones/types';

export const NOTIFICACIONES_MOCK: Notificacion[] = [
  { id: 1, tipo: 'urgente', titulo: 'Material crítico en riesgo', mensaje: 'El hule nitrilo (NBR) está por debajo del mínimo. Revisa Compras → Materiales críticos.', tiempo: 'Hace 3 min', leida: false },
  { id: 2, tipo: 'alerta', titulo: 'No conformidad abierta', mensaje: 'Hay una no conformidad de calidad sin acción correctiva asignada.', tiempo: 'Hace 22 min', leida: false },
  { id: 3, tipo: 'exito', titulo: 'Conciliación de consignación completada', mensaje: 'La consignación de Minera San Rafael quedó conciliada y lista para facturar.', tiempo: 'Hace 1 hora', leida: true },
  { id: 4, tipo: 'info', titulo: 'Documento técnico pendiente', mensaje: 'Hay una ficha técnica esperando validación en Calidad y conocimiento técnico.', tiempo: 'Hace 2 horas', leida: true },
];
