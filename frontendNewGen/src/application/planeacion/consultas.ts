// Agregaciones de solo lectura sobre el store: lo que las vistas pintan, calculado en un solo lugar.
import { diasEntre, semaforoAntiguedad, semaforoFechaPedido, semaforoVencimiento } from '../../domain/planeacion/metricas';
import { getCotizaciones, mock, type OverridesState } from '../../infrastructure/planeacion/store';

const HOY = () => new Date().toISOString().slice(0, 10);

// ── Comerciales ──

export function kpisComerciales(o: OverridesState) {
  const cotizaciones = getCotizaciones(o);
  const emitidas = cotizaciones.filter(c => c.fechaEnvio !== null);
  const aceptadas = cotizaciones.filter(c => c.etapa === 'Aceptada');
  const pendientes = cotizaciones.filter(c => c.etapa === 'Pendiente');
  const valorCotizaciones = cotizaciones.reduce((s, c) => s + c.importe, 0);
  const valorVentasConfirmadas = aceptadas.reduce((s, c) => s + c.importe, 0);
  const oportunidadesActivas = mock.oportunidades.filter(op => op.etapa !== 'Ganada' && op.etapa !== 'Perdida').length;
  const tiempoRespuesta = emitidas.length
    ? emitidas.reduce((s, c) => s + diasEntre(c.fechaSolicitud, c.fechaEnvio as string), 0) / emitidas.length
    : 0;
  return {
    tasaConversion: emitidas.length ? (aceptadas.length / emitidas.length) * 100 : 0,
    valorCotizaciones, valorVentasConfirmadas, oportunidadesActivas,
    cotizacionesEmitidas: emitidas.length, cotizacionesAceptadas: aceptadas.length, cotizacionesPendientes: pendientes.length,
    tiempoRespuesta,
    seguimientosEfectuados: mock.actividadesSeguimiento.length,
  };
}

export function clientesNuevosYRecurrentes() {
  const nuevos = mock.clientes.filter(c => diasEntre(c.fechaAlta) <= 90).length;
  const recurrentes = mock.clientes.filter(c => mock.pedidos.filter(p => p.clienteId === c.id).length > 1).length;
  return { nuevos, recurrentes, total: mock.clientes.length };
}

export function cotizacionesConSemaforo(o: OverridesState) {
  return getCotizaciones(o).map(c => {
    const dias = c.ultimoContacto ? diasEntre(c.ultimoContacto) : diasEntre(c.fechaSolicitud);
    return { ...c, diasSinContacto: dias, semaforo: semaforoAntiguedad(dias) };
  });
}

export function motivosPerdida() {
  const perdidas = mock.oportunidades.filter(op => op.etapa === 'Perdida' && op.motivoPerdida);
  const acc: Record<string, number> = {};
  perdidas.forEach(op => { const m = op.motivoPerdida as string; acc[m] = (acc[m] ?? 0) + 1; });
  return Object.entries(acc).map(([motivo, cantidad]) => ({ motivo, cantidad }));
}

// ── Financieros ──
// Trazabilidad: cotización aceptada → pedido (venta) → factura → cobro.
// Una cotización aceptada NO es efectivo disponible hasta que se cobra la factura.

export function kpisFinancieros() {
  const porCobrar = mock.facturas.filter(f => f.estatus !== 'Pagada');
  const saldosVencidos = mock.facturas.filter(f => f.estatus === 'Vencida').reduce((s, f) => s + f.monto, 0);
  const cobrosRecibidos = mock.cobros.reduce((s, c) => s + c.monto, 0);
  const cuentasPorPagar = mock.cuentasPorPagar.filter(cp => cp.estatus !== 'Pagada').reduce((s, cp) => s + cp.monto, 0);
  const diasPromedioCobranza = mock.cobros.length
    ? mock.cobros.reduce((s, c) => {
      const f = mock.facturas.find(x => x.id === c.facturaId);
      return s + (f ? diasEntre(f.fecha, c.fecha) : 0);
    }, 0) / mock.cobros.length
    : 0;
  const flujoOperativoProyectado = porCobrar.reduce((s, f) => s + f.monto, 0) - cuentasPorPagar;
  return {
    facturasPorCobrar: porCobrar.reduce((s, f) => s + f.monto, 0),
    saldosVencidos, cobrosRecibidos, cuentasPorPagar, diasPromedioCobranza, flujoOperativoProyectado,
  };
}

