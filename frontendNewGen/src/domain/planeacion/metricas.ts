// Reglas de semáforo — funciones puras, sin estado, para que Ejecutivo, Cartera y Siniestros
// usen siempre el mismo criterio.
// Regla de control: la alerta de renovación se resuelve con reglas (60 y 30 días antes), nunca
// con una predicción — no hay retención histórica validada, comparación de tarifas de mercado ni
// ROI con base disponible ("pend").

export type NivelSemaforo = 'verde' | 'amarillo' | 'rojo';

export const COLOR_SEMAFORO: Record<NivelSemaforo, string> = { verde: '#10B981', amarillo: '#F59E0B', rojo: '#EF4444' };
export const LABEL_SEMAFORO: Record<NivelSemaforo, string> = { verde: 'Al corriente', amarillo: 'Atención', rojo: 'Riesgo' };

export function diasEntre(desdeISO: string, hastaISO: string = new Date().toISOString().slice(0, 10)): number {
  const a = new Date(desdeISO).getTime(), b = new Date(hastaISO).getTime();
  return Math.round((b - a) / 86_400_000);
}

/** Alertas de renovación a 60 y 30 días antes del vencimiento de la póliza. */
export function semaforoRenovacion(diasParaVencer: number): NivelSemaforo {
  if (diasParaVencer <= 30) return 'rojo';
  if (diasParaVencer <= 60) return 'amarillo';
  return 'verde';
}

/** Expediente de siniestro o requisito sin resolver: verde ≤7 días, amarillo 8–15, rojo >15. */
export function semaforoAntiguedad(diasAbierta: number): NivelSemaforo {
  if (diasAbierta <= 7) return 'verde';
  if (diasAbierta <= 15) return 'amarillo';
  return 'rojo';
}

/** Cobranza de comisión vencida: verde si no hay días vencidos, amarillo 1–15, rojo > 15. */
export function semaforoVencimiento(diasVencido: number): NivelSemaforo {
  if (diasVencido <= 0) return 'verde';
  if (diasVencido <= 15) return 'amarillo';
  return 'rojo';
}

// ── Controles de IA: qué nivel de autorización requiere cada tipo de acción (semáforo de decisiones MAYIA) ──
// Catálogo fijo, no calculado. La IA no inventa coberturas ni omite exclusiones, no garantiza la
// procedencia ni el pago de un siniestro, no presenta reclamaciones de forma autónoma y no emite
// asesoría regulada ni decisiones contractuales — solo prepara borradores sujetos a autorización
// humana. La conveniencia patrimonial final la determina la persona profesional autorizada.

export type AccionIA =
  | 'contenido_educativo' | 'plantillas' | 'resumen_documento_publico'
  | 'extraccion_poliza' | 'comparativo' | 'alerta_renovacion'
  | 'asesoria_patrimonial_individual' | 'determinacion_cobertura' | 'reclamacion_siniestro' | 'decision_financiera_juridica';

export const NIVEL_AUTORIZACION: Record<AccionIA, NivelSemaforo> = {
  contenido_educativo: 'verde', plantillas: 'verde', resumen_documento_publico: 'verde',
  extraccion_poliza: 'amarillo', comparativo: 'amarillo', alerta_renovacion: 'amarillo',
  asesoria_patrimonial_individual: 'rojo', determinacion_cobertura: 'rojo', reclamacion_siniestro: 'rojo', decision_financiera_juridica: 'rojo',
};

export const LABEL_AUTORIZACION: Record<NivelSemaforo, string> = {
  verde: 'Automático (contenido educativo o plantilla)', amarillo: 'Requiere permisos, trazabilidad y revisión humana', rojo: 'Control profesional explícito',
};
