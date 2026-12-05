// Agregaciones de solo lectura sobre el store: lo que las vistas pintan, calculado en un solo lugar.
import { diasEntre, semaforoAntiguedad, semaforoFechaEntrega, semaforoMargen, semaforoVencimiento } from '../../domain/planeacion/metricas';
import { getFacturas, getOperaciones, mock, type OverridesState } from '../../infrastructure/planeacion/store';

const HOY = () => new Date().toISOString().slice(0, 10);

const nombreCliente = (id: string) => mock.clientes.find(c => c.id === id)?.nombre ?? id;
const nombreProveedor = (id: string) => mock.proveedores.find(p => p.id === id)?.nombre ?? id;

// ── Inteligencia comercial y cotización ──

export function clientesYSolicitudes() {
  return mock.clientes.map(c => ({
    ...c,
    solicitudes: mock.solicitudes.filter(s => s.clienteId === c.id).length,
    solicitudesAbiertas: mock.solicitudes.filter(s => s.clienteId === c.id && s.estatus !== 'Cerrada').length,
  }));
}

export function cotizacionesConDetalle() {
  return mock.cotizaciones.map(c => ({ ...c, cliente: nombreCliente(c.clienteId) }));
}

export function tarifasVigentes() {
  const hoy = HOY();
  return mock.tarifas.map(t => ({ ...t, proveedor: nombreProveedor(t.proveedorId), vigente: t.vigenciaInicio <= hoy && hoy <= t.vigenciaFin }));
}

export function costosYMargenPrevisto() {
  return cotizacionesConDetalle();
}

export function retencionYRecompra() {
  return mock.clientes.map(c => {
    const ops = mock.operaciones.filter(o => o.clienteId === c.id);
    return { cliente: c.nombre, operaciones: ops.length, recurrente: ops.length > 1 };
  });
}

export function ingresoPorModalidad() {
  const acc: Record<string, number> = {};
  mock.facturas.forEach(f => {
    const op = mock.operaciones.find(o => o.id === f.operacionId);
    if (!op) return;
    acc[op.modalidad] = (acc[op.modalidad] ?? 0) + f.importe.importeReporte;
  });
  return Object.entries(acc).map(([modalidad, importe]) => ({ modalidad, importe }));
}

export function concentracionIngresos() {
  const porCliente: Record<string, number> = {};
  mock.facturas.forEach(f => { porCliente[f.clienteId] = (porCliente[f.clienteId] ?? 0) + f.importe.importeReporte; });
  const total = Object.values(porCliente).reduce((s, v) => s + v, 0);
  const entradas = Object.entries(porCliente).map(([id, importe]) => ({ cliente: nombreCliente(id), importe, pct: total > 0 ? (importe / total) * 100 : 0 }));
  return entradas.sort((a, b) => b.importe - a.importe);
}

// ── Operación y seguimiento logístico ──

export function operacionesConDetalle(o: OverridesState) {
  return getOperaciones(o).map(op => ({
    ...op,
    cliente: nombreCliente(op.clienteId),
    proveedor: nombreProveedor(op.proveedorId),
  }));
}

export function embarquesPorModalidad(o: OverridesState) {
  const acc: Record<string, number> = {};
  getOperaciones(o).forEach(op => { acc[op.modalidad] = (acc[op.modalidad] ?? 0) + 1; });
  return Object.entries(acc).map(([modalidad, cantidad]) => ({ modalidad, cantidad }));
}

export function estadoYPendientes(o: OverridesState) {
  return operacionesConDetalle(o).filter(op => op.estatus !== 'Cobrada').map(op => ({
    ...op,
    diasEnProceso: diasEntre(op.fechaInicio, op.fechaRealLiberacion ?? HOY()),
  }));
}

export function responsablesYActividades(o: OverridesState) {
  const ops = operacionesConDetalle(o);
  const acc: Record<string, { responsable: string; total: number; abiertas: number }> = {};
  ops.forEach(op => {
    acc[op.responsable] ??= { responsable: op.responsable, total: 0, abiertas: 0 };
    acc[op.responsable].total++;
    if (op.estatus !== 'Cobrada') acc[op.responsable].abiertas++;
  });
  return Object.values(acc);
}

