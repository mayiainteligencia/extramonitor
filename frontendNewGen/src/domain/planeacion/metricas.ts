// Reglas de semáforo — funciones puras, sin estado, para que Ejecutivo, Planeador y Producción
// usen siempre el mismo criterio. El semáforo siempre lleva etiqueta de texto además del color.

export type NivelSemaforo = 'verde' | 'amarillo' | 'rojo';

export const COLOR_SEMAFORO: Record<NivelSemaforo, string> = { verde: '#10B981', amarillo: '#F59E0B', rojo: '#EF4444' };
export const LABEL_SEMAFORO: Record<NivelSemaforo, string> = { verde: 'Al corriente', amarillo: 'Atención', rojo: 'Riesgo' };

export function diasEntre(desdeISO: string, hastaISO: string = new Date().toISOString().slice(0, 10)): number {
  const a = new Date(desdeISO).getTime(), b = new Date(hastaISO).getTime();
  return Math.round((b - a) / 86_400_000);
}

/** Cumplimiento de fecha comprometida de una orden: verde con holgura, amarillo cerca, rojo retrasada. */
export function semaforoFechaComprometida(diasParaVencer: number): NivelSemaforo {
  if (diasParaVencer > 3) return 'verde';
  if (diasParaVencer >= 0) return 'amarillo';
  return 'rojo';
}

/** Desviación de costo real frente a lo presupuestado: verde ≤5%, amarillo 5–15%, rojo >15%. */
export function semaforoDesviacion(desviacionPct: number): NivelSemaforo {
  const abs = Math.abs(desviacionPct);
  if (abs <= 5) return 'verde';
  if (abs <= 15) return 'amarillo';
  return 'rojo';
}

/** Scrap de un lote: verde ≤3%, amarillo 3–8%, rojo >8%. */
export function semaforoScrap(scrapPct: number): NivelSemaforo {
  if (scrapPct <= 3) return 'verde';
  if (scrapPct <= 8) return 'amarillo';
  return 'rojo';
}

// ── Controles de IA: qué nivel de autorización requiere cada tipo de acción (semáforo MAYIA) ──
// Catálogo fijo, no calculado. La IA es apoyo a la decisión, no un sistema autónomo de control de
// maquinaria: no libera programas, no autoriza cambios productivos ni compras por su cuenta.

export type AccionIA =
  | 'consulta' | 'reporte' | 'analisis'
  | 'simulacion_escenario' | 'recomendacion_plan'
  | 'liberacion_programa' | 'cambio_productivo' | 'compra' | 'modificacion_parametro_critico';

export const NIVEL_AUTORIZACION: Record<AccionIA, NivelSemaforo> = {
  consulta: 'verde', reporte: 'verde', analisis: 'verde',
  simulacion_escenario: 'amarillo', recomendacion_plan: 'amarillo',
  liberacion_programa: 'rojo', cambio_productivo: 'rojo', compra: 'rojo', modificacion_parametro_critico: 'rojo',
};

export const LABEL_AUTORIZACION: Record<NivelSemaforo, string> = {
  verde: 'Automático (consulta, reporte o análisis — verificación básica)', amarillo: 'Simulación o recomendación, requiere revisión técnica', rojo: 'Requiere autorización humana expresa',
};
