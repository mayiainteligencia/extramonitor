// Reglas de semáforo — funciones puras, sin estado, para que Ejecutivo, CRM y Proyectos usen
// siempre el mismo criterio. El naranja de marca se parece al ámbar de alerta: el semáforo y las
// alertas siempre llevan etiqueta de texto además del color.

export type NivelSemaforo = 'verde' | 'amarillo' | 'rojo';

export const COLOR_SEMAFORO: Record<NivelSemaforo, string> = { verde: '#10B981', amarillo: '#F59E0B', rojo: '#EF4444' };
export const LABEL_SEMAFORO: Record<NivelSemaforo, string> = { verde: 'Al corriente', amarillo: 'Atención', rojo: 'Riesgo' };

export function diasEntre(desdeISO: string, hastaISO: string = new Date().toISOString().slice(0, 10)): number {
  const a = new Date(desdeISO).getTime(), b = new Date(hastaISO).getTime();
  return Math.round((b - a) / 86_400_000);
}

/** Oportunidad sin actividad reciente: verde ≤7 días, amarillo 8–15, rojo >15. */
export function semaforoSeguimiento(diasSinActividad: number): NivelSemaforo {
  if (diasSinActividad <= 7) return 'verde';
  if (diasSinActividad <= 15) return 'amarillo';
  return 'rojo';
}

/** Cumplimiento de fecha comprometida de un proyecto: verde con holgura, amarillo cerca, rojo retrasado. */
export function semaforoFechaComprometida(diasParaVencer: number): NivelSemaforo {
  if (diasParaVencer > 5) return 'verde';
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

// ── Controles de IA: qué nivel de autorización requiere cada tipo de acción (semáforo MAYIA) ──
// Catálogo fijo, no calculado. La IA prepara borradores y no envía cotizaciones ni respuestas a
// clientes sin aprobación; no inventa precios, disponibilidad ni especificaciones — trabaja con
// catálogos y condiciones autorizados.

export type AccionIA =
  | 'consulta' | 'reporte' | 'alerta_regla' | 'clasificacion_documental'
  | 'borrador_cotizacion' | 'borrador_respuesta' | 'segmentacion_priorizacion'
  | 'calculo_estructural' | 'capacidad_carga' | 'especificacion_seguridad' | 'precios_condiciones' | 'compromiso_comercial' | 'asunto_legal_fiscal';

export const NIVEL_AUTORIZACION: Record<AccionIA, NivelSemaforo> = {
  consulta: 'verde', reporte: 'verde', alerta_regla: 'verde', clasificacion_documental: 'verde',
  borrador_cotizacion: 'amarillo', borrador_respuesta: 'amarillo', segmentacion_priorizacion: 'amarillo',
  calculo_estructural: 'rojo', capacidad_carga: 'rojo', especificacion_seguridad: 'rojo', precios_condiciones: 'rojo', compromiso_comercial: 'rojo', asunto_legal_fiscal: 'rojo',
};

export const LABEL_AUTORIZACION: Record<NivelSemaforo, string> = {
  verde: 'Automático (consulta, reporte o alerta por reglas)', amarillo: 'Borrador, requiere supervisión de personal autorizado', rojo: 'Requiere validación humana especializada',
};
