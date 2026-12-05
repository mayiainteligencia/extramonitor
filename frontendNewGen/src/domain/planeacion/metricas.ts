// Reglas de semáforo — funciones puras, sin estado, para que Ejecutivo, Gestión comercial y
// Proyectos y entregables usen siempre el mismo criterio.
// Regla de control: las alertas de seguimiento por vencimiento son por reglas, nunca por
// predicción — no hay línea base para horas ahorradas, ROI ni % de ahorro ("pend").

export type NivelSemaforo = 'verde' | 'amarillo' | 'rojo';

export const COLOR_SEMAFORO: Record<NivelSemaforo, string> = { verde: '#10B981', amarillo: '#F59E0B', rojo: '#EF4444' };
export const LABEL_SEMAFORO: Record<NivelSemaforo, string> = { verde: 'Al corriente', amarillo: 'Atención', rojo: 'Riesgo' };

export function diasEntre(desdeISO: string, hastaISO: string = new Date().toISOString().slice(0, 10)): number {
  const a = new Date(desdeISO).getTime(), b = new Date(hastaISO).getTime();
  return Math.round((b - a) / 86_400_000);
}

/** Seguimiento comercial vencido: verde si no hay días vencidos, amarillo 1–15, rojo > 15. */
export function semaforoSeguimiento(diasVencido: number): NivelSemaforo {
  if (diasVencido <= 0) return 'verde';
  if (diasVencido <= 15) return 'amarillo';
  return 'rojo';
}

/** Cumplimiento de fecha comprometida de un entregable: verde con holgura, amarillo cerca, rojo retrasado. */
export function semaforoEntregable(diasParaVencer: number): NivelSemaforo {
  if (diasParaVencer > 5) return 'verde';
  if (diasParaVencer >= 0) return 'amarillo';
  return 'rojo';
}

/** Cobranza de honorarios vencida: verde si no hay días vencidos, amarillo 1–15, rojo > 15. */
export function semaforoVencimiento(diasVencido: number): NivelSemaforo {
  if (diasVencido <= 0) return 'verde';
  if (diasVencido <= 15) return 'amarillo';
  return 'rojo';
}

// ── Controles de IA: qué nivel de autorización requiere cada tipo de acción (semáforo de decisiones MAYIA) ──
// Catálogo fijo, no calculado. La IA prepara borradores, resúmenes, recordatorios, evidencias e
// indicadores; no envía propuestas ni mensajes por sí sola. Principio: automatizar solo procesos
// con reglas claras — primero organizar el proceso y después automatizarlo.

export type AccionIA =
  | 'borrador' | 'resumen' | 'organizacion'
  | 'propuesta' | 'analisis_cliente' | 'documento_comercial'
  | 'precios' | 'contratos' | 'envio_definitivo' | 'cifra_financiera';

export const NIVEL_AUTORIZACION: Record<AccionIA, NivelSemaforo> = {
  borrador: 'verde', resumen: 'verde', organizacion: 'verde',
  propuesta: 'amarillo', analisis_cliente: 'amarillo', documento_comercial: 'amarillo',
  precios: 'rojo', contratos: 'rojo', envio_definitivo: 'rojo', cifra_financiera: 'rojo',
};

export const LABEL_AUTORIZACION: Record<NivelSemaforo, string> = {
  verde: 'Automático (borrador, resumen u organización)', amarillo: 'Requiere validación de Dirección', rojo: 'Requiere autorización humana',
};
