// Agregaciones de solo lectura sobre el store: lo que las vistas pintan, calculado en un solo lugar.
import { diasEntre, semaforoAntiguedad, semaforoFechaProgramada, semaforoStock, semaforoVencimiento } from '../../domain/planeacion/metricas';
import { getCotizaciones, getOrdenes, mock, type OverridesState } from '../../infrastructure/planeacion/store';

const HOY = () => new Date().toISOString().slice(0, 10);

const nombreCliente = (id: string | null) => mock.clientes.find(c => c.id === id)?.nombre ?? '—';
const nombreProducto = (id: string) => mock.productos.find(p => p.id === id)?.nombre ?? id;

// ── Indicadores rectores (KPI transversales) ──

export function tiempoPromedioCotizacion() {
  const tiempos = mock.cotizaciones.map(c => {
    const sol = mock.solicitudes.find(s => s.id === c.solicitudId);
    return sol ? diasEntre(sol.fecha, c.fecha) : null;
  }).filter((d): d is number => d !== null);
  return tiempos.length ? tiempos.reduce((s, d) => s + d, 0) / tiempos.length : 0;
}

export function tasaConversionCotizaciones() {
  const emitidas = mock.cotizaciones.filter(c => c.estatus !== 'Borrador').length;
  const aceptadas = mock.cotizaciones.filter(c => c.estatus === 'Aceptada').length;
  return emitidas > 0 ? (aceptadas / emitidas) * 100 : 0;
}

export function pctOrdenesTrazabilidadCompleta() {
  const total = mock.ordenes.length;
  const completas = mock.ordenes.filter(o => o.equipoId && o.cotizacionId).length;
  return total > 0 ? (completas / total) * 100 : 0;
}

export function pctCotizacionesValidanInventario() {
  const total = mock.cotizaciones.length;
  const validan = mock.cotizaciones.filter(c => c.validaInventario).length;
  return total > 0 ? (validan / total) * 100 : 0;
}

export function pctServiciosFacturadosOportunamente() {
  const concluidas = mock.ordenes.filter(o => o.estatus === 'Concluida' || o.estatus === 'Facturada');
  const oportunas = concluidas.filter(o => {
    const factura = mock.facturas.find(f => f.ordenId === o.id);
    return factura && o.fechaCierreReal && diasEntre(o.fechaCierreReal, factura.fechaEmision) <= 5;
  });
  return concluidas.length > 0 ? (oportunas.length / concluidas.length) * 100 : 0;
}

function costosOrden(ordenId: string): number {
  return mock.costos.filter(c => c.ordenId === ordenId).reduce((s, c) => s + c.monto, 0);
}

function ingresoOrden(ordenId: string): number {
  const factura = mock.facturas.find(f => f.ordenId === ordenId);
  if (factura) return factura.importe;
  const orden = mock.ordenes.find(o => o.id === ordenId);
  const cot = orden?.cotizacionId ? mock.cotizaciones.find(c => c.id === orden.cotizacionId) : undefined;
  return cot?.total ?? 0;
}

export function margenContribucionPorOperacion() {
  return mock.ordenes.map(o => {
    const ingreso = ingresoOrden(o.id);
    const costos = costosOrden(o.id);
    const margen = ingreso - costos;
    return { ordenId: o.id, cliente: nombreCliente(o.clienteId), tipoOperacion: o.tipoOperacion, ingreso, costos, margen, margenPct: ingreso > 0 ? (margen / ingreso) * 100 : 0 };
  });
}

// ── CRM inteligente ──

export function leadsConDetalle() {
  return mock.leads.map(l => ({ ...l, cliente: l.clienteId ? nombreCliente(l.clienteId) : l.nombre }));
}

export function clasificacionPorCanal() {
  const acc: Record<string, number> = {};
  mock.leads.forEach(l => { acc[l.canalOrigen] = (acc[l.canalOrigen] ?? 0) + 1; });
  return Object.entries(acc).map(([canal, cantidad]) => ({ canal, cantidad }));
}

