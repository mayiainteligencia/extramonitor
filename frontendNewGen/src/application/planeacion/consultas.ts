// Agregaciones de solo lectura sobre el store: lo que las vistas pintan, calculado en un solo lugar.
import { diasEntre, semaforoAntiguedad, semaforoDevolucion, semaforoFechaProgramada } from '../../domain/planeacion/metricas';
import { getActivos, getEventos, mock, type OverridesState } from '../../infrastructure/planeacion/store';

const HOY = () => new Date().toISOString().slice(0, 10);

const nombreCliente = (id: string) => mock.clientes.find(c => c.id === id)?.nombre ?? id;
const nombreActivo = (id: string | null) => (id ? mock.activos.find(a => a.id === id)?.nombre ?? id : '—');

const ESTADOS_COMPROMETIDOS = ['Reservado', 'En preparación', 'En tránsito', 'En evento', 'Pendiente de devolución'];

// ── Dashboard ejecutivo ──

export function indicadorPrincipal(o: OverridesState) {
  const activos = getActivos(o);
  const comprometidos = activos.filter(a => ESTADOS_COMPROMETIDOS.includes(a.estado));
  const conMovimientoAutorizado = comprometidos.filter(a => mock.movimientos.some(m => m.activoId === a.id && m.autorizado));
  const pct = comprometidos.length > 0 ? (conMovimientoAutorizado.length / comprometidos.length) * 100 : 100;
  return { pct, comprometidos: comprometidos.length, verificados: conMovimientoAutorizado.length };
}

export function disponibilidadResumen(o: OverridesState) {
  const activos = getActivos(o);
  return {
    disponibles: activos.filter(a => a.estado === 'Disponible').length,
    reservados: activos.filter(a => a.estado === 'Reservado').length,
    enEvento: activos.filter(a => a.estado === 'En evento').length,
  };
}

export function equiposReservadosYFueraDeAlmacen(o: OverridesState) {
  return getActivos(o).filter(a => ESTADOS_COMPROMETIDOS.includes(a.estado));
}

export function devolucionesResumen() {
  return {
    esperadas: mock.devoluciones.filter(d => d.estatus === 'Esperada').length,
    conDiferencia: mock.devoluciones.filter(d => d.estatus === 'Con diferencia').length,
    conciliadas: mock.devoluciones.filter(d => d.estatus === 'Conciliada').length,
  };
}

export function incidenciasConDetalle() {
  return mock.incidencias.map(i => {
    const dias = diasEntre(i.fecha);
    return { ...i, activo: nombreActivo(i.activoId), diasAbierta: dias, semaforo: i.estatus === 'Resuelta' ? 'verde' as const : semaforoAntiguedad(dias) };
  });
}

export function eventosConDetalle(o: OverridesState) {
  return getEventos(o).map(e => ({ ...e, cliente: nombreCliente(e.clienteId) }));
}

export function utilizacionResumen() {
  const rentables = mock.activos.filter(a => a.tipo === 'Activo rentable');
  const enUso = rentables.filter(a => ESTADOS_COMPROMETIDOS.includes(a.estado) || a.estado === 'En mantenimiento');
  return { total: rentables.length, enUso: enUso.length, pctUtilizacion: rentables.length > 0 ? (enUso.length / rentables.length) * 100 : 0 };
}

function costosDelEvento(eventoId: string): number {
  return mock.costosEvento.filter(c => c.eventoId === eventoId).reduce((s, c) => s + c.monto, 0);
}

function ingresoDelEvento(eventoId: string): number {
  return mock.ingresos.filter(i => i.eventoId === eventoId).reduce((s, i) => s + i.monto, 0);
}

export function margenPorEvento() {
  return mock.eventos.map(e => {
    const ingreso = ingresoDelEvento(e.id);
    const costos = costosDelEvento(e.id);
    return { eventoId: e.id, cliente: nombreCliente(e.clienteId), ingreso, costos, margen: ingreso - costos };
  }).filter(e => e.ingreso > 0);
}

