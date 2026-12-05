// Agregaciones de solo lectura sobre el store: lo que las vistas pintan, calculado en un solo lugar.
import { diasEntre, semaforoAntiguedad, semaforoRenovacion, semaforoVencimiento } from '../../domain/planeacion/metricas';
import { getSiniestros, mock, type OverridesState } from '../../infrastructure/planeacion/store';

const HOY = () => new Date().toISOString().slice(0, 10);

const nombreCliente = (id: string) => mock.clientes.find(c => c.id === id)?.nombre ?? id;
const nombreAseguradora = (id: string) => mock.aseguradoras.find(a => a.id === id)?.nombre ?? id;

// ── Dashboard ejecutivo ──

export function indicadoresRectores() {
  const cerradas = mock.solicitudes.filter(s => s.estatus === 'Cerrada');
  const cotizacionesPorSolicitud = (id: string) => mock.cotizacionesAseguradora.filter(c => c.solicitudId === id);
  const tiempos = cerradas.map(s => {
    const cots = cotizacionesPorSolicitud(s.id);
    if (!cots.length) return null;
    return diasEntre(s.fecha, mock.comparativos.find(c => c.solicitudId === s.id)?.generadoEn ?? s.fecha);
  }).filter((d): d is number => d !== null);
  const promedioDias = tiempos.length ? tiempos.reduce((a, b) => a + b, 0) / tiempos.length : 0;
  const menos24h = tiempos.filter(d => d <= 1).length;
  const pctMenos24h = tiempos.length ? (menos24h / tiempos.length) * 100 : 0;
  const prospectosConvertidos = mock.prospectos.filter(p => p.estatus === 'Convertido').length;
  const tasaCierre = mock.prospectos.length ? (prospectosConvertidos / mock.prospectos.length) * 100 : 0;
  return { promedioDias, pctMenos24h, tasaCierre };
}

export function crecimientoComercialResumen() {
  const porEstatus: Record<string, number> = {};
  mock.solicitudes.forEach(s => { porEstatus[s.estatus] = (porEstatus[s.estatus] ?? 0) + 1; });
  return { prospectosRecibidos: mock.prospectos.length, solicitudesPorEstatus: porEstatus, polizasNuevas: mock.polizas.filter(p => p.estatus === 'Activa').length };
}

export function renovacionesConSemaforo() {
  const hoy = HOY();
  return mock.polizas.map(p => {
    const dias = diasEntre(hoy, p.vigenciaFin);
    const renovacion = mock.renovaciones.find(r => r.polizaId === p.id);
    return {
      ...p, cliente: nombreCliente(p.clienteId), aseguradora: nombreAseguradora(p.aseguradoraId),
      diasParaVencer: dias, semaforo: p.estatus === 'Vencida' || p.estatus === 'Cancelada' ? 'rojo' as const : semaforoRenovacion(dias),
      estadoRenovacion: renovacion?.estado ?? 'Pendiente', responsable: renovacion?.responsable ?? '—',
    };
  });
}

export function siniestrosConDetalle(o: OverridesState) {
  return getSiniestros(o).map(s => {
    const dias = diasEntre(s.fecha);
    return { ...s, cliente: nombreCliente(s.clienteId), diasAbierta: dias, semaforo: s.estado === 'Cerrado' || s.estado === 'Resuelto' ? 'verde' as const : semaforoAntiguedad(dias) };
  });
}

export function finanzasResumen() {
  const cobradas = mock.comisiones.filter(c => c.tipo === 'Cobrada').reduce((s, c) => s + c.monto, 0);
  const pendientes = mock.comisiones.filter(c => c.tipo === 'Pendiente').reduce((s, c) => s + c.monto, 0);
  const previstas = mock.comisiones.filter(c => c.tipo === 'Prevista').reduce((s, c) => s + c.monto, 0);
  return { cobradas, pendientes, previstas };
}

export function alertasEjecutivo(o: OverridesState) {
  const renovacionesRiesgo = renovacionesConSemaforo().filter(r => r.semaforo !== 'verde');
  const siniestrosAbiertos = siniestrosConDetalle(o).filter(s => s.semaforo !== 'verde');
  return { renovacionesRiesgo, siniestrosAbiertos };
}

// ── Multicotizador inteligente ──

export function solicitudesConDetalle() {
  return mock.solicitudes.map(s => ({ ...s, cliente: nombreCliente(s.clienteId) }));
}

export function documentosConDetalle() {
  return mock.documentos.map(d => ({
    ...d,
    solicitud: d.solicitudId,
    siniestro: d.siniestroId,
  }));
}

export function cotizacionesAseguradoraConDetalle() {
  return mock.cotizacionesAseguradora.map(c => ({
    ...c,
    aseguradora: nombreAseguradora(c.aseguradoraId),
    documento: mock.documentos.find(d => d.id === c.documentoId)?.nombre ?? c.documentoId,
  }));
}

export function comparadorPorSolicitud(solicitudId: string) {
  return cotizacionesAseguradoraConDetalle().filter(c => c.solicitudId === solicitudId);
}

export function diferenciasCoberturaYExclusiones() {
  return mock.coberturas.map(c => ({
    ...c,
    cotizacion: mock.cotizacionesAseguradora.find(x => x.id === c.cotizacionId),
  }));
}

export function comparativosConDetalle() {
  return mock.comparativos.map(c => {
    const sol = mock.solicitudes.find(s => s.id === c.solicitudId);
    return { ...c, cliente: sol ? nombreCliente(sol.clienteId) : '—' };
  });
}

export function documentosPendientesValidacion() {
  return documentosConDetalle().filter(d => d.estadoValidacion !== 'validado');
}

// ── Cartera y renovaciones ──

