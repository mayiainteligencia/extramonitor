// Agregaciones de solo lectura sobre el store: lo que las vistas pintan, calculado en un solo lugar.
import { diasEntre, semaforoDesviacion, semaforoInventario, semaforoOrden } from '../../domain/planeacion/metricas';
import type { TipoCanal } from '../../domain/planeacion/types';
import { getOrdenes, mock, type OverridesState } from '../../infrastructure/planeacion/store';

const HOY = () => new Date().toISOString().slice(0, 10);

// ── Comerciales ──

export function kpisComerciales() {
  const unidadesVendidas = mock.ventas.reduce((s, v) => s + v.unidades, 0);
  const ingresosNetos = mock.ventas.reduce((s, v) => s + v.ingresoNeto, 0);
  const pedidos = mock.pedidos.filter(p => p.estatus !== 'Cancelado');
  const pedidoPromedio = pedidos.length ? pedidos.reduce((s, p) => s + p.cantidad * p.precioUnitario, 0) / pedidos.length : 0;
  const clientesConMasDeUnPedido = mock.clientes.filter(c => mock.pedidos.filter(p => p.clienteId === c.id).length > 1).length;
  return { unidadesVendidas, ingresosNetos, pedidoPromedio, clientesRecurrentes: clientesConMasDeUnPedido, pedidosActivos: pedidos.length };
}

export function ventasPorModelo() {
  const acc: Record<string, { unidades: number; ingreso: number }> = {};
  mock.ventas.forEach(v => {
    const m = mock.modelos.find(x => x.id === v.modeloId);
    const nombre = m?.nombre ?? v.modeloId;
    acc[nombre] = { unidades: (acc[nombre]?.unidades ?? 0) + v.unidades, ingreso: (acc[nombre]?.ingreso ?? 0) + v.ingresoNeto };
  });
  return Object.entries(acc).map(([modelo, v]) => ({ modelo, ...v }));
}

export function ventasPorCanal() {
  const canales: TipoCanal[] = ['Consumidor final', 'Empresas', 'Distribuidores'];
  return canales.map(canal => {
    const vs = mock.ventas.filter(v => v.canal === canal);
    return { canal, unidades: vs.reduce((s, v) => s + v.unidades, 0), ingreso: vs.reduce((s, v) => s + v.ingresoNeto, 0) };
  });
}

export function clientesYDistribuidores() {
  return { clientes: mock.clientes, distribuidores: mock.distribuidores };
}

// ── Rentabilidad ──
// Margen de contribución = ventas netas − costos variables atribuibles.

export function kpisRentabilidad() {
  const ventasNetas = mock.ventas.reduce((s, v) => s + v.ingresoNeto, 0);
  const costosVariables = mock.ventas.reduce((s, v) => s + v.costoVariable, 0);
  const margenContribucion = ventasNetas - costosVariables;
  const margenPct = ventasNetas ? (margenContribucion / ventasNetas) * 100 : 0;
  return { ventasNetas, costosVariables, margenContribucion, margenPct };
}

export function costoPorModelo() {
  return mock.modelos.filter(m => m.precioVenta > 0).map(m => {
    const costoTotal = m.costoMaterial + m.costoManoObra + m.costoEmpaqueLogistica;
    const margen = m.precioVenta - costoTotal;
    const margenPct = m.precioVenta ? (margen / m.precioVenta) * 100 : 0;
    return { modelo: m.nombre, costoMaterial: m.costoMaterial, costoManoObra: m.costoManoObra, costoEmpaque: m.costoEmpaqueLogistica, precioVenta: m.precioVenta, margen, margenPct };
  });
}

export function desviacionesCosto() {
  // Comparación simple: margen real del modelo vs. el margen objetivo de referencia (35%).
  const OBJETIVO = 35;
  return costoPorModelo().map(c => ({ ...c, desviacionPct: c.margenPct - OBJETIVO, semaforo: semaforoDesviacion(c.margenPct - OBJETIVO) }));
}

// ── Inventario y caja ──

