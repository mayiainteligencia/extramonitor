// Agregaciones de solo lectura sobre el store: lo que las vistas pintan, calculado en un solo lugar.
import { diasEntre, semaforoAntiguedad, semaforoFechaComprometida, semaforoMargen, semaforoMaterial, semaforoVencimiento } from '../../domain/planeacion/metricas';
import { getCotizaciones, getProyectos, mock, type OverridesState } from '../../infrastructure/planeacion/store';

const HOY = () => new Date().toISOString().slice(0, 10);

const nombreCliente = (id: string) => mock.clientes.find(c => c.id === id)?.nombre ?? id;
const nombreProveedor = (id: string) => mock.proveedores.find(p => p.id === id)?.nombre ?? id;

function costosProyecto(proyectoId: string): number {
  return mock.costosReales.filter(c => c.proyectoId === proyectoId).reduce((s, c) => s + c.monto, 0);
}

function ingresoProyecto(proyectoId: string): number {
  const proyecto = mock.proyectos.find(p => p.id === proyectoId);
  const cot = proyecto ? mock.cotizaciones.find(c => c.id === proyecto.cotizacionId) : undefined;
  return cot?.precio ?? 0;
}

// ── Dashboard ejecutivo ──

export function indicadorRector() {
  const cerradas = mock.oportunidades.filter(o => o.estado === 'Ganada');
  const tiempos = cerradas.map(o => {
    const sol = mock.solicitudes.find(s => s.id === o.solicitudId);
    const cot = mock.cotizaciones.find(c => c.oportunidadId === o.id);
    return sol && cot ? diasEntre(sol.fecha, cot.fecha) : null;
  }).filter((d): d is number => d !== null);
  const tiempoPromedio = tiempos.length ? tiempos.reduce((a, b) => a + b, 0) / tiempos.length : 0;
  const emitidas = mock.oportunidades.filter(o => o.estado !== 'Nueva').length;
  const tasaConversion = emitidas > 0 ? (cerradas.length / emitidas) * 100 : 0;
  const margenes = margenCotizadoVsReal();
  const margenPromedioGanados = margenes.length ? margenes.reduce((s, m) => s + m.margenRealPct, 0) / margenes.length : 0;
  return { tiempoPromedio, tasaConversion, margenPromedioGanados };
}

export function oportunidadesCotizacionesResumen(o: OverridesState) {
  const cotizaciones = getCotizaciones(o);
  return {
    oportunidadesActivas: mock.oportunidades.filter(op => op.estado !== 'Ganada' && op.estado !== 'Perdida').length,
    cotizacionesEnProceso: cotizaciones.filter(c => c.estatus === 'Borrador' || c.estatus === 'En revisión').length,
    cotizacionesAceptadas: cotizaciones.filter(c => c.estatus === 'Aceptada').length,
  };
}

export function proyectosEnCursoResumen(o: OverridesState) {
  return getProyectos(o).filter(p => p.estado !== 'Cerrado').map(p => ({ ...p, cliente: nombreCliente(p.clienteId) }));
}

export function margenCotizadoVsReal() {
  return mock.proyectos.map(p => {
    const cot = mock.cotizaciones.find(c => c.id === p.cotizacionId);
    const ingreso = ingresoProyecto(p.id);
    const costos = costosProyecto(p.id);
    const margenRealPct = ingreso > 0 ? ((ingreso - costos) / ingreso) * 100 : 0;
    const margenPrevistoPct = cot?.margenPrevistoPct ?? 0;
    return {
      proyectoId: p.id, cliente: nombreCliente(p.clienteId), lineaNegocio: p.lineaNegocio,
      margenPrevistoPct, margenRealPct, semaforo: semaforoMargen(margenRealPct, margenPrevistoPct),
    };
  });
}

export function comprasResumenEjecutivo() {
  const criticosRiesgo = materialesCriticosEnRiesgo();
  return { materialesCriticos: criticosRiesgo.length, pagosVencidos: mock.pagosProgramados.filter(p => p.estatus === 'Vencido').length };
}

