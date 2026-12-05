import type { Notificacion } from '../../domain/notificaciones/types';

export const NOTIFICACIONES_MOCK: Notificacion[] = [
  { id: 1, tipo: 'urgente', titulo: 'Pago a proveedor vencido', mensaje: 'Hay un pago a Transportes Fronterizos SA vencido. Revisa Finanzas y liquidez → Cuentas por pagar.', tiempo: 'Hace 3 min', leida: false },
  { id: 2, tipo: 'alerta', titulo: 'Factura rechazada', mensaje: 'Una factura fue rechazada por el cliente y requiere refacturación.', tiempo: 'Hace 22 min', leida: false },
  { id: 3, tipo: 'exito', titulo: 'Operación conciliada', mensaje: 'La operación OP3 quedó conciliada y lista para facturar.', tiempo: 'Hace 1 hora', leida: true },
  { id: 4, tipo: 'info', titulo: 'Autorización pendiente', mensaje: 'Hay un cargo extraordinario esperando autorización en Operación y seguimiento logístico.', tiempo: 'Hace 2 horas', leida: true },
];
