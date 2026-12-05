import type { EstadoPedido } from './types';

// Reglas de semáforo — funciones puras, sin estado, para que Ejecutivo, Pedidos, Inteligencia
// anticipativa y Logística usen siempre el mismo criterio.
// Se calcula con fechas y estados verificables (reglas); no se muestra probabilidad estadística,
// porque no hay modelo de riesgo predictivo validado ("pend").

export type NivelSemaforo = 'verde' | 'amarillo' | 'rojo';
/** Semáforo de riesgo del pedido: 4 niveles, con "vencido" como caso aparte de "rojo". */
export type NivelRiesgoPedido = 'verde' | 'amarillo' | 'rojo' | 'vencido';

export const COLOR_SEMAFORO: Record<NivelSemaforo, string> = { verde: '#10B981', amarillo: '#F59E0B', rojo: '#EF4444' };
export const LABEL_SEMAFORO: Record<NivelSemaforo, string> = { verde: 'Al corriente', amarillo: 'Atención', rojo: 'Riesgo' };

export const LABEL_RIESGO: Record<NivelRiesgoPedido, string> = {
  verde: 'En tiempo', amarillo: 'En observación', rojo: 'En riesgo', vencido: 'Vencido',
};

export function diasEntre(desdeISO: string, hastaISO: string = new Date().toISOString().slice(0, 10)): number {
  const a = new Date(desdeISO).getTime(), b = new Date(hastaISO).getTime();
  return Math.round((b - a) / 86_400_000);
}

const ESTADOS_CERRADOS: EstadoPedido[] = ['Entregado', 'Cerrado'];
const ESTADOS_RIESGO_ALTO: EstadoPedido[] = ['En incidencia', 'Pendiente de inventario'];

/** Semáforo de riesgo de un pedido frente a su fecha prometida — basado en reglas verificables
 * (estado + fecha), nunca en una probabilidad estimada. */
export function semaforoPedido(estado: EstadoPedido, diasParaFechaPrometida: number): NivelRiesgoPedido {
  if (ESTADOS_CERRADOS.includes(estado)) return 'verde';
  if (diasParaFechaPrometida < 0) return 'vencido';
  if (ESTADOS_RIESGO_ALTO.includes(estado)) return 'rojo';
  if (diasParaFechaPrometida <= 2) return 'amarillo';
  return 'verde';
}

/** Factura u obligación vencida: verde si no hay días vencidos, amarillo 1–15, rojo > 15. */
export function semaforoVencimiento(diasVencido: number): NivelSemaforo {
  if (diasVencido <= 0) return 'verde';
  if (diasVencido <= 15) return 'amarillo';
  return 'rojo';
}

/** Incidencia o acción sin resolver: verde ≤7 días, amarillo 8–15, rojo >15. */
export function semaforoAntiguedad(diasAbierta: number): NivelSemaforo {
  if (diasAbierta <= 7) return 'verde';
  if (diasAbierta <= 15) return 'amarillo';
  return 'rojo';
}

/** Existencia de un producto frente a su mínimo: verde en rango, amarillo cerca del mínimo,
 * rojo por debajo del mínimo (riesgo de faltante). */
export function semaforoStock(stock: number, minimo: number): NivelSemaforo {
  if (stock < minimo) return 'rojo';
  if (stock < minimo * 1.2) return 'amarillo';
  return 'verde';
}

/** Cumplimiento de fecha estimada de entrega de una orden de compra: verde con holgura, amarillo cerca, rojo retrasada. */
export function semaforoFechaCompra(diasParaVencer: number): NivelSemaforo {
  if (diasParaVencer > 5) return 'verde';
  if (diasParaVencer >= 0) return 'amarillo';
  return 'rojo';
}

// ── Controles de IA: qué nivel de autorización requiere cada tipo de acción (semáforo de decisiones MAYIA) ──
// Catálogo fijo, no calculado. La IA no inventa fechas, existencias ni compromisos. La primera
// fase es visibilidad y alertas por reglas (SSAC 1–2); predicción de riesgo de retraso (SSAC 3) y
// recomendaciones (SSAC 4) quedan como etapa posterior marcada "pend".

export type AccionIA =
  | 'resumen' | 'organizacion' | 'alerta_regla'
  | 'priorizacion_acciones' | 'recomendacion_abastecimiento' | 'accion_logistica'
  | 'cambio_compromiso_contractual' | 'cancelacion' | 'precios' | 'decision_economica';

export const NIVEL_AUTORIZACION: Record<AccionIA, NivelSemaforo> = {
  resumen: 'verde', organizacion: 'verde', alerta_regla: 'verde',
  priorizacion_acciones: 'amarillo', recomendacion_abastecimiento: 'amarillo', accion_logistica: 'amarillo',
  cambio_compromiso_contractual: 'rojo', cancelacion: 'rojo', precios: 'rojo', decision_economica: 'rojo',
};

export const LABEL_AUTORIZACION: Record<NivelSemaforo, string> = {
  verde: 'Automático (consulta, reporte o alerta por reglas)', amarillo: 'Recomendación, requiere revisión de Logística', rojo: 'Requiere autorización humana',
};