export function inventarioMateriaPrimaConSemaforo() {
  return mock.inventarioMateriaPrima.map(inv => {
    const mat = mock.materiales.find(m => m.id === inv.materialId);
    return { material: mat?.nombre ?? inv.materialId, ...inv, semaforo: semaforoInventario(inv.cantidadDisponible, inv.cantidadMinima) };
  });
}

export function inventarioProductoTerminadoConSemaforo() {
  return mock.inventarioProductoTerminado.map(inv => {
    const variante = mock.variantes.find(v => v.id === inv.varianteId);
    const modelo = variante ? mock.modelos.find(m => m.id === variante.modeloId) : undefined;
    return {
      sku: variante?.sku ?? inv.varianteId,
      modelo: modelo?.nombre ?? '—',
      talla: variante?.talla ?? '—',
      color: variante?.color ?? '—',
      ...inv,
      semaforo: semaforoInventario(inv.cantidadDisponible, inv.cantidadMinima),
    };
  });
}

export function alertasReposicion() {
  return [
    ...inventarioMateriaPrimaConSemaforo().filter(i => i.semaforo !== 'verde').map(i => ({ item: i.material, tipo: 'Materia prima', semaforo: i.semaforo })),
    ...inventarioProductoTerminadoConSemaforo().filter(i => i.semaforo !== 'verde').map(i => ({ item: `${i.modelo} ${i.talla}/${i.color}`, tipo: 'Producto terminado', semaforo: i.semaforo })),
  ];
}

export function productosBajaRotacion() {
  return inventarioProductoTerminadoConSemaforo().filter(i => i.cantidadDisponible > i.cantidadMinima * 2);
}

export function capitalComprometido() {
  const materiaPrima = mock.inventarioMateriaPrima.reduce((s, inv) => {
    const mat = mock.materiales.find(m => m.id === inv.materialId);
    return s + inv.cantidadDisponible * (mat?.costoUnitario ?? 0);
  }, 0);
  const productoTerminado = mock.inventarioProductoTerminado.reduce((s, inv) => {
    const variante = mock.variantes.find(v => v.id === inv.varianteId);
    const modelo = variante ? mock.modelos.find(m => m.id === variante.modeloId) : undefined;
    const costoUnitario = modelo ? modelo.costoMaterial + modelo.costoManoObra + modelo.costoEmpaqueLogistica : 0;
    return s + inv.cantidadDisponible * costoUnitario;
  }, 0);
  return { materiaPrima, productoTerminado, total: materiaPrima + productoTerminado };
}

// ── Producción ──

export function ordenesConSemaforo(o: OverridesState) {
  return getOrdenes(o).map(ord => {
    const diasRetraso = ord.estatus === 'Completada' ? 0 : Math.max(0, diasEntre(ord.fechaEstimada, HOY()));
    return { ...ord, diasRetraso, semaforo: semaforoOrden(diasRetraso) };
  });
}

export function cumplimientoOrdenes(o: OverridesState) {
  const ordenes = getOrdenes(o);
  const completadas = ordenes.filter(x => x.estatus === 'Completada');
  const aTiempo = completadas.filter(x => !x.fechaReal || x.fechaReal <= x.fechaEstimada);
  return { total: ordenes.length, completadas: completadas.length, aTiempo: aTiempo.length, cumplimientoPct: completadas.length ? (aTiempo.length / completadas.length) * 100 : 0 };
}

export function incidenciasPorTipo() {
  const acc: Record<string, { cantidad: number; costo: number }> = {};
  mock.incidenciasCalidad.forEach(i => { acc[i.tipo] = { cantidad: (acc[i.tipo]?.cantidad ?? 0) + 1, costo: (acc[i.tipo]?.costo ?? 0) + i.costoRetrabajo }; });
  return Object.entries(acc).map(([tipo, v]) => ({ tipo, ...v }));
}

export function costoRetrabajoTotal() {
  return mock.incidenciasCalidad.reduce((s, i) => s + i.costoRetrabajo, 0);
}