export function liquidezResumenEjecutivo() {
  const cxc = cuentasPorCobrarConSemaforo();
  return { cxcVencidas: cxc.filter(c => c.semaforo === 'rojo').length, totalPorCobrar: cxc.filter(c => c.estatus !== 'Pagada').reduce((s, c) => s + c.monto, 0) };
}

export function alertasEjecutivo(o: OverridesState) {
  const proyectosRiesgo = fechasComprometidasConSemaforo(o).filter(p => p.semaforo !== 'verde');
  const margenRiesgo = margenCotizadoVsReal().filter(m => m.semaforo !== 'verde');
  return { proyectosRiesgo, margenRiesgo };
}

// ── Inteligencia comercial ──

export function captacionPorCanal() {
  const acc: Record<string, number> = {};
  mock.solicitudes.forEach(s => { acc[s.canal] = (acc[s.canal] ?? 0) + 1; });
  return Object.entries(acc).map(([canal, cantidad]) => ({ canal, cantidad }));
}

export function oportunidadesConDetalle() {
  return mock.oportunidades.map(o => ({ ...o, cliente: nombreCliente(o.clienteId) }));
}

export function seguimientoYAlertasComerciales() {
  const hoy = HOY();
  return oportunidadesConDetalle().filter(o => o.estado !== 'Ganada' && o.estado !== 'Perdida').map(o => {
    const dias = diasEntre(o.fecha, hoy);
    return { ...o, diasSinCierre: dias, semaforo: semaforoAntiguedad(dias) };
  });
}

export function gestionCotizaciones(o: OverridesState) {
  return getCotizaciones(o).map(c => ({ ...c, cliente: nombreCliente(c.clienteId) }));
}

export function historialComunicaciones() {
  return oportunidadesConDetalle().sort((a, b) => b.fecha.localeCompare(a.fecha));
}

export function tasaConversionComercial() {
  const cerradas = mock.oportunidades.filter(o => o.estado === 'Ganada' || o.estado === 'Perdida');
  const ganadas = mock.oportunidades.filter(o => o.estado === 'Ganada');
  return cerradas.length > 0 ? (ganadas.length / cerradas.length) * 100 : 0;
}

export function causasDePerdida() {
  const acc: Record<string, number> = {};
  mock.oportunidades.filter(o => o.causaPerdida).forEach(o => { acc[o.causaPerdida!] = (acc[o.causaPerdida!] ?? 0) + 1; });
  return Object.entries(acc).map(([causa, cantidad]) => ({ causa, cantidad }));
}

// ── Cotización técnico-comercial ──

export function solicitudesConDetalle() {
  return mock.solicitudes.map(s => ({ ...s, cliente: nombreCliente(s.clienteId) }));
}

export function especificacionesConDetalle() {
  return mock.especificaciones.map(e => {
    const op = mock.oportunidades.find(o => o.id === e.oportunidadId);
    return { ...e, cliente: op ? nombreCliente(op.clienteId) : '—' };
  });
}

export function clasificacionPorLinea() {
  const acc: Record<string, number> = {};
  mock.oportunidades.forEach(o => { acc[o.lineaNegocio] = (acc[o.lineaNegocio] ?? 0) + 1; });
  return Object.entries(acc).map(([lineaNegocio, cantidad]) => ({ lineaNegocio, cantidad }));
}

export function antecedentesYListasMateriales() {
  return mock.listasMateriales.map(lm => ({ ...lm, material: mock.materiales.find(m => m.id === lm.materialId)?.nombre ?? lm.materialId }));
}

export function borradoresTecnicos(o: OverridesState) {
  return gestionCotizaciones(o).filter(c => c.estatus === 'Borrador' || c.estatus === 'En revisión');
}

