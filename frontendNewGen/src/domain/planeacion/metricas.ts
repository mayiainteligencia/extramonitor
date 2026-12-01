// Reglas de semáforo — funciones puras, sin estado, para que Ejecutiva, Finanzas,
// Experiencias, Reservas y Fidelización usen siempre el mismo criterio.
// Regla de control: estas funciones solo leen y clasifican (verde/amarillo/rojo).
// Nunca determinan un cobro ni confirman una reserva — eso lo hace el equipo a mano.

export type NivelSemaforo = 'verde' | 'amarillo' | 'rojo';

export const COLOR_SEMAFORO: Record<NivelSemaforo, string> = { verde: '#10B981', amarillo: '#F59E0B', rojo: '#EF4444' };
export const LABEL_SEMAFORO: Record<NivelSemaforo, string> = { verde: 'Al corriente', amarillo: 'Atención', rojo: 'Riesgo' };

export function diasEntre(desdeISO: string, hastaISO: string = new Date().toISOString().slice(0, 10)): number {
  const a = new Date(desdeISO).getTime(), b = new Date(hastaISO).getTime();
  return Math.round((b - a) / 86_400_000);
}

/** Saldo pendiente (cliente o proveedor): verde si no hay días vencidos, amarillo 1–30, rojo > 30. */
export function semaforoSaldo(diasVencido: number): NivelSemaforo {
  if (diasVencido <= 0) return 'verde';
  if (diasVencido <= 30) return 'amarillo';
  return 'rojo';
}

/** Viaje próximo sin servicios confirmados: verde si faltan >60 días, amarillo 30–60, rojo <30. */
export function semaforoViajeProximo(diasParaSalida: number): NivelSemaforo {
  if (diasParaSalida > 60) return 'verde';
  if (diasParaSalida >= 30) return 'amarillo';
  return 'rojo';
}

/** Seguimiento comercial: verde si hubo actividad reciente, amarillo 7–14 días sin tocarlo, rojo >14. */
export function semaforoSeguimiento(diasSinActividad: number): NivelSemaforo {
  if (diasSinActividad <= 7) return 'verde';
  if (diasSinActividad <= 14) return 'amarillo';
  return 'rojo';
}

// ── Controles de IA: qué nivel de autorización requiere cada tipo de acción ──
// Catálogo fijo, no calculado. Verde = puede generarlo solo; amarillo = requiere
// revisión de la asesora antes de salir; rojo = requiere autorización humana explícita.

export type AccionIA =
  | 'reporte' | 'organizacion' | 'borrador'
  | 'recomendacion' | 'propuesta_comercial'
  | 'pago' | 'reserva_vinculante' | 'cancelacion' | 'reembolso' | 'compromiso_contractual';

export const NIVEL_AUTORIZACION: Record<AccionIA, NivelSemaforo> = {
  reporte: 'verde', organizacion: 'verde', borrador: 'verde',
  recomendacion: 'amarillo', propuesta_comercial: 'amarillo',
  pago: 'rojo', reserva_vinculante: 'rojo', cancelacion: 'rojo', reembolso: 'rojo', compromiso_contractual: 'rojo',
};

export const LABEL_AUTORIZACION: Record<NivelSemaforo, string> = {
  verde: 'Automático', amarillo: 'Requiere revisión', rojo: 'Requiere autorización humana',
};
