// Reglas de semáforo — funciones puras, sin estado, para que Ejecutivo, Inventarios y Devoluciones
// usen siempre el mismo criterio.
// Regla de control: las alertas de la primera fase son por reglas y reportes de excepciones — la
// IA detecta inconsistencias y emite alertas, pero no cierra automáticamente diferencias físicas
// sin autorización.

export type NivelSemaforo = 'verde' | 'amarillo' | 'rojo';

export const COLOR_SEMAFORO: Record<NivelSemaforo, string> = { verde: '#10B981', amarillo: '#F59E0B', rojo: '#EF4444' };
export const LABEL_SEMAFORO: Record<NivelSemaforo, string> = { verde: 'Al corriente', amarillo: 'Atención', rojo: 'Riesgo' };

export function diasEntre(desdeISO: string, hastaISO: string = new Date().toISOString().slice(0, 10)): number {
  const a = new Date(desdeISO).getTime(), b = new Date(hastaISO).getTime();
  return Math.round((b - a) / 86_400_000);
}

/** Devolución esperada y no recibida: verde si no hay días vencidos, amarillo 1–3, rojo > 3 (el
 * equipo debe reintegrarse rápido para el siguiente evento). */
export function semaforoDevolucion(diasVencido: number): NivelSemaforo {
  if (diasVencido <= 0) return 'verde';
  if (diasVencido <= 3) return 'amarillo';
  return 'rojo';
}

/** Mantenimiento o incidencia sin resolver: verde ≤7 días, amarillo 8–15, rojo >15. */
export function semaforoAntiguedad(diasAbierta: number): NivelSemaforo {
  if (diasAbierta <= 7) return 'verde';
  if (diasAbierta <= 15) return 'amarillo';
  return 'rojo';
}

/** Cumplimiento de fecha programada de un evento o mantenimiento: verde con holgura, amarillo cerca, rojo retrasado. */
export function semaforoFechaProgramada(diasParaVencer: number): NivelSemaforo {
  if (diasParaVencer > 2) return 'verde';
  if (diasParaVencer >= 0) return 'amarillo';
  return 'rojo';
}

// ── Controles de IA: qué nivel de autorización requiere cada tipo de acción (semáforo MAYIA) ──
// Catálogo fijo, no calculado. El personal valida y autoriza los movimientos de equipo; la IA no
// confirma disponibilidad ni precios no verificados y trabaja con tarifas y condiciones
// autorizadas. La IA no accede a información que exceda los permisos del usuario.

export type AccionIA =
  | 'consulta' | 'reporte' | 'alerta_regla'
  | 'recomendacion_asignacion' | 'recomendacion_mantenimiento' | 'recomendacion_reposicion'
  | 'baja_activo' | 'ajuste_inventario' | 'compromiso_comercial' | 'inversion';

export const NIVEL_AUTORIZACION: Record<AccionIA, NivelSemaforo> = {
  consulta: 'verde', reporte: 'verde', alerta_regla: 'verde',
  recomendacion_asignacion: 'amarillo', recomendacion_mantenimiento: 'amarillo', recomendacion_reposicion: 'amarillo',
  baja_activo: 'rojo', ajuste_inventario: 'rojo', compromiso_comercial: 'rojo', inversion: 'rojo',
};

export const LABEL_AUTORIZACION: Record<NivelSemaforo, string> = {
  verde: 'Automático (consulta, reporte o alerta por reglas)', amarillo: 'Recomendación, requiere supervisión', rojo: 'Requiere autorización humana',
};
