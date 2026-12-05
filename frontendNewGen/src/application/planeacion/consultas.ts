// Agregaciones de solo lectura sobre el store: lo que las vistas pintan, calculado en un solo lugar.
import { diasEntre, semaforoAntiguedad, semaforoFechaCompra, semaforoPedido, semaforoStock, semaforoVencimiento } from '../../domain/planeacion/metricas';
import { getPedidos, mock, type OverridesState } from '../../infrastructure/planeacion/store';

const HOY = () => new Date().toISOString().slice(0, 10);

const nombreCliente = (id: string) => mock.clientes.find(c => c.id === id)?.nombre ?? id;
const nombreProducto = (id: string) => mock.productos.find(p => p.id === id)?.nombre ?? id;
const nombreProveedor = (id: string) => mock.proveedores.find(p => p.id === id)?.nombre ?? id;

// ── Pedidos (base compartida) ──

export function pedidosConRiesgo(o: OverridesState) {
  const hoy = HOY();
  return getPedidos(o).map(p => {
    const dias = diasEntre(hoy, p.fechaPrometida);
    return { ...p, cliente: nombreCliente(p.clienteId), diasParaFecha: dias, riesgo: semaforoPedido(p.estado, dias) };
  });
}

function costosPedido(pedidoId: string): number {
  return mock.costosLogisticos.filter(c => c.pedidoId === pedidoId).reduce((s, c) => s + c.monto, 0);
}

function ingresoPedido(pedidoId: string): number {
  return mock.facturas.filter(f => f.pedidoId === pedidoId).reduce((s, f) => s + f.importe, 0);
}

// ── Dashboard ejecutivo ──

/** Indicador rector: % de pedidos entregados completos y en la fecha ORIGINALMENTE comprometida
 * (no la fecha vigente, aunque haya sido autorizada a cambiar). */
export function indicadorRector() {
  const entregados = mock.pedidos.filter(p => p.estado === 'Entregado' || p.estado === 'Cerrado');
  const aTiempo = entregados.filter(p => {
    const entrega = mock.entregas.find(e => e.pedidoId === p.id && e.estatus === 'Confirmada');
    return entrega && entrega.fecha <= p.fechaPrometida && entrega.cantidadEntregada >= entrega.cantidadTotal;
  });
  return { pct: entregados.length > 0 ? (aTiempo.length / entregados.length) * 100 : 0, total: entregados.length, aTiempo: aTiempo.length };
}

/** Entrega a tiempo conforme a la fecha VIGENTE autorizada (se muestra aparte, nunca mezclada con el indicador rector). */
export function entregaATiempoVigente() {
  const entregados = mock.pedidos.filter(p => p.estado === 'Entregado' || p.estado === 'Cerrado');
  const aTiempo = entregados.filter(p => {
    const entrega = mock.entregas.find(e => e.pedidoId === p.id && e.estatus === 'Confirmada');
    return entrega && entrega.fecha <= p.fechaEstimada;
  });
  return entregados.length > 0 ? (aTiempo.length / entregados.length) * 100 : 0;
}

export function resumenClientes() {
  return mock.clientes.map(c => ({ ...c, pedidos: mock.pedidos.filter(p => p.clienteId === c.id).length }));
}

export function resumenInventarios() {
  return mock.productos.map(p => ({ ...p, semaforo: semaforoStock(p.stock, p.stockMinimo) }));
}

// ── Seguimiento de pedidos ──

export function pedidosPorEstado(o: OverridesState) {
  const pedidos = pedidosConRiesgo(o);
  const acc: Record<string, number> = {};
  pedidos.forEach(p => { acc[p.estado] = (acc[p.estado] ?? 0) + 1; });
  return Object.entries(acc).map(([estado, cantidad]) => ({ estado, cantidad }));
}

export function entregasProximas(o: OverridesState) {
  return pedidosConRiesgo(o).filter(p => p.diasParaFecha >= 0 && p.diasParaFecha <= 5 && p.estado !== 'Entregado' && p.estado !== 'Cerrado');
}

export function entregasAtrasadas(o: OverridesState) {
  return pedidosConRiesgo(o).filter(p => p.riesgo === 'vencido');
}

export function entregasParciales() {
  return mock.entregas.filter(e => e.estatus === 'Parcial').map(e => {
    const pedido = mock.pedidos.find(p => p.id === e.pedidoId);
    return { ...e, cliente: pedido ? nombreCliente(pedido.clienteId) : '—' };
  });
}