export function historialContacto() {
  return leadsConDetalle().sort((a, b) => b.fecha.localeCompare(a.fecha));
}

export function proximasActividades() {
  return leadsConDetalle().filter(l => l.proximaActividad);
}

export function alertasSeguimiento() {
  return leadsConDetalle().filter(l => l.estatus === 'Abierto').map(l => {
    const dias = diasEntre(l.fecha);
    return { ...l, diasSinCierre: dias, semaforo: semaforoAntiguedad(dias) };
  });
}

export function tasaConversionLeads() {
  const convertidos = mock.leads.filter(l => l.estatus === 'Convertido').length;
  return mock.leads.length > 0 ? (convertidos / mock.leads.length) * 100 : 0;
}

export function clientesRecurrentesYRecompra() {
  return mock.clientes.map(c => {
    const ordenesCliente = mock.ordenes.filter(o => o.clienteId === c.id);
    return { cliente: c.nombre, ordenes: ordenesCliente.length, recurrente: ordenesCliente.length > 1 };
  });
}

// ── Cotizador visual ──

export function solicitudesConDetalle() {
  return mock.solicitudes.map(s => ({ ...s, cliente: nombreCliente(s.clienteId) }));
}

export function catalogoVisual() {
  return mock.productos;
}

export function identificacionAsistida() {
  return mock.productos.filter(p => !p.fotografiaValida);
}

export function verificacionCompatibilidad() {
  return mock.equipos.map(e => ({
    ...e,
    cliente: nombreCliente(e.clienteId),
    compatibles: mock.productos.filter(p => p.especificaciones.toLowerCase().includes(e.marca.toLowerCase()) || p.especificaciones.toLowerCase().includes(e.modelo.toLowerCase())),
  }));
}

export function disponibilidadAlternativas() {
  return mock.productos.map(p => ({
    ...p,
    semaforo: semaforoStock(p.stock, p.stockMinimo),
    alternativas: mock.productos.filter(a => a.categoria === p.categoria && a.id !== p.id && a.stock > a.stockMinimo).length,
  }));
}

export function costeoPrecio(o: OverridesState) {
  return getCotizaciones(o).map(c => ({ ...c, cliente: nombreCliente(c.clienteId) }));
}

export function generadorCotizacion(o: OverridesState) {
  return costeoPrecio(o);
}

// ── Órdenes y servicio técnico ──

export function ordenesConDetalle(o: OverridesState) {
  return getOrdenes(o).map(op => ({
    ...op,
    cliente: nombreCliente(op.clienteId),
    equipo: op.equipoId ? mock.equipos.find(e => e.id === op.equipoId) : null,
  }));
}

export function registroEquipoCliente() {
  return mock.equipos.map(e => ({ ...e, cliente: nombreCliente(e.clienteId) }));
}

export function diagnosticoTecnico() {
  return mock.hallazgos.map(h => ({ ...h, orden: h.ordenId }));
}

export function actividadesResponsables(o: OverridesState) {
  const ordenes = ordenesConDetalle(o);
  const acc: Record<string, { responsable: string; total: number; abiertas: number }> = {};
  ordenes.forEach(op => {
    acc[op.responsable] ??= { responsable: op.responsable, total: 0, abiertas: 0 };
    acc[op.responsable].total++;
    if (op.estatus !== 'Facturada') acc[op.responsable].abiertas++;
  });
  return Object.values(acc);
}

export function refaccionesRequeridas() {
  return mock.movimientosInventario.filter(m => m.tipoMovimiento === 'Comprometido').map(m => ({
    ...m, producto: nombreProducto(m.productoId),
  }));
}

/** Evidencia fotográfica derivada de los hallazgos registrados por orden — no hay un repositorio
 * de imágenes separado en esta demo; se muestra como control documental, no como certificación. */
export function evidenciasFotograficas() {
  return mock.hallazgos.map(h => ({ ...h, orden: h.ordenId, evidenciaRegistrada: true }));
}

