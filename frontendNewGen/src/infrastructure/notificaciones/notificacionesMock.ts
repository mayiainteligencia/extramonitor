import type { Notificacion } from '../../domain/notificaciones/types';

export const NOTIFICACIONES_MOCK: Notificacion[] = [
  { id: 1, tipo: 'alerta', titulo: 'Stock en reorden / agotado', mensaje: 'Hay refacciones y llantas por debajo del mínimo. Revisa Inventarios y compras → Faltantes.', tiempo: 'Hace 4 min', leida: false },
  { id: 2, tipo: 'alerta', titulo: 'Pedidos esperando proveedor', mensaje: 'Los pedidos P-0006 y P-0007 están en espera de proveedor con stock apartado.', tiempo: 'Hace 18 min', leida: false },
  { id: 3, tipo: 'exito', titulo: 'Vale de almacén registrado', mensaje: 'Se registró el movimiento VALE-0048 para la orden OT-2026-04.', tiempo: 'Hace 1 hora', leida: true },
  { id: 4, tipo: 'info', titulo: 'Contrato de renta próximo a vencer', mensaje: 'El contrato CR1 vence el 20 de diciembre. Revisa Renta y mantenimiento → Contratos y periodos.', tiempo: 'Hace 2 horas', leida: true },
];
