import type { Notificacion } from '../../domain/notificaciones/types';

export const NOTIFICACIONES_MOCK: Notificacion[] = [
  { id: 1, tipo: 'urgente', titulo: 'Factura vencida', mensaje: 'Hay facturas vencidas sin pago registrado. Revisa Finanzas → Cartera vencida.', tiempo: 'Hace 3 min', leida: false },
  { id: 2, tipo: 'alerta', titulo: 'Contrato por vencer', mensaje: 'Un contrato vence en menos de 30 días y no tiene renovación en gestión.', tiempo: 'Hace 22 min', leida: false },
  { id: 3, tipo: 'exito', titulo: 'Propuesta aprobada', mensaje: 'Dirección aprobó la renovación de Colegio Bilingüe Horizonte.', tiempo: 'Hace 1 hora', leida: true },
  { id: 4, tipo: 'info', titulo: 'Nueva propuesta pendiente', mensaje: 'Hay una cotización esperando aprobación en CRM.', tiempo: 'Hace 2 horas', leida: true },
];
