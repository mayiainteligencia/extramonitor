// Agregaciones de solo lectura sobre el store: lo que las vistas pintan, calculado en un solo lugar.
import { diasEntre, semaforoAntiguedad, semaforoFechaProgramada, semaforoStock, semaforoVencimiento } from '../../domain/planeacion/metricas';
import type { Rol } from '../../domain/auth/types';
import {
  getCotizaciones,
  getMovimientos,
  getOrdenes,
  getOverridesSnapshot,
  getPedidosSeguimiento,
  getProductos,
  mock,
  type OverridesState,
} from '../../infrastructure/planeacion/store';

const HOY = () => new Date().toISOString().slice(0, 10);

const nombreCliente = (id: string | null) => mock.clientes.find(c => c.id === id)?.nombre ?? '—';
const nombreProducto = (id: string, o: OverridesState = getOverridesSnapshot()) =>
  getProductos(o).find(p => p.id === id)?.nombre ?? id;

// ── Indicadores rectores (KPI transversales) ──

export function tiempoPromedioCotizacion() {
  const tiempos = mock.cotizaciones.map(c => {
    const sol = mock.solicitudes.find(s => s.id === c.solicitudId);
    return sol ? diasEntre(sol.fecha, c.fecha) : null;
  }).filter((d): d is number => d !== null);
  return tiempos.length ? tiempos.reduce((s, d) => s + d, 0) / tiempos.length : 0;
}

export function tasaConversionCotizaciones(o: OverridesState = getOverridesSnapshot()) {
  const cots = getCotizaciones(o);
  const emitidas = cots.filter(c => c.estatus !== 'Borrador').length;
  const aceptadas = cots.filter(c => c.estatus === 'Aceptada').length;
  return emitidas > 0 ? (aceptadas / emitidas) * 100 : 0;
}

export function pctOrdenesTrazabilidadCompleta(o: OverridesState = getOverridesSnapshot()) {
  const ordenes = getOrdenes(o);
  const total = ordenes.length;
  const completas = ordenes.filter(op => op.equipoId && op.cotizacionId).length;
  return total > 0 ? (completas / total) * 100 : 0;
}

export function pctCotizacionesValidanInventario(o: OverridesState = getOverridesSnapshot()) {
  // Los borradores del cotizador visual todavía no son cotizaciones emitidas.
  const cots = getCotizaciones(o).filter(c => c.solicitudId !== null || c.estatus !== 'Borrador');
  const total = cots.length;
  const validan = cots.filter(c => c.validaInventario).length;
  return total > 0 ? (validan / total) * 100 : 0;
}