export function estimacionCostosPorCotizacion() {
  return mock.cotizaciones.map(c => {
    const materiales = mock.listasMateriales.filter(lm => lm.cotizacionId === c.id);
    const costoMateriales = materiales.reduce((s, lm) => s + lm.cantidad * (mock.materiales.find(m => m.id === lm.materialId)?.costoVigente ?? 0), 0);
    return { ...c, cliente: nombreCliente(c.clienteId), costoMateriales };
  });
}

export function propuestaComercial(o: OverridesState) {
  return gestionCotizaciones(o).filter(c => c.estatus === 'Enviada' || c.estatus === 'Aceptada');
}

// ── Costos y márgenes ──

export function catalogoMaterialesConSemaforo() {
  const hoy = HOY();
  return mock.materiales.map(m => {
    const dias = diasEntre(hoy, m.fechaVigencia);
    return { ...m, diasParaVencerVigencia: dias, semaforo: semaforoMaterial(dias, m.critico) };
  });
}

export function reglasDeMerma() {
  return mock.mermas.map(me => ({ ...me, material: mock.materiales.find(m => m.id === me.materialId)?.nombre ?? me.materialId }));
}

export function presupuestadoVsReal() {
  return mock.proyectos.map(p => {
    const estimacion = estimacionCostosPorCotizacion().find(c => c.id === p.cotizacionId);
    return { proyectoId: p.id, cliente: nombreCliente(p.clienteId), presupuestado: estimacion?.costoMateriales ?? 0, real: costosProyecto(p.id) };
  });
}

export function costosOperativosIndirectos() {
  return mock.costosReales.filter(c => c.tipo === 'Costos indirectos asignables' || c.tipo === 'Costos variables de producción');
}

export function alertasDeMargen() {
  return margenCotizadoVsReal().filter(m => m.semaforo !== 'verde');
}

export function analisisPorTipoProyecto() {
  const acc: Record<string, { ingreso: number; costos: number }> = {};
  mock.proyectos.forEach(p => {
    acc[p.tipoBascula] ??= { ingreso: 0, costos: 0 };
    acc[p.tipoBascula].ingreso += ingresoProyecto(p.id);
    acc[p.tipoBascula].costos += costosProyecto(p.id);
  });
  return Object.entries(acc).map(([tipoBascula, v]) => ({ tipoBascula, margen: v.ingreso - v.costos }));
}

export function materialesCriticosEnRiesgo() {
  return catalogoMaterialesConSemaforo().filter(m => m.critico && m.semaforo !== 'verde');
}

// ── Proyectos y producción ──

export function proyectosConDetalle(o: OverridesState) {
  return getProyectos(o).map(p => ({ ...p, cliente: nombreCliente(p.clienteId) }));
}

export function fechasComprometidasConSemaforo(o: OverridesState) {
  const hoy = HOY();
  return proyectosConDetalle(o).map(p => {
    const dias = diasEntre(hoy, p.fechaComprometida);
    return { ...p, diasParaVencer: dias, semaforo: p.estado === 'Cerrado' ? 'verde' as const : semaforoFechaComprometida(dias) };
  });
}

export function etapasYResponsables(o: OverridesState) {
  return proyectosConDetalle(o);
}

export function incidenciasConDetalle() {
  return mock.incidencias.map(i => {
    const p = mock.proyectos.find(x => x.id === i.proyectoId);
    const dias = diasEntre(i.fecha);
    return { ...i, cliente: p ? nombreCliente(p.clienteId) : '—', diasAbierta: dias, semaforo: i.estatus === 'Resuelta' ? 'verde' as const : semaforoAntiguedad(dias) };
  });
}

export function documentosTecnicosPorProyecto() {
  return mock.especificaciones.map(e => {
    const op = mock.oportunidades.find(o => o.id === e.oportunidadId);
    const proyecto = op ? mock.proyectos.find(p => p.cotizacionId && mock.cotizaciones.find(c => c.id === p.cotizacionId)?.oportunidadId === op.id) : undefined;
    return { id: e.id, proyecto: proyecto?.id ?? '—', documento: `Especificación — ${e.tipoBascula}`, completa: e.completa };
  });
}

// ── Calidad, calibración y entrega ──