export function rentabilidadResumenEjecutivo() {
  const margenes = margenPorEvento();
  return { margenTotal: margenes.reduce((s, m) => s + m.margen, 0), eventosConIngreso: margenes.length };
}

export function alertasEjecutivo(o: OverridesState) {
  const devolucionesRiesgo = devolucionesConSemaforo(o).filter(d => d.semaforo !== 'verde');
  const incidenciasAbiertas = incidenciasConDetalle().filter(i => i.estatus !== 'Resuelta');
  return { devolucionesRiesgo, incidenciasAbiertas };
}

// ── Inventarios inteligentes ──

export function catalogoActivos(o: OverridesState) {
  return getActivos(o);
}

export function ubicacionesResumen(o: OverridesState) {
  const acc: Record<string, number> = {};
  getActivos(o).forEach(a => { acc[a.ubicacion] = (acc[a.ubicacion] ?? 0) + 1; });
  return Object.entries(acc).map(([ubicacion, cantidad]) => ({ ubicacion, cantidad }));
}

export function movimientosConDetalle() {
  return mock.movimientos.map(m => ({ ...m, activo: nombreActivo(m.activoId) }));
}

export function estadosActivoResumen(o: OverridesState) {
  const acc: Record<string, number> = {};
  getActivos(o).forEach(a => { acc[a.estado] = (acc[a.estado] ?? 0) + 1; });
  return Object.entries(acc).map(([estado, cantidad]) => ({ estado, cantidad }));
}

export function conciliacionMovimientos() {
  return movimientosConDetalle().filter(m => m.estatus !== 'Completo');
}

export function alertasDeInconsistencias(o: OverridesState) {
  const activos = getActivos(o);
  const sinEvidencia = mock.movimientos.filter(m => !m.evidencia);
  const sinAutorizar = mock.movimientos.filter(m => !m.autorizado);
  return { activos, sinEvidencia, sinAutorizar };
}

// ── Gestión de eventos ──

export function reservasConDetalle(o: OverridesState) {
  return mock.reservas.map(r => {
    const evento = getEventos(o).find(e => e.id === r.eventoId);
    return { ...r, evento: evento?.id ?? r.eventoId, cliente: evento ? nombreCliente(evento.clienteId) : '—', activo: nombreActivo(r.activoId) };
  });
}

export function equiposAsignadosPorEvento(o: OverridesState) {
  return reservasConDetalle(o);
}

export function eventosEnEstatus(o: OverridesState, estatus: string) {
  return eventosConDetalle(o).filter(e => e.estatus === estatus);
}

export function transportePorEvento() {
  return mock.movimientos.filter(m => m.eventoId).map(m => ({ ...m, activo: nombreActivo(m.activoId) }));
}

// ── Control de devoluciones ──

export function devolucionesConSemaforo(o: OverridesState) {
  const hoy = HOY();
  const eventos = getEventos(o);
  return mock.devoluciones.map(d => {
    const dias = d.estatus === 'Esperada' ? diasEntre(d.fechaEsperada, hoy) : 0;
    const evento = eventos.find(e => e.id === d.eventoId);
    return { ...d, cliente: evento ? nombreCliente(evento.clienteId) : '—', activo: nombreActivo(d.activoId), diasVencido: dias, semaforo: d.estatus === 'Conciliada' || d.estatus === 'Recibida' ? 'verde' as const : semaforoDevolucion(dias) };
  });
}

export function diferenciasYFaltantes(o: OverridesState) {
  return devolucionesConSemaforo(o).filter(d => d.estatus === 'Con diferencia');
}

export function inspeccionesConDetalle() {
  return mock.inspecciones.map(i => ({ ...i, activo: nombreActivo(i.activoId) }));
}

// ── Mantenimiento ──

export function mantenimientosConDetalle() {
  return mock.mantenimientos.map(m => ({ ...m, activo: nombreActivo(m.activoId) }));
}

export function historialTecnicoPorActivo() {
  return mock.activos.map(a => ({
    activo: a.nombre,
    mantenimientos: mock.mantenimientos.filter(m => m.activoId === a.id).length,
    inspecciones: mock.inspecciones.filter(i => i.activoId === a.id).length,
  })).filter(h => h.mantenimientos > 0 || h.inspecciones > 0);
}

