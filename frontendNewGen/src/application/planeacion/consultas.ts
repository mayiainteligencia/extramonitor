// Agregaciones de solo lectura sobre el store: lo que las vistas pintan, calculado en un solo lugar.
import { diasEntre, semaforoAntiguedad, semaforoFechaCompra, semaforoStock, semaforoVencimiento } from '../../domain/planeacion/metricas';
import { getConsignaciones, mock, type OverridesState } from '../../infrastructure/planeacion/store';

const HOY = () => new Date().toISOString().slice(0, 10);

// ── Inventarios ──

export function stockPorMaterial() {
  return mock.materiales.map(m => {
    const neto = mock.movimientosInventario
      .filter(mv => mv.codigo === m.id)
      .reduce((s, mv) => s + (mv.tipoMovimiento === 'Entrada' ? mv.cantidad : mv.tipoMovimiento === 'Salida' ? -mv.cantidad : 0), 0);
    return { ...m, stock: neto, semaforo: semaforoStock(neto, m.stockMinimo) };
  });
}

export function valorInventarioResumen() {
  const porEstado = (estado: string) => mock.movimientosInventario
    .filter(mv => mv.estadoCalidad === estado)
    .reduce((s, mv) => s + mv.costoAutorizado * (mv.tipoMovimiento === 'Salida' ? -1 : 1), 0);
  const disponible = porEstado('Aprobado');
  const enCuarentena = mock.movimientosInventario.filter(mv => mv.estadoCalidad === 'Cuarentena').reduce((s, mv) => s + mv.costoAutorizado, 0);
  const rechazado = mock.movimientosInventario.filter(mv => mv.estadoCalidad === 'Rechazado').reduce((s, mv) => s + mv.costoAutorizado, 0);
  const enConsignacion = mock.consignaciones.reduce((s, c) => {
    const p = mock.productos.find(x => x.id === c.productoId);
    return s + c.cantidadDisponible * (p?.precioLista ?? 0);
  }, 0);
  return { disponible, enCuarentena, rechazado, enConsignacion, valorTotal: disponible + enCuarentena + enConsignacion };
}

export function rotacionInventario() {
  const { valorTotal } = valorInventarioResumen();
  const costoDirectoTotal = mock.costos.filter(c => c.tipo === 'Directo').reduce((s, c) => s + c.monto, 0);
  const rotacion = valorTotal > 0 ? costoDirectoTotal / valorTotal : 0;
  const diasInventario = rotacion > 0 ? 365 / rotacion : 0;
  return { rotacion, diasInventario };
}

export function materialesCriticosEnRiesgo() {
  return stockPorMaterial().filter(m => m.critico && m.semaforo !== 'verde');
}

// ── Consignaciones ──

export function consignacionesConDetalle(o: OverridesState) {
  return getConsignaciones(o).map(c => ({
    ...c,
    cliente: mock.clientes.find(x => x.id === c.clienteId)?.nombre ?? c.clienteId,
    producto: mock.productos.find(x => x.id === c.productoId)?.nombre ?? c.productoId,
  }));
}

export function consignacionesPorEstatus(o: OverridesState) {
  const estatus = ['Entregado', 'Confirmado', 'Conciliado', 'Facturado', 'Devuelto'] as const;
  const consignaciones = getConsignaciones(o);
  return estatus.map(e => ({ estatus: e, cantidad: consignaciones.filter(c => c.estatus === e).length })).filter(e => e.cantidad > 0);
}

// ── Compras y abastecimiento ──

export function comprasConSemaforo() {
  return mock.compras.filter(c => c.estatus !== 'Recibida').map(c => {
    const dias = diasEntre(HOY(), c.fechaEntregaEstimada);
    return {
      ...c,
      material: mock.materiales.find(m => m.id === c.materialId)?.nombre ?? c.materialId,
      proveedor: mock.proveedores.find(p => p.id === c.proveedorId)?.nombre ?? c.proveedorId,
      diasParaVencer: dias,
      semaforo: semaforoFechaCompra(dias),
    };
  });
}