export function historialSeguimiento(o: OverridesState) {
  return o.bitacora.slice(0, 50);
}

// ── Inteligencia anticipativa ──

export function semaforoPedidos(o: OverridesState) {
  return pedidosConRiesgo(o);
}

export function alertasYCausas(o: OverridesState) {
  return pedidosConRiesgo(o).filter(p => p.riesgo !== 'verde').map(p => ({
    ...p,
    causa: p.estado === 'Pendiente de inventario' ? 'Inventario insuficiente' : p.estado === 'En incidencia' ? 'Incidencia logística abierta' : p.riesgo === 'vencido' ? 'Fecha comprometida transcurrida' : 'Fecha próxima sin confirmación completa',
  }));
}

export function priorizacionAcciones(o: OverridesState) {
  const orden: Record<string, number> = { vencido: 0, rojo: 1, amarillo: 2, verde: 3 };
  return [...alertasYCausas(o)].sort((a, b) => orden[a.riesgo] - orden[b.riesgo]);
}

export function historialAccionesConDetalle() {
  return mock.acciones.map(a => {
    const inc = mock.incidencias.find(i => i.id === a.incidenciaId);
    return { ...a, pedido: inc?.pedidoId ?? '—' };
  });
}

// ── Inventarios y disponibilidad ──

export function existenciasConSemaforo() {
  return mock.productos.map(p => ({ ...p, semaforo: semaforoStock(p.stock, p.stockMinimo) }));
}

export function inventarioComprometidoConDetalle() {
  return mock.inventarioComprometido.map(i => ({ ...i, producto: nombreProducto(i.productoId), pedido: i.pedidoId }));
}

export function faltantes() {
  return existenciasConSemaforo().filter(p => p.semaforo === 'rojo');
}

export function abastecimientoPendiente() {
  const hoy = HOY();
  return mock.ordenesCompra.filter(o => o.estatus !== 'Recibida').map(o => {
    const dias = diasEntre(hoy, o.fechaEntregaEstimada);
    return { ...o, producto: nombreProducto(o.productoId), proveedor: nombreProveedor(o.proveedorId), diasParaVencer: dias, semaforo: semaforoFechaCompra(dias) };
  });
}

export function productosCriticos() {
  return existenciasConSemaforo().filter(p => p.critico);
}

export function disponibilidadPorPedidoProducto(o: OverridesState) {
  return getPedidos(o).flatMap(p =>
    mock.partidas.filter(pt => pt.pedidoId === p.id).map(pt => {
      const prod = mock.productos.find(x => x.id === pt.productoId);
      return { pedidoId: p.id, cliente: nombreCliente(p.clienteId), producto: prod?.nombre ?? pt.productoId, cantidad: pt.cantidad, disponible: (prod?.stock ?? 0) >= pt.cantidad };
    }),
  );
}

export function alertasInventario() {
  return existenciasConSemaforo().filter(p => p.semaforo !== 'verde');
}

export function reposicionYProveedores() {
  return existenciasConSemaforo().filter(p => p.semaforo !== 'verde').map(p => ({
    producto: p.nombre, stock: p.stock, minimo: p.stockMinimo,
    proveedor: mock.proveedores.find(pr => pr.productos.includes(p.id))?.nombre ?? '—',
  }));
}

// ── Logística y entregas ──

export function pedidosEnEstado(o: OverridesState, estado: string) {
  return getPedidos(o).filter(p => p.estado === estado).map(p => ({ ...p, cliente: nombreCliente(p.clienteId) }));
}

export function confirmacionesEntrega() {
  return mock.entregas.map(e => {
    const pedido = mock.pedidos.find(p => p.id === e.pedidoId);
    return { ...e, cliente: pedido ? nombreCliente(pedido.clienteId) : '—' };
  });
}

export function incidenciasConDetalle() {
  return mock.incidencias.map(i => {
    const pedido = mock.pedidos.find(p => p.id === i.pedidoId);
    const dias = diasEntre(i.fecha);
    return { ...i, cliente: pedido ? nombreCliente(pedido.clienteId) : '—', diasAbierta: dias, semaforo: i.estatus === 'Resuelta' ? 'verde' as const : semaforoAntiguedad(dias) };
  });
}

export function accionesYResponsables() {
  return historialAccionesConDetalle();
}

// ── Comercial y clientes ──

export function pedidosPorCliente(o: OverridesState) {
  return mock.clientes.map(c => ({ cliente: c.nombre, pedidos: getPedidos(o).filter(p => p.clienteId === c.id).length }));
}

