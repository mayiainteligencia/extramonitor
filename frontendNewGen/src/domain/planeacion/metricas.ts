// Reglas de semáforo — funciones puras, sin estado, para que Ejecutiva, Finanzas y
// Pedidos y producción usen siempre el mismo criterio.
// Regla de control: alertas por vencimiento o antigüedad son reglas convencionales,
// no juicios ni predicciones — no hay datos históricos validados para eso.

export type NivelSemaforo = 'verde' | 'amarillo' | 'rojo';

export const COLOR_SEMAFORO: Record<NivelSemaforo, string> = { verde: '#10B981', amarillo: '#F59E0B', rojo: '#EF4444' };
export const LABEL_SEMAFORO: Record<NivelSemaforo, string> = { verde: 'Al corriente', amarillo: 'Atención', rojo: 'Riesgo' };

export function diasEntre(desdeISO: string, hastaISO: string = new Date().toISOString().slice(0, 10)): number {
  const a = new Date(desdeISO).getTime(), b = new Date(hastaISO).getTime();
  return Math.round((b - a) / 86_400_000);
}

/** Factura/cuenta por pagar vencida: verde si no hay días vencidos, amarillo 1–15, rojo > 15. */
export function semaforoVencimiento(diasVencido: number): NivelSemaforo {
  if (diasVencido <= 0) return 'verde';
  if (diasVencido <= 15) return 'amarillo';
  return 'rojo';
}

/** Antigüedad de una oportunidad/cotización sin contacto: verde ≤7 días, amarillo 8–15, rojo >15. */
export function semaforoAntiguedad(diasSinContacto: number): NivelSemaforo {
  if (diasSinContacto <= 7) return 'verde';
  if (diasSinContacto <= 15) return 'amarillo';
  return 'rojo';
}

/** Cumplimiento de fecha comprometida de un pedido: verde con holgura, amarillo cerca, rojo vencida. */
export function semaforoFechaPedido(diasParaVencer: number): NivelSemaforo {
  if (diasParaVencer > 5) return 'verde';
  if (diasParaVencer >= 0) return 'amarillo';
  return 'rojo';
}

// ── Controles de IA: qué nivel de autorización requiere cada tipo de acción ──
// Catálogo fijo, no calculado. La IA no inventa cantidades, tolerancias,
// especificaciones ni costos; los cálculos monetarios usan fórmulas verificables,
// nunca un juicio de IA.

export type AccionIA =
  | 'resumen' | 'organizacion' | 'alerta_vencimiento' | 'alerta_antiguedad'
  | 'recomendacion_comercial' | 'mensaje_seguimiento'
  | 'validacion_tecnica_cotizacion' | 'compromiso_produccion';

export const NIVEL_AUTORIZACION: Record<AccionIA, NivelSemaforo> = {
  resumen: 'verde', organizacion: 'verde', alerta_vencimiento: 'verde', alerta_antiguedad: 'verde',
  recomendacion_comercial: 'amarillo', mensaje_seguimiento: 'amarillo',
  validacion_tecnica_cotizacion: 'rojo', compromiso_produccion: 'rojo',
};

export const LABEL_AUTORIZACION: Record<NivelSemaforo, string> = {
  verde: 'Automático (regla convencional)', amarillo: 'Borrador, requiere validación', rojo: 'Requiere autorización humana',
};
