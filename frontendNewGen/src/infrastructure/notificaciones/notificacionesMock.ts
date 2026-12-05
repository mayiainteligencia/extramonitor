import type { Notificacion } from '../../domain/notificaciones/types';

export const NOTIFICACIONES_MOCK: Notificacion[] = [
  { id: 1, tipo: 'urgente', titulo: 'Faltante de refacción', mensaje: 'El kit de frenos delanteros está por debajo del mínimo. Revisa Inventarios y compras → Faltantes.', tiempo: 'Hace 3 min', leida: false },
  { id: 2, tipo: 'alerta', titulo: 'Trabajo adicional pendiente', mensaje: 'Hay un trabajo adicional esperando autorización en Órdenes y servicio técnico.', tiempo: 'Hace 22 min', leida: false },
  { id: 3, tipo: 'exito', titulo: 'Orden concluida', mensaje: 'La orden OT3 quedó concluida y lista para facturar.', tiempo: 'Hace 1 hora', leida: true },
  { id: 4, tipo: 'info', titulo: 'Contrato de renta próximo a vencer', mensaje: 'Un contrato de renta está próximo a vencer. Revisa Renta y mantenimiento → Contratos y periodos.', tiempo: 'Hace 2 horas', leida: true },
];
