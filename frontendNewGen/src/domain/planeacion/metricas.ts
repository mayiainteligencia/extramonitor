// Reglas de semáforo — funciones puras, sin estado, para que Ejecutiva, Cobranza, Facturación y
// Costeo usen siempre el mismo criterio.
// Regla de control: alertas de vencimiento o de margen son reglas convencionales, no juicios ni
// predicciones — la predicción de retrasos de pago es etapa posterior ("pend").

export type NivelSemaforo = 'verde' | 'amarillo' | 'rojo';

export const COLOR_SEMAFORO: Record<NivelSemaforo, string> = { verde: '#10B981', amarillo: '#F59E0B', rojo: '#EF4444' };
export const LABEL_SEMAFORO: Record<NivelSemaforo, string> = { verde: 'Al corriente', amarillo: 'Atención', rojo: 'Riesgo' };

export function diasEntre(desdeISO: string, hastaISO: string = new Date().toISOString().slice(0, 10)): number {
  const a = new Date(desdeISO).getTime(), b = new Date(hastaISO).getTime();
  return Math.round((b - a) / 86_400_000);
}

/** Factura u obligación vencida: verde si no hay días vencidos, amarillo 1–15, rojo > 15. */
export function semaforoVencimiento(diasVencido: number): NivelSemaforo {
  if (diasVencido <= 0) return 'verde';
  if (diasVencido <= 15) return 'amarillo';
  return 'rojo';
}

/** Antigüedad de cartera o de una incidencia sin resolver: verde ≤7 días, amarillo 8–15, rojo >15. */
export function semaforoAntiguedad(diasAbierta: number): NivelSemaforo {
  if (diasAbierta <= 7) return 'verde';
  if (diasAbierta <= 15) return 'amarillo';
  return 'rojo';
}

/** Margen real de una operación frente al margen objetivo: verde en objetivo, amarillo cerca,
 * rojo por debajo del 80% del objetivo (operación bajo margen). */
export function semaforoMargen(margenPct: number, objetivoPct: number): NivelSemaforo {
  if (margenPct < objetivoPct * 0.8) return 'rojo';
  if (margenPct < objetivoPct) return 'amarillo';
  return 'verde';
}

/** Cumplimiento de fecha estimada de liberación/embarque: verde con holgura, amarillo cerca, rojo retrasada. */
export function semaforoFechaEntrega(diasParaVencer: number): NivelSemaforo {
  if (diasParaVencer > 5) return 'verde';
  if (diasParaVencer >= 0) return 'amarillo';
  return 'rojo';
}

// ── Controles de IA: qué nivel de autorización requiere cada tipo de acción ──
// Catálogo fijo, no calculado. La IA no inventa fletes vigentes, tarifas, recargos ni condiciones
// internacionales, no modifica precios, no emite ni cancela/refactura CFDI, y no ejecuta pagos sin
// autorización. El cálculo fiscal y la emisión/cancelación de CFDI se mantienen en sistemas
// autorizados y bajo revisión competente. Los tipos de cambio nunca se determinan sin fuente
// verificable. Los escenarios de tarifas son simulaciones, no predicciones confiables.

export type AccionIA =
  | 'resumen' | 'organizacion' | 'alerta_cobranza' | 'alerta_facturacion'
  | 'escenario_tarifa' | 'comunicacion_cliente' | 'prediccion_retraso_pago'
  | 'emision_factura' | 'modificacion_precios' | 'ejecucion_pagos'
  | 'cancelacion_refacturacion_cfdi' | 'tarifas_vigentes' | 'tipo_cambio';

export const NIVEL_AUTORIZACION: Record<AccionIA, NivelSemaforo> = {
  resumen: 'verde', organizacion: 'verde', alerta_cobranza: 'verde', alerta_facturacion: 'verde',
  escenario_tarifa: 'amarillo', comunicacion_cliente: 'amarillo', prediccion_retraso_pago: 'amarillo',
  emision_factura: 'rojo', modificacion_precios: 'rojo', ejecucion_pagos: 'rojo',
  cancelacion_refacturacion_cfdi: 'rojo', tarifas_vigentes: 'rojo', tipo_cambio: 'rojo',
};

export const LABEL_AUTORIZACION: Record<NivelSemaforo, string> = {
  verde: 'Automático (regla convencional)', amarillo: 'Borrador/simulación, requiere validación', rojo: 'Requiere autorización humana',
};