export function mantenimientoPreventivoProgramado() {
  const hoy = HOY();
  return mantenimientosConDetalle().filter(m => m.tipo === 'Preventivo' && m.estatus !== 'Realizado').map(m => {
    const dias = diasEntre(hoy, m.fechaProgramada);
    return { ...m, diasParaVencer: dias, semaforo: semaforoFechaProgramada(dias) };
  });
}

export function reporteDeFallas() {
  return incidenciasConDetalle().filter(i => i.tipo === 'Daño');
}

export function reparacionesEnProceso() {
  return mantenimientosConDetalle().filter(m => m.tipo === 'Correctivo');
}

export function periodosFueraDeServicio(o: OverridesState) {
  return getActivos(o).filter(a => a.estado === 'Fuera de servicio' || a.estado === 'En mantenimiento');
}

export function costosDeMantenimiento() {
  return mantenimientosConDetalle().filter(m => m.costo !== null);
}

// ── Comercial y cotizaciones ──

export function oportunidadesConDetalle() {
  return mock.oportunidades.map(o => ({ ...o, cliente: nombreCliente(o.clienteId) }));
}

export function paquetesConDetalle() {
  return mock.paquetes.map(p => ({ ...p, activos: p.activosIds.map(id => nombreActivo(id)) }));
}

export function propuestasConDetalle() {
  return mock.cotizaciones.map(c => ({ ...c, cliente: nombreCliente(c.clienteId) }));
}

export function seguimientoOportunidades() {
  const hoy = HOY();
  return oportunidadesConDetalle().filter(o => o.estatus !== 'Ganada' && o.estatus !== 'Perdida').map(o => {
    const dias = diasEntre(o.fecha, hoy);
    return { ...o, diasSinCierre: dias, semaforo: semaforoAntiguedad(dias) };
  });
}

export function clienteYTipoEvento() {
  const acc: Record<string, number> = {};
  mock.eventos.forEach(e => { acc[nombreCliente(e.clienteId)] = (acc[nombreCliente(e.clienteId)] ?? 0) + 1; });
  return Object.entries(acc).map(([cliente, eventos]) => ({ cliente, eventos, recurrente: eventos > 1 }));
}

// ── Rentabilidad y finanzas ──

export function ingresosPorTipo() {
  const acc: Record<string, number> = {};
  mock.ingresos.forEach(i => { acc[i.tipo] = (acc[i.tipo] ?? 0) + i.monto; });
  return Object.entries(acc).map(([tipo, monto]) => ({ tipo, monto }));
}

export function costosPorEventoConDetalle() {
  return mock.eventos.map(e => ({ eventoId: e.id, cliente: nombreCliente(e.clienteId), costos: costosDelEvento(e.id) })).filter(e => e.costos > 0);
}

export function utilizacionDeActivos() {
  return mock.activos.filter(a => a.tipo === 'Activo rentable').map(a => ({
    activo: a.nombre,
    movimientos: mock.movimientos.filter(m => m.activoId === a.id).length,
  }));
}

// ── Datos e integración ──

export function fuentesDatos() {
  return [
    { nombre: 'Odoo (CRM e inventarios)', estado: 'Conectada (adaptador genérico)' as const },
    { nombre: 'Excel de contabilidad', estado: 'Conciliando' as const },
    { nombre: 'Documentos de eventos', estado: 'Conciliando' as const },
    { nombre: 'Correo y WhatsApp autorizados', estado: 'Conciliando' as const },
  ];
}

export function datosMaestrosResumen() {
  return [
    { nombre: 'Clientes', registros: mock.clientes.length },
    { nombre: 'Activos', registros: mock.activos.length },
    { nombre: 'Paquetes comerciales', registros: mock.paquetes.length },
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
    movimientosSinEvidencia: mock.movimientos.filter(m => !m.evidencia).length,
    devolucionesConDiferencia: mock.devoluciones.filter(d => d.estatus === 'Con diferencia').length,
  };
}