export function incidenciasConAntiguedad() {
  return mock.incidencias.map(inc => ({
    ...inc,
    operacion: inc.operacionId,
    diasAbierta: diasEntre(inc.fecha),
    semaforo: inc.estatus === 'Resuelta' ? 'verde' as const : semaforoAntiguedad(diasEntre(inc.fecha)),
  }));
}

export function documentosPorOperacion() {
  return mock.documentos.map(d => ({ ...d, operacion: d.operacionId }));
}

// ── Costeo y rentabilidad ──
// Margen de contribución por operación = ingreso neto (factura) − costos variables directamente
// atribuibles (flete, maniobras, aduana y cargos extraordinarios autorizados); % = margen / ingreso × 100.

function ingresoOperacion(operacionId: string): number {
  const factura = mock.facturas.find(f => f.operacionId === operacionId);
  if (factura) return factura.importe.importeReporte;
  const op = mock.operaciones.find(o => o.id === operacionId);
  const cot = op ? mock.cotizaciones.find(c => c.id === op.cotizacionId) : undefined;
  return cot?.importe.importeReporte ?? 0;
}

function costosRealesOperacion(operacionId: string): number {
  return mock.costosReales.filter(c => c.operacionId === operacionId).reduce((s, c) => s + c.monto.importeReporte, 0)
    + mock.cargosAdicionales.filter(c => c.operacionId === operacionId && c.autorizado).reduce((s, c) => s + c.monto.importeReporte, 0);
}

function costosPrevistosOperacion(operacionId: string): number {
  return mock.costosPrevistos.filter(c => c.operacionId === operacionId).reduce((s, c) => s + c.monto.importeReporte, 0);
}

export function costosPrevistosVsReales() {
  return mock.operaciones.map(op => {
    const previsto = costosPrevistosOperacion(op.id);
    const real = costosRealesOperacion(op.id) - mock.cargosAdicionales.filter(c => c.operacionId === op.id && c.autorizado).reduce((s, c) => s + c.monto.importeReporte, 0);
    return { operacionId: op.id, cliente: nombreCliente(op.clienteId), previsto, real, diferencia: real - previsto };
  });
}

export function margenCotizadoVsReal() {
  return mock.operaciones.map(op => {
    const cot = mock.cotizaciones.find(c => c.id === op.cotizacionId);
    const ingreso = ingresoOperacion(op.id);
    const costos = costosRealesOperacion(op.id);
    const margenRealPct = ingreso > 0 ? ((ingreso - costos) / ingreso) * 100 : 0;
    const margenPrevistoPct = cot?.margenPrevistoPct ?? 0;
    return {
      operacionId: op.id, cliente: nombreCliente(op.clienteId), modalidad: op.modalidad,
      margenPrevistoPct, margenRealPct, semaforo: semaforoMargen(margenRealPct, margenPrevistoPct),
    };
  });
}

export function cargosExtraordinarios() {
  return mock.cargosAdicionales.map(c => ({ ...c, cliente: nombreCliente(mock.operaciones.find(o => o.id === c.operacionId)?.clienteId ?? '') }));
}

export function rentabilidadPorClienteModalidadProveedor() {
  const porCliente: Record<string, number> = {};
  const porModalidad: Record<string, number> = {};
  const porProveedor: Record<string, number> = {};
  mock.operaciones.forEach(op => {
    const margen = ingresoOperacion(op.id) - costosRealesOperacion(op.id);
    porCliente[op.clienteId] = (porCliente[op.clienteId] ?? 0) + margen;
    porModalidad[op.modalidad] = (porModalidad[op.modalidad] ?? 0) + margen;
    porProveedor[op.proveedorId] = (porProveedor[op.proveedorId] ?? 0) + margen;
  });
  return {
    porCliente: Object.entries(porCliente).map(([id, margen]) => ({ nombre: nombreCliente(id), margen })),
    porModalidad: Object.entries(porModalidad).map(([modalidad, margen]) => ({ modalidad, margen })),
    porProveedor: Object.entries(porProveedor).map(([id, margen]) => ({ nombre: nombreProveedor(id), margen })),
  };
}