export function facturasConSemaforo() {
  return mock.facturas.map(f => {
    const dias = f.estatus === 'Pagada' ? 0 : diasEntre(f.fechaVencimiento, HOY());
    return { ...f, diasVencido: dias, semaforo: semaforoVencimiento(dias) };
  });
}

export function cuentasPorPagarConSemaforo() {
  return mock.cuentasPorPagar.map(cp => {
    const dias = cp.estatus === 'Pagada' ? 0 : diasEntre(cp.fechaVencimiento, HOY());
    return { ...cp, diasVencido: dias, semaforo: semaforoVencimiento(dias) };
  });
}

export function flujoProyectadoPorMes() {
  const porMes: Record<string, number> = {};
  mock.facturas.filter(f => f.estatus !== 'Pagada').forEach(f => {
    const mes = f.fechaVencimiento.slice(0, 7);
    porMes[mes] = (porMes[mes] ?? 0) + f.monto;
  });
  return Object.entries(porMes).sort(([a], [b]) => a.localeCompare(b)).map(([mes, total]) => ({ mes, total }));
}

export function trazabilidadCotizacionAPedido(cotizacionId: string) {
  const cotizacion = mock.cotizaciones.find(c => c.id === cotizacionId);
  const pedido = mock.pedidos.find(p => p.cotizacionId === cotizacionId);
  const facturas = pedido ? mock.facturas.filter(f => f.pedidoId === pedido.id) : [];
  const cobros = facturas.flatMap(f => mock.cobros.filter(c => c.facturaId === f.id));
  return { cotizacion, pedido, facturas, cobros };
}

// ── Costos (itemizado, sin declarar margen — ver nota de rentabilidad) ──

export function costosPorPedido(pedidoId: string) {
  return mock.costos.filter(c => c.pedidoId === pedidoId);
}

export function costosPorTipo() {
  const acc: Record<string, number> = {};
  mock.costos.forEach(c => { acc[c.tipo] = (acc[c.tipo] ?? 0) + c.monto; });
  return Object.entries(acc).map(([tipo, monto]) => ({ tipo, monto }));
}

/** Rentabilidad por proyecto — "pend": no hay registros de costeo suficientes ni
 * honorarios/ingresos netos autorizados por la firma. No se calcula con datos inventados. */
export function rentabilidadPorProyecto() {
  return mock.pedidos.map(p => ({ pedido: p.id, cliente: mock.clientes.find(c => c.id === p.clienteId)?.nombre ?? p.clienteId, disponible: false as const }));
}

// ── Pedidos y producción ──

export function pedidosConSemaforo() {
  return mock.pedidos.filter(p => p.estatus !== 'Entregado' && p.estatus !== 'Cancelado').map(p => {
    const dias = diasEntre(HOY(), p.fechaCompromiso);
    return { ...p, diasParaVencer: dias, semaforo: semaforoFechaPedido(dias) };
  });
}

export function ordenesPorEtapa() {
  const etapas = ['Corte', 'Maquinado', 'Soldadura', 'Ensamble', 'Acabado', 'Empaque'] as const;
  return etapas.map(etapa => ({ etapa, cantidad: mock.ordenesProduccion.filter(o => o.etapa === etapa).length })).filter(e => e.cantidad > 0);
}

// ── Datos e integración ──

export function fuentesClientesDuplicados() {
  // Heurística simple: mismo nombre normalizado apareciendo más de una vez (no hay más de uno en el mock,
  // se deja la función lista para cuando entren clientes de varias fuentes reales).
  const acc: Record<string, number> = {};
  mock.clientes.forEach(c => { const k = c.nombre.trim().toLowerCase(); acc[k] = (acc[k] ?? 0) + 1; });
  return Object.entries(acc).filter(([, n]) => n > 1).map(([nombre, veces]) => ({ nombre, veces }));
}
