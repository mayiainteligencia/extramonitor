// Reglas de semáforo — funciones puras, sin estado, para que Ejecutiva, Inventarios, Compras y
// Calidad usen siempre el mismo criterio.
// Regla de control: alertas por vencimiento, antigüedad o nivel de existencias son reglas
// convencionales, no juicios ni predicciones — no hay datos históricos validados para eso.

export type NivelSemaforo = 'verde' | 'amarillo' | 'rojo';

export const COLOR_SEMAFORO: Record<NivelSemaforo, string> = { verde: '#10B981', amarillo: '#F59E0B', rojo: '#EF4444' };
export const LABEL_SEMAFORO: Record<NivelSemaforo, string> = { verde: 'Al corriente', amarillo: 'Atención', rojo: 'Riesgo' };

export function diasEntre(desdeISO: string, hastaISO: string = new Date().toISOString().slice(0, 10)): number {
  const a = new Date(desdeISO).getTime(), b = new Date(hastaISO).getTime();
  return Math.round((b - a) / 86_400_000);
}

/** Documento de calidad vencido: verde si no hay días vencidos, amarillo 1–15, rojo > 15. */
export function semaforoVencimiento(diasVencido: number): NivelSemaforo {
  if (diasVencido <= 0) return 'verde';
  if (diasVencido <= 15) return 'amarillo';
  return 'rojo';
}

/** No conformidad sin resolver: verde ≤7 días, amarillo 8–15, rojo >15. */
export function semaforoAntiguedad(diasAbierta: number): NivelSemaforo {
  if (diasAbierta <= 7) return 'verde';
  if (diasAbierta <= 15) return 'amarillo';
  return 'rojo';
}

/** Nivel de existencias de un material frente a su mínimo/máximo: verde en rango, amarillo cerca del
 * mínimo, rojo por debajo del mínimo (riesgo de desabasto). */
export function semaforoStock(stock: number, minimo: number): NivelSemaforo {
  if (stock < minimo) return 'rojo';
  if (stock < minimo * 1.2) return 'amarillo';
  return 'verde';
}

/** Cumplimiento de fecha estimada de entrega de una compra: verde con holgura, amarillo cerca, rojo retrasada. */
export function semaforoFechaCompra(diasParaVencer: number): NivelSemaforo {
  if (diasParaVencer > 5) return 'verde';
  if (diasParaVencer >= 0) return 'amarillo';
  return 'rojo';
}

// ── Controles de IA: qué nivel de autorización requiere cada tipo de acción ──
// Catálogo fijo, no calculado. La IA no inventa cantidades, formulaciones, especificaciones ni
// costos; los cálculos monetarios usan fórmulas verificables, nunca un juicio de IA. Nada se decide
// de forma autónoma sobre formulaciones, materiales críticos, calidad, precios, compras de alto
// valor, inversiones, contrataciones ni compromisos contractuales.

export type AccionIA =
  | 'resumen' | 'organizacion' | 'alerta_vencimiento' | 'alerta_stock'
  | 'recomendacion_reposicion' | 'mensaje_seguimiento'
  | 'formulacion_material_critico' | 'aprobacion_calidad' | 'precios'
  | 'compras_alto_valor' | 'inversion_contratacion' | 'compromiso_contractual';

export const NIVEL_AUTORIZACION: Record<AccionIA, NivelSemaforo> = {
  resumen: 'verde', organizacion: 'verde', alerta_vencimiento: 'verde', alerta_stock: 'verde',
  recomendacion_reposicion: 'amarillo', mensaje_seguimiento: 'amarillo',
  formulacion_material_critico: 'rojo', aprobacion_calidad: 'rojo', precios: 'rojo',
  compras_alto_valor: 'rojo', inversion_contratacion: 'rojo', compromiso_contractual: 'rojo',
};

export const LABEL_AUTORIZACION: Record<NivelSemaforo, string> = {
  verde: 'Automático (regla convencional)', amarillo: 'Borrador, requiere validación', rojo: 'Requiere autorización humana',
};