export function operacionesBajoMargenObjetivo() {
  return margenCotizadoVsReal().filter(m => m.semaforo !== 'verde');
}

export function desviacionesCosto() {
  return costosPrevistosVsReales().filter(d => d.diferencia !== 0);
}

// ── Facturación ──

export function facturasConDetalle(o: OverridesState) {
  return getFacturas(o).map(f => ({ ...f, cliente: nombreCliente(f.clienteId) }));
}

export function facturasPendientesPorOperacion(o: OverridesState) {
  return facturasConDetalle(o).filter(f => f.estatus === 'Pendiente' || f.estatus === 'Validada');
}

export function validacionImportes(o: OverridesState) {
  return facturasConDetalle(o).map(f => {
    const op = mock.operaciones.find(x => x.id === f.operacionId);
    const cot = op ? mock.cotizaciones.find(c => c.id === op.cotizacionId) : undefined;
    const esperado = cot?.importe.importeReporte ?? f.importe.importeReporte;
    const diferenciaPct = esperado > 0 ? Math.abs(f.importe.importeReporte - esperado) / esperado * 100 : 0;
    return { ...f, esperado, diferenciaPct, consistente: diferenciaPct <= 10 };
  });
}

export function incidenciasFacturacion(o: OverridesState) {
  return facturasConDetalle(o).filter(f => f.estatus === 'Rechazada' || f.estatus === 'Refacturada');
}

export function tiempoProcesoFacturacion() {
  const tiempos = mock.facturas.map(f => {
    const op = mock.operaciones.find(o => o.id === f.operacionId);
    if (!op?.fechaRealLiberacion) return null;
    return diasEntre(op.fechaRealLiberacion, f.fechaEmision);
  }).filter((d): d is number => d !== null);
  const promedio = tiempos.length ? tiempos.reduce((s, d) => s + d, 0) / tiempos.length : 0;
  return { promedioDias: promedio, muestras: tiempos.length };
}

// ── Cobranza y cartera ──

export function carteraConsolidada(o: OverridesState) {
  return facturasConDetalle(o).filter(f => f.estatus !== 'Pagada' && f.estatus !== 'Rechazada');
}

export function vencimientosYAntiguedad(o: OverridesState) {
  const hoy = HOY();
  return carteraConsolidada(o).map(f => {
    const dias = diasEntre(f.fechaVencimiento, hoy);
    return { ...f, diasVencido: dias, semaforo: semaforoVencimiento(dias) };
  });
}

export function seguimientoCompromisos() {
  return mock.compromisosPago.map(c => ({ ...c, factura: c.facturaId }));
}

export function cobrosRealizados() {
  return mock.cobros.map(c => {
    const factura = mock.facturas.find(f => f.id === c.facturaId);
    return { ...c, cliente: factura ? nombreCliente(factura.clienteId) : '—' };
  });
}

export function concentracionCartera(o: OverridesState) {
  const pendiente = carteraConsolidada(o);
  const porCliente: Record<string, number> = {};
  pendiente.forEach(f => { porCliente[f.clienteId] = (porCliente[f.clienteId] ?? 0) + f.importe.importeReporte; });
  const total = Object.values(porCliente).reduce((s, v) => s + v, 0);
  return Object.entries(porCliente).map(([id, importe]) => ({ cliente: nombreCliente(id), importe, pct: total > 0 ? (importe / total) * 100 : 0 })).sort((a, b) => b.importe - a.importe);
}

export function diasPromedioCobranza() {
  const cobrados = mock.cobros.map(c => {
    const f = mock.facturas.find(x => x.id === c.facturaId);
    if (!f) return null;
    return diasEntre(f.fechaEmision, c.fecha);
  }).filter((d): d is number => d !== null);
  return cobrados.length ? cobrados.reduce((s, d) => s + d, 0) / cobrados.length : 0;
}

// ── Finanzas y liquidez ──