export function trabajosAdicionalesConDetalle() {
  return mock.trabajosAdicionales.map(t => ({ ...t, orden: t.ordenId }));
}

export function cierreAutorizacion(o: OverridesState) {
  return ordenesConDetalle(o).filter(op => op.estatus === 'Concluida' || op.estatus === 'Esperando refacción');
}

// ── Inventarios y compras ──

export function catalogoProductos() {
  return mock.productos;
}

export function existenciasConSemaforo() {
  return mock.productos.map(p => ({ ...p, semaforo: semaforoStock(p.stock, p.stockMinimo) }));
}

export function productosComprometidos() {
  return refaccionesRequeridas();
}

export function faltantes() {
  return existenciasConSemaforo().filter(p => p.semaforo === 'rojo');
}

export function movimientosConDetalle() {
  return mock.movimientosInventario.map(m => ({ ...m, producto: nombreProducto(m.productoId) }));
}

export function recomendacionesReposicion() {
  return existenciasConSemaforo().filter(p => p.semaforo !== 'verde').map(p => ({
    producto: p.nombre, stock: p.stock, minimo: p.stockMinimo, cantidadSugerida: Math.max(p.stockMinimo * 2 - p.stock, 0),
  }));
}

export function alertasInventario() {
  return existenciasConSemaforo().filter(p => p.semaforo !== 'verde' || !p.fotografiaValida);
}

export function rotacionYValorInventario() {
  const valorTotal = mock.productos.reduce((s, p) => s + p.precio * p.stock, 0);
  const costoDirectoTotal = mock.costos.filter(c => c.tipo === 'Refacciones').reduce((s, c) => s + c.monto, 0);
  const rotacion = valorTotal > 0 ? costoDirectoTotal / valorTotal : 0;
  return { valorTotal, rotacion, diasInventario: rotacion > 0 ? 365 / rotacion : 0 };
}

// ── Renta y mantenimiento ──

export function catalogoMontacargas() {
  return mock.montacargasRenta;
}

export function disponibilidadReservaciones() {
  return mock.montacargasRenta.filter(m => m.estado === 'Disponible');
}

export function contratosConSemaforo() {
  const hoy = HOY();
  return mock.contratosRenta.map(c => {
    const dias = diasEntre(hoy, c.fechaFin);
    return {
      ...c, cliente: nombreCliente(c.clienteId),
      montacargas: mock.montacargasRenta.find(m => m.id === c.montacargasId)?.serie ?? c.montacargasId,
      diasParaVencer: dias, semaforo: c.estatus === 'Cerrado' ? 'verde' as const : semaforoFechaProgramada(dias),
    };
  });
}

export function entregasDevoluciones() {
  return contratosConSemaforo().filter(c => c.estatus === 'Cerrado' || c.estatus === 'Vencido');
}

export function mantenimientoPreventivoProgramado() {
  return mock.mantenimientos.filter(m => m.tipo === 'Preventivo' && m.estatus !== 'Realizado');
}

export function historialServicio() {
  return mock.mantenimientos.map(m => ({
    ...m,
    equipo: m.equipoId ? (mock.equipos.find(e => e.id === m.equipoId)?.serie ?? m.equipoId) : (mock.montacargasRenta.find(r => r.id === m.montacargasId)?.serie ?? m.montacargasId),
  }));
}

export function alertasCalendario() {
  return mock.mantenimientos.filter(m => m.estatus !== 'Realizado').map(m => {
    const dias = diasEntre(HOY(), m.fechaProgramada);
    return { ...m, diasParaVencer: dias, semaforo: semaforoFechaProgramada(dias) };
  });
}

