// Reglas de semáforo — funciones puras, sin estado, para que Ejecutiva, Alertas y
// Horas usen siempre el mismo criterio.
// Regla de control: estas funciones son reglas verificables (fechas, estados), nunca
// un juicio sobre la calidad técnica de la auditoría.

export type NivelSemaforo = 'verde' | 'amarillo' | 'rojo';

export const COLOR_SEMAFORO: Record<NivelSemaforo, string> = { verde: '#10B981', amarillo: '#F59E0B', rojo: '#EF4444' };
export const LABEL_SEMAFORO: Record<NivelSemaforo, string> = { verde: 'Al corriente', amarillo: 'Atención', rojo: 'Riesgo' };

export function diasEntre(desdeISO: string, hastaISO: string = new Date().toISOString().slice(0, 10)): number {
  const a = new Date(desdeISO).getTime(), b = new Date(hastaISO).getTime();
  return Math.round((b - a) / 86_400_000);
}

/** Cumplimiento de fecha comprometida: verde si falta holgura, amarillo cerca, rojo vencida. */
export function semaforoFecha(diasParaVencer: number): NivelSemaforo {
  if (diasParaVencer > 5) return 'verde';
  if (diasParaVencer >= 0) return 'amarillo';
  return 'rojo';
}

/** Desviación de horas (registradas vs. presupuestadas), en %: verde dentro de rango, amarillo leve, rojo fuera de rango. */
export function semaforoDesviacionHoras(pctDesviacion: number): NivelSemaforo {
  if (pctDesviacion <= 10) return 'verde';
  if (pctDesviacion <= 25) return 'amarillo';
  return 'rojo';
}

/** Carga de trabajo de un colaborador frente a sus horas disponibles: verde holgado, amarillo ajustado, rojo saturado. */
export function semaforoCarga(pctUtilizacion: number): NivelSemaforo {
  if (pctUtilizacion <= 85) return 'verde';
  if (pctUtilizacion <= 100) return 'amarillo';
  return 'rojo';
}

// ── Controles de IA: qué nivel de autorización requiere cada tipo de acción ──
// Catálogo fijo, no calculado. La IA nunca aprueba conclusión técnica ni declara
// una revisión concluida — solo resume y explica desviaciones sobre datos autorizados.

export type AccionIA =
  | 'resumen' | 'explicacion_desviacion' | 'organizacion'
  | 'alerta_fecha' | 'alerta_estado'
  | 'conclusion_tecnica_rubro' | 'cierre_revision' | 'aprobacion_papel_trabajo' | 'comunicacion_cliente';

export const NIVEL_AUTORIZACION: Record<AccionIA, NivelSemaforo> = {
  resumen: 'verde', explicacion_desviacion: 'verde', organizacion: 'verde',
  alerta_fecha: 'amarillo', alerta_estado: 'amarillo',
  conclusion_tecnica_rubro: 'rojo', cierre_revision: 'rojo', aprobacion_papel_trabajo: 'rojo', comunicacion_cliente: 'rojo',
};

export const LABEL_AUTORIZACION: Record<NivelSemaforo, string> = {
  verde: 'Automático', amarillo: 'Regla verificable, requiere lectura', rojo: 'Requiere autorización humana',
};