export function pctServiciosFacturadosOportunamente(o: OverridesState = getOverridesSnapshot()) {
  const concluidas = getOrdenes(o).filter(op => op.estatus === 'Concluida' || op.estatus === 'Facturada');
  const oportunas = concluidas.filter(op => {
    const factura = mock.facturas.find(f => f.ordenId === op.id);
    return factura && op.fechaCierreReal && diasEntre(op.fechaCierreReal, factura.fechaEmision) <= 5;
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

export function margenContribucionPorOperacion(o: OverridesState = getOverridesSnapshot()) {
  return getOrdenes(o).map(op => {
    const ingreso = ingresoOrden(op.id);
    const costos = costosOrden(op.id);
    const margen = ingreso - costos;
    return {
      ordenId: op.id,
      cliente: nombreCliente(op.clienteId),
      tipoOperacion: op.tipoOperacion,
      ingreso,
      costos,
      margen,
      margenPct: ingreso > 0 ? (margen / ingreso) * 100 : 0,
    };
  });
}

// ── Seguimiento de pedidos (SEGUIMIENTO_PEDIDOS) ──

export function pedidosSeguimientoConDetalle(o: OverridesState = getOverridesSnapshot()) {
  const prods = getProductos(o);
  return getPedidosSeguimiento(o).map(p => {
    const prod = prods.find(x => x.id === p.productoId);
    const disponibleActual = prod?.disponible ?? 0;
    const surtimientoAuto = disponibleActual >= p.cantidad ? 'Surtir de stock' as const : p.surtimiento;
    return {
      ...p,
      cliente: nombreCliente(p.clienteId),
      productoNombre: prod?.nombre ?? p.productoId,
      disponibleActual,
      surtimientoAuto,
    };
  });
}

export function resumenPedidosSeguimiento(o: OverridesState = getOverridesSnapshot()) {
  const pedidos = getPedidosSeguimiento(o);
  const abiertos = pedidos.filter(p => !['Entregado', 'Facturado', 'Cancelado', 'Cotización'].includes(p.estatus));
  const enEsperaProveedor = pedidos.filter(p => p.estatus === 'En espera de proveedor');
  const cotizacionesAbiertas = pedidos.filter(p => p.estatus === 'Cotización');
  const anticiposTotal = pedidos.filter(p => p.estatus !== 'Cancelado').reduce((s, p) => s + p.anticipo, 0);
  const saldoPorCobrarTotal = pedidos.filter(p => p.estatus !== 'Cancelado').reduce((s, p) => s + p.saldo, 0);
  return {
    pedidosAbiertos: abiertos.length,
    enEsperaProveedor: enEsperaProveedor.length,
    cotizacionesAbiertas: cotizacionesAbiertas.length,
    anticiposTotal,
    saldoPorCobrarTotal,
  };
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

export function clientesRecurrentesYRecompra(o: OverridesState = getOverridesSnapshot()) {
  const ordenes = getOrdenes(o);
  const pedidos = getPedidosSeguimiento(o);
  return mock.clientes.map(c => {
    const ops = ordenes.filter(op => op.clienteId === c.id).length + pedidos.filter(p => p.clienteId === c.id).length;
    return { cliente: c.nombre, ordenes: ops, recurrente: ops > 1 };
  });
}

// ── Cotizador visual ──

export function solicitudesConDetalle() {
  return mock.solicitudes.map(s => ({ ...s, cliente: nombreCliente(s.clienteId) }));
}

export function catalogoVisual(o: OverridesState = getOverridesSnapshot()) {
  return getProductos(o);
}

export function identificacionAsistida(o: OverridesState = getOverridesSnapshot()) {
  return getProductos(o).filter(p => !p.fotografiaValida);
}

export function verificacionCompatibilidad(o: OverridesState = getOverridesSnapshot()) {
  const prods = getProductos(o);
  return mock.equipos.map(e => ({
    ...e,
    cliente: nombreCliente(e.clienteId),
    compatibles: prods.filter(p =>
      p.aplicacionTecnica.toLowerCase().includes(e.marca.toLowerCase()) ||
      p.aplicacionTecnica.toLowerCase().includes(e.modelo.toLowerCase())
    ),
  }));
}

export function disponibilidadAlternativas(o: OverridesState = getOverridesSnapshot()) {
  const prods = getProductos(o);
  return prods.map(p => ({
    ...p,
    semaforo: semaforoStock(p.disponible, p.stockMinimo),
    alternativas: prods.filter(a => a.prefijo === p.prefijo && a.id !== p.id && a.disponible > a.stockMinimo).length,
  }));
}

export function costeoPrecio(o: OverridesState = getOverridesSnapshot()) {
  return getCotizaciones(o).map(c => ({ ...c, cliente: nombreCliente(c.clienteId) }));
}

export function generadorCotizacion(o: OverridesState = getOverridesSnapshot()) {
  return costeoPrecio(o);
}

// ── Órdenes y servicio técnico ──

export function ordenesConDetalle(o: OverridesState = getOverridesSnapshot()) {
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

export function actividadesResponsables(o: OverridesState = getOverridesSnapshot()) {
  const ordenes = ordenesConDetalle(o);
  const acc: Record<string, { responsable: string; total: number; abiertas: number }> = {};
  ordenes.forEach(op => {
    acc[op.responsable] ??= { responsable: op.responsable, total: 0, abiertas: 0 };
    acc[op.responsable].total++;
    if (op.estatus !== 'Facturada') acc[op.responsable].abiertas++;
  });
  return Object.values(acc);
}

export function refaccionesRequeridas(o: OverridesState = getOverridesSnapshot()) {
  return getPedidosSeguimiento(o)
    .filter(p => p.apartaStock)
    .map(p => ({
      id: p.id,
      ordenId: p.folio,
      producto: nombreProducto(p.productoId, o),
      cantidad: p.cantidad,
      estatus: p.estatus,
    }));
}

export function evidenciasFotograficas() {
  return mock.hallazgos.map(h => ({ ...h, orden: h.ordenId, evidenciaRegistrada: true }));
}

export function trabajosAdicionalesConDetalle() {
  return mock.trabajosAdicionales.map(t => ({ ...t, orden: t.ordenId }));
}

export function cierreAutorizacion(o: OverridesState = getOverridesSnapshot()) {
  return ordenesConDetalle(o).filter(op => op.estatus === 'Concluida' || op.estatus === 'Esperando refacción');
}

// ── Inventarios y compras ──

export function catalogoProductos(o: OverridesState = getOverridesSnapshot()) {
  return getProductos(o);
}

export function existenciasConSemaforo(o: OverridesState = getOverridesSnapshot()) {
  return getProductos(o).map(p => ({ ...p, semaforo: semaforoStock(p.disponible, p.stockMinimo) }));
}

export function productosComprometidos(o: OverridesState = getOverridesSnapshot()) {
  return refaccionesRequeridas(o);
}

export function faltantes(o: OverridesState = getOverridesSnapshot()) {
  return existenciasConSemaforo(o).filter(p => p.semaforo === 'rojo' && p.activo);
}

export function movimientosConDetalle(o: OverridesState = getOverridesSnapshot()) {
  return getMovimientos(o).map(m => ({ ...m, producto: nombreProducto(m.productoId, o) }));
}

export function recomendacionesReposicion(o: OverridesState = getOverridesSnapshot()) {
  return existenciasConSemaforo(o)
    .filter(p => p.activo && p.semaforo !== 'verde')
    .map(p => ({
      producto: `${p.codigo} · ${p.nombre}`,
      stock: p.disponible,
      minimo: p.stockMinimo,
      cantidadSugerida: Math.max(p.stockMinimo * 2 - p.disponible, 1),
    }));
}

export function alertasInventario(o: OverridesState = getOverridesSnapshot()) {
  return existenciasConSemaforo(o).filter(p => p.semaforo !== 'verde' || !p.fotografiaValida);
}

export function rotacionYValorInventario(o: OverridesState = getOverridesSnapshot()) {
  const prods = getProductos(o);
  const valorTotal = prods.reduce((s, p) => s + p.valorInventarioCosto, 0);
  const valorVentaLista = prods.reduce((s, p) => s + p.precio * p.stock, 0);
  const costoDirectoTotal = mock.costos.filter(c => c.tipo === 'Refacciones').reduce((s, c) => s + c.monto, 0);
  const rotacion = valorTotal > 0 ? (costoDirectoTotal * 4) / valorTotal : 0;
  return { valorTotal, valorVentaLista, rotacion, diasInventario: rotacion > 0 ? 365 / rotacion : 0 };
}

export function valorInventarioPorFamilia(o: OverridesState = getOverridesSnapshot()) {
  const prods = getProductos(o);
  return mock.parametros.familiasPrefijo.map(f => {
    const items = prods.filter(p => p.prefijo === f.prefijo);
    const valorCosto = items.reduce((s, p) => s + p.valorInventarioCosto, 0);
    const unidades = items.reduce((s, p) => s + p.stock, 0);
    return { prefijo: f.prefijo, familia: f.categoria, zona: f.zona, valorCosto, unidades, skus: items.length };
  });
}

// ── Trazabilidad cronológica por pieza y por equipo ──

export interface EventoCronologico {
  id: string;
  fecha: string;
  tipo: 'Vale almacén' | 'Pedido' | 'Cotización' | 'Orden de trabajo' | 'Contrato renta' | 'Mantenimiento' | 'Hallazgo';
  titulo: string;
  detalle: string;
  actor: string;
  estado: string;
  tono: 'ok' | 'pend' | 'alerta';
}

export function historialCronologicoPieza(productoId: string, o: OverridesState = getOverridesSnapshot()): EventoCronologico[] {
  const eventos: EventoCronologico[] = [];

  getMovimientos(o).filter(m => m.productoId === productoId).forEach(m => {
    eventos.push({
      id: m.id,
      fecha: m.fecha,
      tipo: 'Vale almacén',
      titulo: `${m.folioVale} · ${m.tipoMovimiento} (${m.cantidad} u.)`,
      detalle: `${m.contraparte} · Ref: ${m.referencia}${m.notas ? ` — ${m.notas}` : ''}`,
      actor: m.responsable,
      estado: `Exist. ${m.existenciaResultante}`,
      tono: m.tipoMovimiento === 'Entrada' ? 'ok' : 'pend',
    });
  });

  getPedidosSeguimiento(o).filter(p => p.productoId === productoId).forEach(p => {
    eventos.push({
      id: p.id,
      fecha: p.fechaPedido,
      tipo: 'Pedido',
      titulo: `${p.folio} · ${p.tipoVenta} (${p.cantidad} u.)`,
      detalle: `${nombreCliente(p.clienteId)} — ${p.requerimiento}`,
      actor: p.contacto,
      estado: p.estatus,
      tono: p.estatus === 'Cancelado' ? 'alerta' : p.apartaStock ? 'pend' : 'ok',
    });
  });

  getCotizaciones(o).filter(c => c.items.some(i => i.productoId === productoId)).forEach(c => {
    eventos.push({
      id: c.id,
      fecha: c.fecha,
      tipo: 'Cotización',
      titulo: `${c.id} · Cotización visual`,
      detalle: `${nombreCliente(c.clienteId)} · Valida stock: ${c.validaInventario ? 'Sí' : 'No'}`,
      actor: c.solicitudId === null ? 'Cotizador visual' : 'Marco Ríos (Comercial)',
      estado: c.estatus,
      tono: c.estatus === 'Aceptada' ? 'ok' : c.estatus === 'Rechazada' ? 'alerta' : 'pend',
    });
  });

  return eventos.sort((a, b) => b.fecha.localeCompare(a.fecha));
}

export function historialCronologicoEquipo(unidadId: string, o: OverridesState = getOverridesSnapshot()): EventoCronologico[] {
  const eventos: EventoCronologico[] = [];

  mock.contratosRenta.filter(c => c.montacargasId === unidadId).forEach(c => {
    eventos.push({
      id: c.id,
      fecha: c.fechaInicio,
      tipo: 'Contrato renta',
      titulo: `${c.id} · Renta mensual`,
      detalle: `${nombreCliente(c.clienteId)} · ${c.fechaInicio} a ${c.fechaFin}`,
      actor: 'Marco Ríos (Comercial)',
      estado: c.estatus,
      tono: c.estatus === 'Vencido' ? 'alerta' : c.estatus === 'Próximo a vencer' ? 'pend' : 'ok',
    });
  });

  getOrdenes(o).filter(op => op.equipoId === unidadId).forEach(op => {
    eventos.push({
      id: op.id,
      fecha: op.fechaApertura,
      tipo: 'Orden de trabajo',
      titulo: `${op.id} · ${op.tipoOperacion}`,
      detalle: `${nombreCliente(op.clienteId)} · Cierre est.: ${op.fechaCierreEstimada}`,
      actor: op.responsable,
      estado: op.estatus,
      tono: op.estatus === 'Facturada' || op.estatus === 'Concluida' ? 'ok' : 'pend',
    });
    mock.hallazgos.filter(h => h.ordenId === op.id).forEach(h => {
      eventos.push({
        id: h.id,
        fecha: h.fecha,
        tipo: 'Hallazgo',
        titulo: `Hallazgo en ${op.id}`,
        detalle: h.descripcion,
        actor: op.responsable,
        estado: h.requiereTrabajoAdicional ? 'Trabajo adicional' : 'Informativo',
        tono: h.requiereTrabajoAdicional ? 'alerta' : 'ok',
      });
    });
  });

  mock.mantenimientos.filter(m => m.montacargasId === unidadId || m.equipoId === unidadId).forEach(m => {
    eventos.push({
      id: m.id,
      fecha: m.fechaRealizada ?? m.fechaProgramada,
      tipo: 'Mantenimiento',
      titulo: `${m.id} · Mantenimiento ${m.tipo.toLowerCase()}`,
      detalle: `Programado: ${m.fechaProgramada}${m.fechaRealizada ? ` · Realizado: ${m.fechaRealizada}` : ''}`,
      actor: m.responsable,
      estado: m.estatus,
      tono: m.estatus === 'Realizado' ? 'ok' : m.estatus === 'Vencido' ? 'alerta' : 'pend',
    });
  });

  return eventos.sort((a, b) => b.fecha.localeCompare(a.fecha));
}

// ── Renta, mantenimientos y tarifarios ──

export function catalogoMontacargas() {
  return mock.montacargasRenta;
}

export function tarifariosRentaYPrensado() {
  return {
    renta: mock.tarifarioRenta,
    prensado: mock.tarifarioPrensado,
  };
}

export function disponibilidadReservaciones() {
  return mock.montacargasRenta.filter(m => m.estado === 'Disponible');
}

export function contratosConSemaforo() {
  const hoy = HOY();
  return mock.contratosRenta.map(c => {
    const dias = diasEntre(hoy, c.fechaFin);
    return {
      ...c,
      cliente: nombreCliente(c.clienteId),
      montacargas: mock.montacargasRenta.find(m => m.id === c.montacargasId)?.serie ?? c.montacargasId,
      diasParaVencer: dias,
      semaforo: c.estatus === 'Cerrado' ? 'verde' as const : semaforoFechaProgramada(dias),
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

// ── Facturación y rentabilidad (6 líneas de negocio) ──

export function facturasConDetalle() {
  return mock.facturas.map(f => ({ ...f, cliente: nombreCliente(f.clienteId) }));
}

export function pendientesFacturacion(o: OverridesState = getOverridesSnapshot()) {
  const sinFactura = getOrdenes(o)
    .filter(op => op.estatus === 'Concluida' && !mock.facturas.some(f => f.ordenId === op.id))
    .map(op => ({ orden: op.id, cliente: nombreCliente(op.clienteId) }));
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

export function margenesPorServicioLinea(o: OverridesState = getOverridesSnapshot()) {
  const acc: Record<string, { ingreso: number; costos: number }> = {};
  margenContribucionPorOperacion(o).forEach(m => {
    acc[m.tipoOperacion] ??= { ingreso: 0, costos: 0 };
    acc[m.tipoOperacion].ingreso += m.ingreso;
    acc[m.tipoOperacion].costos += m.costos;
  });

  const prods = getProductos(o);
  getPedidosSeguimiento(o)
    .filter(p => p.estatus !== 'Cancelado' && p.estatus !== 'Cotización')
    .forEach(p => {
      const prod = prods.find(x => x.id === p.productoId);
      const costoEst = (prod?.costoUnitario ?? p.precioPactadoSinIva * 0.72) * p.cantidad;
      acc[p.tipoVenta] ??= { ingreso: 0, costos: 0 };
      acc[p.tipoVenta].ingreso += p.subtotal;
      acc[p.tipoVenta].costos += costoEst;
    });

  mock.contratosRenta.forEach(c => {
    acc['Renta'] ??= { ingreso: 0, costos: 0 };
    acc['Renta'].ingreso += c.montoMensual;
    acc['Renta'].costos += Math.round(c.montoMensual * 0.48);
  });

  return Object.entries(acc).map(([tipoOperacion, v]) => ({
    tipoOperacion,
    ingreso: v.ingreso,
    costos: v.costos,
    margen: v.ingreso - v.costos,
    margenPct: v.ingreso > 0 ? ((v.ingreso - v.costos) / v.ingreso) * 100 : 0,
  }));
}

export function comparativos(o: OverridesState = getOverridesSnapshot()) {
  return margenesPorServicioLinea(o);
}

// ── Datos e integración ──

export function fuentesDatos() {
  return [
    { nombre: 'Base Excel Homologada (GID)', estado: 'Conectada (13 familias · 7 hojas)' as const },
    { nombre: 'CRM / Leads multicanal', estado: 'Conectada (adaptador genérico)' as const },
    { nombre: 'Contabilidad / Facturación CFDI', estado: 'Conciliando' as const },
    { nombre: 'WhatsApp / correo / documentos', estado: 'Conciliando' as const },
  ];
}

export function hojasExcelHomologadas(o: OverridesState = getOverridesSnapshot()) {
  return [
    { hoja: 'CATALOGO_INVENTARIO', descripcion: '13 familias PREFIJO-####, Zonas 0–6, balance inicial/entradas/salidas/apartado', registros: getProductos(o).length },
    { hoja: 'SEGUIMIENTO_PEDIDOS', descripcion: 'Pedidos B2B/B2C, surtimiento stock vs proveedor, anticipos y saldos', registros: getPedidosSeguimiento(o).length },
    { hoja: 'MOVIMIENTOS', descripcion: 'Kárdex de entradas y salidas con folio de vale', registros: getMovimientos(o).length },
    { hoja: 'TARIFARIO RENTAS Y PRENSADO', descripcion: 'Tarifas Día/Semana/Mes y prensado hidráulico por medida', registros: mock.tarifarioRenta.length + mock.tarifarioPrensado.length },
    { hoja: 'LISTAS', descripcion: 'Parámetros (Margen 32%, IVA 16%, TC $20.00) y reglas de apartado', registros: mock.parametros.familiasPrefijo.length + mock.parametros.reglasEstatusPedido.length },
    { hoja: 'FLOTA_Y_EQUIPOS', descripcion: 'Flota propia en renta y parque de montacargas de clientes', registros: mock.montacargasRenta.length + mock.equipos.length },
  ];
}

export function catalogosDatosMaestros(o: OverridesState = getOverridesSnapshot()) {
  return [
    { nombre: 'Clientes', registros: mock.clientes.length },
    { nombre: 'Productos (13 familias)', registros: getProductos(o).length },
    { nombre: 'Pedidos en seguimiento', registros: getPedidosSeguimiento(o).length },
    { nombre: 'Movimientos / Vales', registros: getMovimientos(o).length },
    { nombre: 'Equipos de clientes', registros: mock.equipos.length },
    { nombre: 'Montacargas de renta', registros: mock.montacargasRenta.length },
  ];
}

export function clientesDuplicados() {
  const acc: Record<string, number> = {};
  mock.clientes.forEach(c => { const k = c.nombre.trim().toLowerCase(); acc[k] = (acc[k] ?? 0) + 1; });
  return Object.entries(acc).filter(([, n]) => n > 1).map(([nombre, veces]) => ({ nombre, veces }));
}

export function calidadDatos(o: OverridesState = getOverridesSnapshot()) {
  const prods = getProductos(o);
  return {
    duplicados: clientesDuplicados(),
    sinFotografiaValida: prods.filter(p => !p.fotografiaValida),
    productosInactivos: prods.filter(p => !p.activo),
  };
}

export function puedeVerCostos(rol: Rol): boolean {
  return rol === 'direccion' || rol === 'inventarios' || rol === 'administracion';
}
