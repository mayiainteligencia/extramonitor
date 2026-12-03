import type { Notificacion } from '../../domain/notificaciones/types';

export const NOTIFICACIONES_MOCK: Notificacion[] = [
  { id: 1, tipo: 'urgente', titulo: 'Factura vencida', mensaje: 'Hay una factura vencida sin cobro registrado. Revisa Finanzas → Cuentas por cobrar.', tiempo: 'Hace 3 min', leida: false },
  { id: 2, tipo: 'alerta', titulo: 'Cotización sin contacto reciente', mensaje: 'Una cotización lleva más de 15 días sin seguimiento registrado.', tiempo: 'Hace 22 min', leida: false },
  { id: 3, tipo: 'exito', titulo: 'Cotización aceptada', mensaje: 'El cliente Constructora Centro-Bajío aceptó la cotización de soporte de bombeo.', tiempo: 'Hace 1 hora', leida: true },
  { id: 4, tipo: 'info', titulo: 'Borrador técnico pendiente', mensaje: 'Hay un borrador de cotización esperando validación técnica en Cotizador industrial.', tiempo: 'Hace 2 horas', leida: true },
];
