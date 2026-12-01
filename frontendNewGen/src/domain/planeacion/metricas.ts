// Reglas de semáforo — funciones puras, sin estado, para que Ejecutiva, Finanzas,
// Académica y Renovaciones usen siempre el mismo criterio.
// Regla de control: estas funciones solo leen y clasifican (verde/ámbar/rojo).
// Nunca determinan una deuda ni modifican un pago — eso lo hace Finanzas a mano.

export type NivelSemaforo = 'verde' | 'ambar' | 'rojo';

export const COLOR_SEMAFORO: Record<NivelSemaforo, string> = { verde: '#10B981', ambar: '#F59E0B', rojo: '#EF4444' };
export const LABEL_SEMAFORO: Record<NivelSemaforo, string> = { verde: 'Al corriente', ambar: 'Atención', rojo: 'Riesgo' };

export function diasEntre(desdeISO: string, hastaISO: string = new Date().toISOString().slice(0, 10)): number {
  const a = new Date(desdeISO).getTime(), b = new Date(hastaISO).getTime();
  return Math.round((b - a) / 86_400_000);
}

/** Cartera vencida: verde si no hay días vencidos, ámbar 1–30, rojo > 30. */
export function semaforoCartera(diasVencido: number): NivelSemaforo {
  if (diasVencido <= 0) return 'verde';
  if (diasVencido <= 30) return 'ambar';
  return 'rojo';
}

/** Asistencia de un participante/grupo: verde ≥90%, ámbar 75–90%, rojo <75%. */
export function semaforoAsistencia(pct: number): NivelSemaforo {
  if (pct >= 90) return 'verde';
  if (pct >= 75) return 'ambar';
  return 'rojo';
}

/** Renovación: verde si faltan >60 días, ámbar 30–60, rojo <30 o ya vencida. */
export function semaforoRenovacion(diasParaVencer: number): NivelSemaforo {
  if (diasParaVencer > 60) return 'verde';
  if (diasParaVencer >= 30) return 'ambar';
  return 'rojo';
}

/** Seguimiento comercial: verde si hubo actividad reciente, ámbar 7–14 días sin tocarlo, rojo >14. */
export function semaforoSeguimiento(diasSinActividad: number): NivelSemaforo {
  if (diasSinActividad <= 7) return 'verde';
  if (diasSinActividad <= 14) return 'ambar';
  return 'rojo';
}