export function evidenciasDeCalidad() {
  return mock.controlesCalidad.filter(c => c.tipo === 'Evidencia de calidad');
}

export function calibracionYControles() {
  return mock.controlesCalidad.filter(c => c.tipo === 'Calibración');
}

export function entregaEInstalacionConDetalle() {
  return mock.entregas.map(e => {
    const p = mock.proyectos.find(x => x.id === e.proyectoId);
    return { ...e, cliente: p ? nombreCliente(p.clienteId) : '—' };
  });
}

export function servicioYMantenimientoConDetalle() {
  return mock.servicios.map(s => ({ ...s, cliente: nombreCliente(s.clienteId) }));
}

// ── Compras y proveedores ──

export function historialProveedores() {
  return mock.proveedores;
}

export function comparacionPreciosCondiciones() {
  return mock.materiales.map(m => ({
    material: m.nombre,
    costoVigente: m.costoVigente,
    proveedor: mock.proveedores.find(p => p.materiales.includes(m.id))?.nombre ?? '—',
  }));
}

export function alertasDeRetraso() {
  return mock.proveedores.filter(p => p.cumplimientoPct < 90);
}

export function disponibilidadMaterialesCriticos() {
  return catalogoMaterialesConSemaforo().filter(m => m.critico);
}

export function cambiosRelevantesDeCostos() {
  return catalogoMaterialesConSemaforo().filter(m => m.semaforo !== 'verde');
}

// ── Finanzas y flujo ──

export function cuentasPorCobrarConSemaforo() {
  const hoy = HOY();
  return mock.cuentasPorCobrar.map(c => {
    const dias = diasEntre(c.fechaVencimiento, hoy);
    return { ...c, cliente: nombreCliente(c.clienteId), diasVencido: dias, semaforo: c.estatus === 'Pagada' ? 'verde' as const : semaforoVencimiento(dias) };
  });
}

export function vencimientosPorPlazo() {
  const acc: Record<number, number> = {};
  mock.cuentasPorCobrar.forEach(c => { acc[c.plazoDias] = (acc[c.plazoDias] ?? 0) + 1; });
  return Object.entries(acc).map(([plazoDias, cantidad]) => ({ plazoDias: Number(plazoDias), cantidad }));
}

export function programacionPagos() {
  const hoy = HOY();
  return mock.pagosProgramados.map(p => {
    const dias = diasEntre(p.fechaCompromiso, hoy);
    return { ...p, proveedor: nombreProveedor(p.proveedorId), diasVencido: dias, semaforo: p.estatus === 'Pagado' ? 'verde' as const : semaforoVencimiento(dias) };
  });
}

export function recursosComprometidosEnProyectos(o: OverridesState) {
  return proyectosConDetalle(o).filter(p => p.estado !== 'Cerrado').map(p => ({ proyecto: p.id, cliente: p.cliente, costosComprometidos: costosProyecto(p.id) }));
}

// ── Datos e integración ──

export function fuentesDatos() {
  return [
    { nombre: 'Microsip', estado: 'Conectada (adaptador, intercambio controlado)' as const },
    { nombre: 'Sistema de manufactura', estado: 'Conectada (adaptador, intercambio controlado)' as const },
    { nombre: 'Wintook', estado: 'Conciliando' as const },
    { nombre: 'CAD', estado: 'Conciliando' as const },
    { nombre: 'Word / Excel', estado: 'Conciliando' as const },
    { nombre: 'NAS', estado: 'Conciliando' as const },
  ];
}

export function catalogosResumen() {
  return [
    { nombre: 'Clientes', registros: mock.clientes.length },
    { nombre: 'Materiales', registros: mock.materiales.length },
    { nombre: 'Proveedores', registros: mock.proveedores.length },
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
    especificacionesIncompletas: mock.especificaciones.filter(e => !e.completa).length,
    materialesDesactualizados: catalogoMaterialesConSemaforo().filter(m => m.semaforo !== 'verde').length,
  };
}