export function rentabilidadPorEquipo() {
  return mock.montacargasRenta.map(m => {
    const contratos = mock.contratosRenta.filter(c => c.montacargasId === m.id);
    const ingresos = contratos.reduce((s, c) => s + mock.facturas.filter(f => f.contratoRentaId === c.id).reduce((s2, f) => s2 + f.importe, 0), 0);
    const costos = contratos.reduce((s, c) => s + mock.costos.filter(co => co.contratoRentaId === c.id).reduce((s2, co) => s2 + co.monto, 0), 0);
    return { montacargas: `${m.marca} ${m.modelo} (${m.serie})`, ingresos, costos, margen: ingresos - costos };
  });
}

// ── Facturación y rentabilidad ──

export function facturasConDetalle() {
  return mock.facturas.map(f => ({ ...f, cliente: nombreCliente(f.clienteId) }));
}

export function pendientesFacturacion() {
  const sinFactura = mock.ordenes.filter(o => (o.estatus === 'Concluida') && !mock.facturas.some(f => f.ordenId === o.id)).map(o => ({ orden: o.id, cliente: nombreCliente(o.clienteId) }));
  const pendientes = facturasConDetalle().filter(f => f.estatus === 'Pendiente');
  return { sinFactura, pendientes };
}

export function validacionDocumental() {
  return facturasConDetalle().map(f => {
    const costosTotales = f.ordenId ? costosOrden(f.ordenId) : 0;
    return { ...f, costosTotales, consistente: f.ordenId ? f.importe >= costosTotales : true };
  });
}

export function importesCostosPorOrden() {
  return mock.ordenes.map(o => ({ orden: o.id, cliente: nombreCliente(o.clienteId), ingreso: ingresoOrden(o.id), costos: costosOrden(o.id) }));
}

export function cobranza() {
  const hoy = HOY();
  return facturasConDetalle().filter(f => f.estatus !== 'Pagada' && f.estatus !== 'Rechazada').map(f => {
    const dias = diasEntre(f.fechaVencimiento, hoy);
    return { ...f, diasVencido: dias, semaforo: semaforoVencimiento(dias) };
  });
}

export function margenesPorServicioLinea() {
  const acc: Record<string, { ingreso: number; costos: number }> = {};
  margenContribucionPorOperacion().forEach(m => {
    acc[m.tipoOperacion] ??= { ingreso: 0, costos: 0 };
    acc[m.tipoOperacion].ingreso += m.ingreso;
    acc[m.tipoOperacion].costos += m.costos;
  });
  return Object.entries(acc).map(([tipoOperacion, v]) => ({ tipoOperacion, margen: v.ingreso - v.costos, margenPct: v.ingreso > 0 ? ((v.ingreso - v.costos) / v.ingreso) * 100 : 0 }));
}

export function comparativos() {
  return margenesPorServicioLinea();
}

// ── Datos e integración ──

export function fuentesDatos() {
  return [
    { nombre: 'CRM', estado: 'Conectada (adaptador genérico)' as const },
    { nombre: 'Contabilidad', estado: 'Conciliando' as const },
    { nombre: 'Inventarios', estado: 'Conectada (adaptador genérico)' as const },
    { nombre: 'WhatsApp / correo / documentos', estado: 'Conciliando' as const },
  ];
}

export function catalogosDatosMaestros() {
  return [
    { nombre: 'Clientes', registros: mock.clientes.length },
    { nombre: 'Productos', registros: mock.productos.length },
    { nombre: 'Equipos', registros: mock.equipos.length },
    { nombre: 'Montacargas de renta', registros: mock.montacargasRenta.length },
  ];
}

export function clientesDuplicados() {
  const acc: Record<string, number> = {};
  mock.clientes.forEach(c => { const k = c.nombre.trim().toLowerCase(); acc[k] = (acc[k] ?? 0) + 1; });
  return Object.entries(acc).filter(([, n]) => n > 1).map(([nombre, veces]) => ({ nombre, veces }));
}

export function calidadDatos() {
  return {
    duplicados: clientesDuplicados(),
    sinFotografiaValida: mock.productos.filter(p => !p.fotografiaValida),
    productosInactivos: mock.productos.filter(p => !p.activo),
  };
}
