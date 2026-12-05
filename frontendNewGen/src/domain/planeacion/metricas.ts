// Reglas de semáforo — funciones puras, sin estado, para que Ejecutivo, Proyectos y Compras usen
// siempre el mismo criterio.
// Regla de control: la estimación de costos usa reglas verificables, no la IA — sin decisiones
// autónomas sobre especificaciones de seguridad, calibración, pagos o precios.

export type NivelSemaforo = 'verde' | 'amarillo' | 'rojo';

export const COLOR_SEMAFORO: Record<NivelSemaforo, string> = { verde: '#10B981', amarillo: '#F59E0B', rojo: '#EF4444' };
export const LABEL_SEMAFORO: Record<NivelSemaforo, string> = { verde: 'Al corriente', amarillo: 'Atención', rojo: 'Riesgo' };

export function diasEntre(desdeISO: string, hastaISO: string = new Date().toISOString().slice(0, 10)): number {
  const a = new Date(desdeISO).getTime(), b = new Date(hastaISO).getTime();
  return Math.round((b - a) / 86_400_000);
}

/** Cuenta por cobrar o pago programado vencido: verde si no hay días vencidos, amarillo 1–15, rojo > 15. */
export function semaforoVencimiento(diasVencido: number): NivelSemaforo {
  if (diasVencido <= 0) return 'verde';
  if (diasVencido <= 15) return 'amarillo';
  return 'rojo';
}

/** Incidencia o actividad de proyecto sin resolver: verde ≤7 días, amarillo 8–15, rojo >15. */
export function semaforoAntiguedad(diasAbierta: number): NivelSemaforo {
  if (diasAbierta <= 7) return 'verde';
  if (diasAbierta <= 15) return 'amarillo';
  return 'rojo';
}

/** Existencia de un material frente a su mínimo implícito (crítico): rojo si es crítico y la
 * vigencia de costo ya venció, amarillo si vence en ≤15 días, verde en el resto. */
export function semaforoMaterial(diasParaVencerVigencia: number, critico: boolean): NivelSemaforo {
  if (diasParaVencerVigencia < 0) return critico ? 'rojo' : 'amarillo';
  if (diasParaVencerVigencia <= 15) return 'amarillo';
  return 'verde';
}

/** Cumplimiento de fecha comprometida de un proyecto o pedido de compra: verde con holgura, amarillo cerca, rojo retrasado. */
export function semaforoFechaComprometida(diasParaVencer: number): NivelSemaforo {
  if (diasParaVencer > 5) return 'verde';
  if (diasParaVencer >= 0) return 'amarillo';
  return 'rojo';
}

/** Margen real frente al previsto: rojo si cae por debajo del 80% del previsto, amarillo si no
 * alcanza el previsto, verde en el resto. */
export function semaforoMargen(margenRealPct: number, margenPrevistoPct: number): NivelSemaforo {
  if (margenRealPct < margenPrevistoPct * 0.8) return 'rojo';
  if (margenRealPct < margenPrevistoPct) return 'amarillo';
  return 'verde';
}

// ── Controles de IA: qué nivel de autorización requiere cada tipo de acción ──
// Catálogo fijo, no calculado. La IA no modifica automáticamente precios autorizados, listas de
// materiales críticas, resultados de calibración, registros contables ni especificaciones
// técnicas. Toda acción con impacto económico, legal o técnico requiere permisos y aprobación
// humana, y la plataforma permite reconstruir qué información se usó, qué recomendó la IA y quién
// autorizó la decisión final.

export type AccionIA =
  | 'resumen' | 'organizacion' | 'alerta_regla'
  | 'borrador_tecnico' | 'estimacion_costos' | 'priorizacion_seguimiento'
  | 'seleccion_materiales' | 'validacion_diseno' | 'precios_descuentos' | 'calibracion_metrologica' | 'condiciones_contractuales';

export const NIVEL_AUTORIZACION: Record<AccionIA, NivelSemaforo> = {
  resumen: 'verde', organizacion: 'verde', alerta_regla: 'verde',
  borrador_tecnico: 'amarillo', estimacion_costos: 'amarillo', priorizacion_seguimiento: 'amarillo',
  seleccion_materiales: 'rojo', validacion_diseno: 'rojo', precios_descuentos: 'rojo', calibracion_metrologica: 'rojo', condiciones_contractuales: 'rojo',
};

export const LABEL_AUTORIZACION: Record<NivelSemaforo, string> = {
  verde: 'Automático (consulta, reporte o alerta por reglas)', amarillo: 'Borrador, requiere revisión técnica o comercial', rojo: 'Requiere autorización humana bajo supervisión',
};