export function clientesConPolizas() {
  return mock.clientes.map(c => ({ ...c, polizas: mock.polizas.filter(p => p.clienteId === c.id).length }));
}

export function polizasConDetalle() {
  return renovacionesConSemaforo();
}

export function aseguradorasYRamos() {
  return mock.aseguradoras;
}

export function calendarioVencimientos() {
  return renovacionesConSemaforo().filter(p => p.estatus !== 'Cancelada').sort((a, b) => a.vigenciaFin.localeCompare(b.vigenciaFin));
}

export function historialContacto() {
  return mock.contactos.map(c => ({
    ...c,
    nombre: c.clienteId ? nombreCliente(c.clienteId) : (mock.prospectos.find(p => p.id === c.prospectoId)?.nombre ?? '—'),
  }));
}

export function oportunidadesVentaCruzada() {
  const ramosPorCliente: Record<string, Set<string>> = {};
  mock.polizas.forEach(p => {
    ramosPorCliente[p.clienteId] ??= new Set();
    ramosPorCliente[p.clienteId].add(p.ramo);
  });
  const todosLosRamos = ['Vida', 'Gastos médicos', 'Daños', 'Autos'];
  return mock.clientes.filter(c => c.estatus === 'Activo').map(c => {
    const ramosActuales = ramosPorCliente[c.id] ?? new Set();
    return { cliente: c.nombre, ramosActuales: Array.from(ramosActuales), ramosFaltantes: todosLosRamos.filter(r => !ramosActuales.has(r)) };
  }).filter(c => c.ramosActuales.length > 0 && c.ramosFaltantes.length > 0);
}

export function retencionCartera() {
  const renovadas = mock.renovaciones.filter(r => r.estado === 'Renovada').length;
  const total = mock.renovaciones.length;
  return total > 0 ? (renovadas / total) * 100 : 0;
}

// ── Siniestros y expedientes ──

export function requisitosPorSiniestro(siniestroId: string) {
  return mock.requisitos.filter(r => r.siniestroId === siniestroId);
}

export function documentosFaltantesPorSiniestro() {
  return mock.siniestros.map(s => ({
    siniestro: s.id,
    cliente: nombreCliente(s.clienteId),
    faltantes: mock.requisitos.filter(r => r.siniestroId === s.id && !r.entregado).length,
  })).filter(s => s.faltantes > 0);
}

export function condicionesContractualesPorSiniestro() {
  return mock.siniestros.map(s => {
    const poliza = mock.polizas.find(p => p.id === s.polizaId);
    const coberturas = poliza ? mock.coberturas.filter(c => mock.cotizacionesAseguradora.some(ca => ca.id === c.cotizacionId)) : [];
    return { siniestro: s.id, poliza: poliza?.numero ?? '—', ramo: poliza?.ramo ?? '—', coberturas };
  });
}

// ── Comercial y seguimiento ──

export function prospectosConDetalle() {
  return mock.prospectos;
}

export function cotizacionesSolicitadasEntregadas() {
  return solicitudesConDetalle();
}

export function oportunidadesComerciales() {
  return mock.prospectos.filter(p => p.estatus === 'En seguimiento' || p.estatus === 'Nuevo');
}

export function historialPorRamo() {
  const acc: Record<string, number> = {};
  mock.polizas.forEach(p => { acc[p.ramo] = (acc[p.ramo] ?? 0) + 1; });
  return Object.entries(acc).map(([ramo, cantidad]) => ({ ramo, cantidad }));
}

export function continuidadComercial() {
  return mock.clientes.map(c => ({ cliente: c.nombre, polizas: mock.polizas.filter(p => p.clienteId === c.id).length })).filter(c => c.polizas > 0);
}

export function indicadoresComerciales() {
  const { tasaCierre } = indicadoresRectores();
  return { tasaCierre, prospectosActivos: mock.prospectos.filter(p => p.estatus === 'Nuevo' || p.estatus === 'En seguimiento').length };
}

// ── Finanzas y comisiones ──

export function comisionesConDetalle() {
  return mock.comisiones.map(c => ({ ...c, poliza: mock.polizas.find(p => p.id === c.polizaId)?.numero ?? c.polizaId, cliente: nombreCliente(mock.polizas.find(p => p.id === c.polizaId)?.clienteId ?? '') }));
}

export function conciliacionPagos() {
  return mock.pagos.map(p => ({ ...p, comision: mock.comisiones.find(c => c.id === p.comisionId)?.polizaId ?? p.comisionId }));
}

export function vencimientosCobranza() {
  const hoy = HOY();
  return mock.comisiones.filter(c => c.tipo === 'Pendiente').map(c => {
    const poliza = mock.polizas.find(p => p.id === c.polizaId);
    const dias = diasEntre(c.fecha, hoy);
    return { ...c, aseguradora: poliza ? nombreAseguradora(poliza.aseguradoraId) : '—', ramo: poliza?.ramo ?? '—', diasVencido: dias, semaforo: semaforoVencimiento(dias) };
  });
}

export function ingresosPorRamo() {
  const acc: Record<string, number> = {};
  mock.polizas.forEach(p => { acc[p.ramo] = (acc[p.ramo] ?? 0) + p.prima * (p.comisionPct / 100); });
  return Object.entries(acc).map(([ramo, monto]) => ({ ramo, monto }));
}

// ── Base de clientes y conocimiento ──

export function catalogoClientesPolizas() {
  return clientesConPolizas();
}

export function documentosTodos() {
  return documentosConDetalle();
}

export function clientesDuplicados() {
  const acc: Record<string, number> = {};
  mock.clientes.forEach(c => { const k = c.nombre.trim().toLowerCase(); acc[k] = (acc[k] ?? 0) + 1; });
  return Object.entries(acc).filter(([, n]) => n > 1).map(([nombre, veces]) => ({ nombre, veces }));
}