export function recomendacionesReposicion() {
  return stockPorMaterial().filter(m => m.semaforo !== 'verde').map(m => ({
    material: m.nombre,
    stock: m.stock,
    minimo: m.stockMinimo,
    cantidadSugerida: Math.max(m.stockMaximo - m.stock, 0),
    proveedor: mock.proveedores.find(p => p.materiales.includes(m.id))?.nombre ?? '—',
  }));
}

// ── Rentabilidad ──
// Margen de contribución y operativo: "pend" — no hay línea base ni costeo aprobado por la
// dirección para publicarlos como cifra de negocio. Se muestran costos e ingresos itemizados,
// nunca un margen calculado con datos que no han sido autorizados.

export function margenPorProducto() {
  return mock.productos.map(p => ({ producto: p.nombre, disponible: false as const }));
}

export function margenPorLinea() {
  return Array.from(new Set(mock.productos.map(p => p.linea))).map(linea => ({ linea, disponible: false as const }));
}

export function margenPorCliente() {
  return mock.clientes.map(c => ({ cliente: c.nombre, disponible: false as const }));
}

export function capitalDeTrabajo() {
  return { disponible: false as const };
}

export function costosPorTipo() {
  const acc: Record<string, number> = {};
  mock.costos.forEach(c => { acc[c.tipo] = (acc[c.tipo] ?? 0) + c.monto; });
  return Object.entries(acc).map(([tipo, monto]) => ({ tipo, monto }));
}

export function retrabajosYDevoluciones() {
  return {
    noConformidadesAbiertas: mock.noConformidades.filter(n => n.estatus !== 'Cerrada').length,
    devolucionesConsignacion: mock.consignaciones.filter(c => c.estatus === 'Devuelto').length,
  };
}

// ── Ventas y clientes ──

export function ventasPorLinea() {
  const acc: Record<string, number> = {};
  mock.ventas.forEach(v => { acc[v.linea] = (acc[v.linea] ?? 0) + v.importe; });
  return Object.entries(acc).map(([linea, importe]) => ({ linea, importe }));
}

export function ventasPorCliente() {
  return mock.clientes.map(c => ({
    cliente: c.nombre,
    importe: mock.ventas.filter(v => v.clienteId === c.id).reduce((s, v) => s + v.importe, 0),
  })).filter(c => c.importe > 0);
}

export function clientesRecurrentesYFrecuencia() {
  return mock.clientes.map(c => {
    const ventasCliente = mock.ventas.filter(v => v.clienteId === c.id);
    return { cliente: c.nombre, compras: ventasCliente.length, recurrente: ventasCliente.length > 1 };
  });
}

export function solicitudesEspecialesUrgentes() {
  return mock.ventas.filter(v => v.linea === 'Fabricación especial').map(v => ({
    ...v,
    cliente: mock.clientes.find(c => c.id === v.clienteId)?.nombre ?? v.clienteId,
  }));
}

export function ventasComercioElectronico() {
  return mock.ventas.filter(v => v.canal === 'Comercio electrónico');
}

// ── Calidad y conocimiento técnico ──

export function documentosCalidadConSemaforo() {
  return mock.documentosCalidad.map(d => {
    const dias = diasEntre(d.fechaVigencia, HOY());
    return { ...d, diasVencido: dias, semaforo: d.vigente ? semaforoVencimiento(dias) : 'rojo' as const };
  });
}

export function noConformidadesConAntiguedad() {
  return mock.noConformidades.map(n => {
    const dias = diasEntre(n.fecha);
    return {
      ...n,
      diasAbierta: dias,
      semaforo: semaforoAntiguedad(dias),
      acciones: mock.accionesCorrectivas.filter(a => a.noConformidadId === n.id),
    };
  });
}

// ── Datos maestros ──

export function fuentesDatos() {
  return [
    { nombre: 'Microsoft 365', estado: 'Conectada' as const },
    { nombre: 'Facturación electrónica', estado: 'Conectada' as const },
    { nombre: 'Excel (seguimiento interno)', estado: 'Conciliando' as const },
  ];
}

export function clientesDuplicados() {
  const acc: Record<string, number> = {};
  mock.clientes.forEach(c => { const k = c.nombre.trim().toLowerCase(); acc[k] = (acc[k] ?? 0) + 1; });
  return Object.entries(acc).filter(([, n]) => n > 1).map(([nombre, veces]) => ({ nombre, veces }));
}
