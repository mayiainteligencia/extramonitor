// Reglas de semáforo — funciones puras, sin estado, para que Ejecutivo, Inventarios, Renta y
// Órdenes usen siempre el mismo criterio.
// Regla de control: las alertas de mantenimiento por calendario u horas de uso se resuelven por
// reglas convencionales, no por juicio de IA — no hay analítica avanzada de mantenimiento ("pend").

export type NivelSemaforo = 'verde' | 'amarillo' | 'rojo';

export const COLOR_SEMAFORO: Record<NivelSemaforo, string> = { verde: '#10B981', amarillo: '#F59E0B', rojo: '#EF4444' };
export const LABEL_SEMAFORO: Record<NivelSemaforo, string> = { verde: 'Al corriente', amarillo: 'Atención', rojo: 'Riesgo' };

export function diasEntre(desdeISO: string, hastaISO: string = new Date().toISOString().slice(0, 10)): number {
  const a = new Date(desdeISO).getTime(), b = new Date(hastaISO).getTime();
  return Math.round((b - a) / 86_400_000);
}

/** Contrato de renta, mantenimiento programado o factura vencidos: verde si no hay días
 * vencidos, amarillo 1–15, rojo > 15. */
export function semaforoVencimiento(diasVencido: number): NivelSemaforo {
  if (diasVencido <= 0) return 'verde';
  if (diasVencido <= 15) return 'amarillo';
  return 'rojo';
}

/** Lead o hallazgo técnico sin seguimiento: verde ≤7 días, amarillo 8–15, rojo >15. */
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

/** Cumplimiento de fecha programada (mantenimiento, entrega, cierre de orden): verde con holgura,
 * amarillo cerca, rojo retrasada. */
export function semaforoFechaProgramada(diasParaVencer: number): NivelSemaforo {
  if (diasParaVencer > 5) return 'verde';
  if (diasParaVencer >= 0) return 'amarillo';
  return 'rojo';
}

// ── Controles de IA: qué nivel de autorización requiere cada tipo de acción (semáforo MAYIA) ──
// Catálogo fijo, no calculado. La identificación por fotografía no sustituye la validación de
// compatibilidad por un responsable autorizado. Precios y totales se calculan con reglas y listas
// autorizadas, nunca por la IA. Ningún trabajo adicional se considera autorizado solo por
// recomendación de IA. La emisión de CFDI permanece en el sistema fiscal autorizado. La IA no
// inventa precios, existencias ni compatibilidades, ni confirma disponibilidad, precios o
// compatibilidad al cliente sin consultar fuentes válidas.

export type AccionIA =
  | 'resumen' | 'organizacion' | 'alerta_mantenimiento' | 'alerta_inventario'
  | 'identificacion_visual' | 'propuesta_cotizacion'
  | 'precio_definitivo' | 'compatibilidad_critica' | 'orden_aprobada' | 'trabajo_adicional' | 'facturacion_definitiva';

export const NIVEL_AUTORIZACION: Record<AccionIA, NivelSemaforo> = {
  resumen: 'verde', organizacion: 'verde', alerta_mantenimiento: 'verde', alerta_inventario: 'verde',
  identificacion_visual: 'amarillo', propuesta_cotizacion: 'amarillo',
  precio_definitivo: 'rojo', compatibilidad_critica: 'rojo', orden_aprobada: 'rojo', trabajo_adicional: 'rojo', facturacion_definitiva: 'rojo',
};

export const LABEL_AUTORIZACION: Record<NivelSemaforo, string> = {
  verde: 'Automático (consulta, reporte o alerta)', amarillo: 'Propuesta, requiere revisión técnica y comercial', rojo: 'Requiere autorización humana',
};
