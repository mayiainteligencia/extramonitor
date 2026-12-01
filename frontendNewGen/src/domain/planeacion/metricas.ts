// Reglas de semáforo — funciones puras, sin estado, para que Ejecutiva, Inventarios y
// Producción usen siempre el mismo criterio.
// Regla de control: estas funciones solo leen y clasifican (verde/amarillo/rojo).
// No determinan disponibilidad inventada ni autorizan nada por sí solas.

export type NivelSemaforo = 'verde' | 'amarillo' | 'rojo';

export const COLOR_SEMAFORO: Record<NivelSemaforo, string> = { verde: '#10B981', amarillo: '#F59E0B', rojo: '#EF4444' };
export const LABEL_SEMAFORO: Record<NivelSemaforo, string> = { verde: 'Al corriente', amarillo: 'Atención', rojo: 'Riesgo' };

export function diasEntre(desdeISO: string, hastaISO: string = new Date().toISOString().slice(0, 10)): number {
  const a = new Date(desdeISO).getTime(), b = new Date(hastaISO).getTime();
  return Math.round((b - a) / 86_400_000);
}

/** Disponibilidad de inventario frente al mínimo: verde si sobra holgura, amarillo cerca del mínimo, rojo bajo mínimo. */
export function semaforoInventario(disponible: number, minimo: number): NivelSemaforo {
  if (minimo <= 0) return 'verde';
  const pct = disponible / minimo;
  if (pct >= 1.5) return 'verde';
  if (pct >= 1) return 'amarillo';
  return 'rojo';
}

/** Cumplimiento de una orden de producción: verde a tiempo, amarillo en riesgo (0–3 días de retraso), rojo retrasada. */
export function semaforoOrden(diasRetraso: number): NivelSemaforo {
  if (diasRetraso <= 0) return 'verde';
  if (diasRetraso <= 3) return 'amarillo';
  return 'rojo';
}

/** Desviación de costo/margen de un modelo frente a lo planeado: verde dentro de rango, amarillo leve, rojo fuera de rango. */
export function semaforoDesviacion(pctDesviacion: number): NivelSemaforo {
  const abs = Math.abs(pctDesviacion);
  if (abs <= 5) return 'verde';
  if (abs <= 15) return 'amarillo';
  return 'rojo';
}

// ── Controles de IA: qué nivel de autorización requiere cada tipo de acción ──
// Catálogo fijo, no calculado. El diseño asistido es apoyo, no decide solo; las
// recomendaciones de producción, inventario y precios siempre pasan por una persona.

export type AccionIA =
  | 'reporte' | 'organizacion' | 'concepto_diseno'
  | 'recomendacion_produccion' | 'recomendacion_inventario' | 'recomendacion_precio'
  | 'aprobacion_diseno' | 'orden_produccion_vinculante' | 'ajuste_precio_vinculante';

export const NIVEL_AUTORIZACION: Record<AccionIA, NivelSemaforo> = {
  reporte: 'verde', organizacion: 'verde', concepto_diseno: 'verde',
  recomendacion_produccion: 'amarillo', recomendacion_inventario: 'amarillo', recomendacion_precio: 'amarillo',
  aprobacion_diseno: 'rojo', orden_produccion_vinculante: 'rojo', ajuste_precio_vinculante: 'rojo',
};

export const LABEL_AUTORIZACION: Record<NivelSemaforo, string> = {
  verde: 'Automático', amarillo: 'Requiere validación técnica', rojo: 'Requiere autorización humana',
};