export function cumplimientoPorCuenta(o: OverridesState) {
  return mock.clientes.map(c => {
    const pedidosCliente = getPedidos(o).filter(p => p.clienteId === c.id);
    const cerrados = pedidosCliente.filter(p => p.estado === 'Cerrado' || p.estado === 'Entregado');
    const conIncidencia = pedidosCliente.filter(p => mock.incidencias.some(i => i.pedidoId === p.id));
    return { cliente: c.nombre, pedidos: pedidosCliente.length, cerrados: cerrados.length, conIncidencia: conIncidencia.length };
  }).filter(c => c.pedidos > 0);
}

export function incidenciasRecurrentesPorCliente() {
  const acc: Record<string, number> = {};
  mock.incidencias.forEach(i => {
    const pedido = mock.pedidos.find(p => p.id === i.pedidoId);
    if (!pedido) return;
    const cliente = nombreCliente(pedido.clienteId);
    acc[cliente] = (acc[cliente] ?? 0) + 1;
  });
  return Object.entries(acc).filter(([, n]) => n > 1).map(([cliente, incidencias]) => ({ cliente, incidencias }));
}

export function clientesConPedidosEnRiesgo(o: OverridesState) {
  const riesgosos = pedidosConRiesgo(o).filter(p => p.riesgo !== 'verde');
  const acc: Record<string, number> = {};
  riesgosos.forEach(p => { acc[p.cliente] = (acc[p.cliente] ?? 0) + 1; });
  return Object.entries(acc).map(([cliente, pedidos]) => ({ cliente, pedidos }));
}

export function historialYFrecuenciaCompra() {
  return mock.clientes.map(c => ({ cliente: c.nombre, pedidos: mock.pedidos.filter(p => p.clienteId === c.id).length }));
}

export function recurrencia() {
  return historialYFrecuenciaCompra().map(c => ({ ...c, recurrente: c.pedidos > 1 }));
}

export function proyectosEspeciales(o: OverridesState) {
  return getPedidos(o).filter(p => p.tipo === 'Proyecto especial').map(p => ({ ...p, cliente: nombreCliente(p.clienteId) }));
}

// ── Finanzas y rentabilidad ──

export function pedidosEIngresos() {
  return mock.pedidos.map(p => ({ pedido: p.id, cliente: nombreCliente(p.clienteId), ingreso: ingresoPedido(p.id) })).filter(p => p.ingreso > 0);
}

export function costosLogisticosPorTipo() {
  const acc: Record<string, number> = {};
  mock.costosLogisticos.forEach(c => { acc[c.tipo] = (acc[c.tipo] ?? 0) + c.monto; });
  return Object.entries(acc).map(([tipo, monto]) => ({ tipo, monto }));
}

export function entregasExtraordinariasYReprogramaciones() {
  return mock.costosLogisticos.filter(c => c.tipo === 'Entrega extraordinaria' || c.tipo === 'Reprogramación').map(c => ({ ...c, pedido: c.pedidoId }));
}

export function margenPorPedido() {
  return mock.pedidos.map(p => {
    const ingreso = ingresoPedido(p.id);
    const costos = costosPedido(p.id);
    return { pedido: p.id, cliente: nombreCliente(p.clienteId), ingreso, costos, margen: ingreso - costos };
  }).filter(p => p.ingreso > 0);
}

export function facturacionYCobranza() {
  const hoy = HOY();
  return mock.facturas.map(f => {
    const dias = diasEntre(f.fechaVencimiento, hoy);
    return { ...f, cliente: nombreCliente(f.clienteId), diasVencido: dias, semaforo: f.estatus === 'Pagada' ? 'verde' as const : semaforoVencimiento(dias) };
  });
}

export function controlDocumentosEstados(o: OverridesState) {
  return getPedidos(o).map(p => ({ ...p, cliente: nombreCliente(p.clienteId), factura: mock.facturas.find(f => f.pedidoId === p.id)?.estatus ?? 'Sin factura' }));
}

// ── Datos e integración ──

export function fuentesDatos() {
  return [
    { nombre: 'SAP Business One', estado: 'Conectada (adaptador SAP B1)' as const },
    { nombre: 'COI', estado: 'Conciliando' as const },
    { nombre: 'NOI', estado: 'Conciliando' as const },
    { nombre: 'Correo y registros logísticos autorizados', estado: 'Conciliando' as const },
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
    pedidosSinResponsable: mock.pedidos.filter(p => !p.responsable),
    productosSinCategoria: mock.productos.filter(p => !p.categoria),
  };
}