export function cuentasPorCobrar(o: OverridesState) {
  return carteraConsolidada(o).reduce((s, f) => s + f.importe.importeReporte, 0);
}

export function cuentasPorPagar() {
  return mock.pagosProveedor.filter(p => p.estatus !== 'Pagado').reduce((s, p) => s + p.monto.importeReporte, 0);
}

export function calendarioVencimientos() {
  const cxc = mock.compromisosPago.map(c => ({ fecha: c.fechaCompromiso, tipo: 'Por cobrar' as const, monto: c.monto.importeReporte, estatus: c.estatus }));
  const cxp = mock.pagosProveedor.filter(p => p.estatus !== 'Pagado').map(p => ({ fecha: p.fechaCompromiso, tipo: 'Por pagar' as const, monto: p.monto.importeReporte, estatus: p.estatus }));
  return [...cxc, ...cxp].sort((a, b) => a.fecha.localeCompare(b.fecha));
}

export function flujoOperativoProyectado() {
  const cobrosEsperados = mock.compromisosPago.filter(c => c.estatus === 'Pendiente').reduce((s, c) => s + c.monto.importeReporte, 0);
  const pagosEsperados = mock.pagosProveedor.filter(p => p.estatus !== 'Pagado').reduce((s, p) => s + p.monto.importeReporte, 0);
  return { cobrosEsperados, pagosEsperados, flujo: cobrosEsperados - pagosEsperados };
}

export function brechaLiquidez() {
  const { flujo } = flujoOperativoProyectado();
  return { brecha: flujo, enRiesgo: flujo < 0 };
}

/** Escenarios de cobranza: simulación con supuestos simples (70/90/100% de cobro), nunca una
 * predicción confiable — requiere fuente verificable para tomarse como cifra de negocio. */
export function escenariosCobranza() {
  const base = mock.facturas.filter(f => f.estatus !== 'Pagada' && f.estatus !== 'Rechazada').reduce((s, f) => s + f.importe.importeReporte, 0);
  return [0.7, 0.9, 1].map(pct => ({ escenario: `${Math.round(pct * 100)}% de cobro`, monto: base * pct }));
}

export function monedaYTipoCambioResumen() {
  const todos = [...mock.facturas.map(f => f.importe), ...mock.cobros.map(c => c.monto), ...mock.pagosProveedor.map(p => p.monto)];
  const acc: Record<string, { moneda: string; tipoCambio: number; fechaReferencia: string; registros: number }> = {};
  todos.forEach(i => {
    const k = `${i.monedaOriginal}-${i.fechaReferencia}`;
    acc[k] ??= { moneda: i.monedaOriginal, tipoCambio: i.tipoCambio, fechaReferencia: i.fechaReferencia, registros: 0 };
    acc[k].registros++;
  });
  return Object.values(acc).sort((a, b) => b.fechaReferencia.localeCompare(a.fechaReferencia));
}

// ── Datos e integración ──

export function fuentesDatos() {
  return [
    { nombre: 'Oorder', estado: 'Conectada (intercambio de archivos)' as const },
    { nombre: 'Microsoft 365 / Office', estado: 'Conectada' as const },
    { nombre: 'Correo autorizado', estado: 'Conectada' as const },
    { nombre: 'Registros financieros', estado: 'Conciliando' as const },
  ];
}

export function catalogosCompartidos() {
  return [
    { nombre: 'Clientes', registros: mock.clientes.length },
    { nombre: 'Proveedores', registros: mock.proveedores.length },
    { nombre: 'Tarifas', registros: mock.tarifas.length },
  ];
}

export function clientesDuplicados() {
  const acc: Record<string, number> = {};
  mock.clientes.forEach(c => { const k = c.nombre.trim().toLowerCase(); acc[k] = (acc[k] ?? 0) + 1; });
  return Object.entries(acc).filter(([, n]) => n > 1).map(([nombre, veces]) => ({ nombre, veces }));
}

export function conciliacionDiferencias() {
  return costosPrevistosVsReales().filter(d => Math.abs(d.diferencia) > 0);
}
