import type { Notificacion } from '../../domain/notificaciones/types';

export const NOTIFICACIONES_MOCK: Notificacion[] = [
  { id: 1, tipo: 'urgente', titulo: 'Renovación en riesgo', mensaje: 'Una póliza está a 30 días o menos de su vencimiento sin gestión confirmada. Revisa Cartera y renovaciones → Calendario de vencimientos.', tiempo: 'Hace 3 min', leida: false },
  { id: 2, tipo: 'alerta', titulo: 'Documentos faltantes', mensaje: 'Un expediente de siniestro tiene requisitos sin entregar.', tiempo: 'Hace 22 min', leida: false },
  { id: 3, tipo: 'exito', titulo: 'Comparativo aprobado', mensaje: 'Dirección aprobó un comparativo y quedó listo para enviarse al cliente.', tiempo: 'Hace 1 hora', leida: true },
  { id: 4, tipo: 'info', titulo: 'Revisión pendiente', mensaje: 'Hay una revisión y autorización humana pendiente en Siniestros y expedientes.', tiempo: 'Hace 2 horas', leida: true },
];
