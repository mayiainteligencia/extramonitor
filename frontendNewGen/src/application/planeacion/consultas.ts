// Agregaciones de solo lectura sobre el store: lo que las vistas pintan, calculado en un solo lugar.
import { diasEntre, semaforoEntregable, semaforoSeguimiento, semaforoVencimiento } from '../../domain/planeacion/metricas';
import { getFichas, getServicios, mock, type OverridesState } from '../../infrastructure/planeacion/store';

const HOY = () => new Date().toISOString().slice(0, 10);

const nombreCliente = (id: string) => mock.clientes.find(c => c.id === id)?.nombre ?? id;

// ── Dashboard ejecutivo ──

export function indicadoresRectores(o: OverridesState) {
  const fichas = getFichas(o);
  const registradas = fichas.length; // toda oportunidad en esta demo está registrada en el flujo estructurado
  const seguimientosCumplidos = mock.seguimientos.filter(s => s.estatus === 'Realizado').length;
  const pctSeguimientosCumplidos = mock.seguimientos.length ? (seguimientosCumplidos / mock.seguimientos.length) * 100 : 0;
  const entregablesOportunos = mock.entregables.filter(e => e.estatus === 'Entregado' && e.fechaEntrega && e.fechaEntrega <= e.fechaCompromiso).length;
  const totalEntregados = mock.entregables.filter(e => e.estatus === 'Entregado').length;
  const pctEntregablesOportunos = totalEntregados ? (entregablesOportunos / totalEntregados) * 100 : 0;
  return { pctOportunidadesRegistradas: registradas > 0 ? 100 : 0, pctSeguimientosCumplidos, pctEntregablesOportunos };
}

export function prospectosYPropuestasResumen(o: OverridesState) {
  const fichas = getFichas(o);
  return {
    nuevas: fichas.filter(f => f.estado === 'Nueva').length,
    enNegociacion: fichas.filter(f => f.estado === 'Negociación' || f.estado === 'Propuesta enviada').length,
    propuestasEmitidas: mock.propuestas.filter(p => p.estatus !== 'Borrador').length,
    propuestasAceptadas: mock.propuestas.filter(p => p.estatus === 'Aceptada').length,
  };
}

export function seguimientosConSemaforo() {
  const hoy = HOY();
  return mock.seguimientos.map(s => {
    const dias = diasEntre(s.fecha, hoy);
    return { ...s, cliente: nombreCliente(mock.fichas.find(f => f.id === s.fichaId)?.clienteId ?? ''), diasVencido: dias, semaforo: s.estatus === 'Realizado' ? 'verde' as const : semaforoSeguimiento(dias) };
  });
}

export function proyectosEntregablesResumen(o: OverridesState) {
  const servicios = getServicios(o);
  return {
    activos: servicios.filter(s => s.estado !== 'Cerrado').length,
    entregablesComprometidos: mock.entregables.length,
    entregablesCompletados: mock.entregables.filter(e => e.estatus === 'Entregado').length,
  };
}

export function ventasResumen() {
  const aceptadas = mock.propuestas.filter(p => p.estatus === 'Aceptada');
  return { ventas: aceptadas.reduce((s, p) => s + p.honorarios, 0), propuestasAceptadas: aceptadas.length };
}

export function alertasEjecutivo(o: OverridesState) {
  const seguimientosRiesgo = seguimientosConSemaforo().filter(s => s.semaforo !== 'verde');
  const entregablesRiesgo = entregablesConSemaforo().filter(e => e.semaforo !== 'verde');
  return { seguimientosRiesgo, entregablesRiesgo };
}

/** Tarjeta "Piloto": capacidades mínimas del piloto de 30 días, sin CRM ni ERP — todas "simulado". */
export function pilotoResumen() {
  return {
    registroSolicitudes: mock.solicitudes.length,
    fichas: mock.fichas.length,
    propuestas: mock.propuestas.length,
    seguimientos: mock.seguimientos.length,
    entregables: mock.entregables.length,
  };
}

// ── Gestión comercial ──

export function solicitudesConDetalle() {
  return mock.solicitudes.map(s => ({ ...s, cliente: nombreCliente(s.clienteId) }));
}

export function fichasConDetalle(o: OverridesState) {
  return getFichas(o).map(f => ({ ...f, cliente: nombreCliente(f.clienteId) }));
}

export function necesidadesPorFicha() {
  return mock.necesidades.map(n => {
    const ficha = mock.fichas.find(f => f.id === n.fichaId);
    return { ...n, cliente: ficha ? nombreCliente(ficha.clienteId) : '—' };
  });
}

export function oportunidadesPorEstado(o: OverridesState) {
  const acc: Record<string, number> = {};
  getFichas(o).forEach(f => { acc[f.estado] = (acc[f.estado] ?? 0) + 1; });
  return Object.entries(acc).map(([estado, cantidad]) => ({ estado, cantidad }));
}

export function responsablesYProximasAcciones(o: OverridesState) {
  return fichasConDetalle(o).filter(f => f.proximaAccion);
}

export function seguimientosRealizadosYVencidos() {
  return seguimientosConSemaforo();
}

export function historialComercial(o: OverridesState) {
  return fichasConDetalle(o).sort((a, b) => b.fecha.localeCompare(a.fecha));
}

// ── Propuestas inteligentes ──

export function propuestasConDetalle() {
  return mock.propuestas.map(p => ({ ...p, cliente: nombreCliente(p.clienteId) }));
}

export function plantillasDocumentales() {
  return mock.documentos.filter(d => d.categoria === 'Plantilla');
}

export function antecedentesPropuestas() {
  return propuestasConDetalle().filter(p => p.estatus === 'Aceptada' || p.estatus === 'Rechazada');
}

export function borradoresPropuestas() {
  return propuestasConDetalle().filter(p => p.estatus === 'Borrador' || p.estatus === 'En revisión');
}

// ── Proyectos y entregables ──

export function serviciosConDetalle(o: OverridesState) {
  return getServicios(o).map(s => ({ ...s, cliente: nombreCliente(s.clienteId) }));
}

export function actividadesConDetalle() {
  return mock.actividades.map(a => {
    const servicio = mock.servicios.find(s => s.id === a.servicioId);
    return { ...a, cliente: servicio ? nombreCliente(servicio.clienteId) : '—' };
  });
}

export function entregablesConSemaforo() {
  const hoy = HOY();
  return mock.entregables.map(e => {
    const dias = diasEntre(hoy, e.fechaCompromiso);
    const servicio = mock.servicios.find(s => s.id === e.servicioId);
    return { ...e, cliente: servicio ? nombreCliente(servicio.clienteId) : '—', diasParaVencer: dias, semaforo: e.estatus === 'Entregado' ? 'verde' as const : semaforoEntregable(dias) };
  });
}

export function evidenciasPorEntregable() {
  return mock.evidencias.map(ev => ({ ...ev, entregable: mock.entregables.find(e => e.id === ev.entregableId)?.nombre ?? ev.entregableId }));
}

export function documentosPorServicio() {
  return mock.documentos.filter(d => d.servicioId).map(d => {
    const servicio = mock.servicios.find(s => s.id === d.servicioId);
    return { ...d, cliente: servicio ? nombreCliente(servicio.clienteId) : '—' };
  });
}

export function cierreYResultados(o: OverridesState) {
  return serviciosConDetalle(o).filter(s => s.estado === 'En revisión' || s.estado === 'Cerrado');
}

// ── Biblioteca de conocimiento ──

export function documentosPorCategoria(categoria: string) {
  return mock.documentos.filter(d => d.categoria === categoria);
}

// ── Finanzas por servicio ──

function costosServicio(servicioId: string): number {
  return mock.gastos.filter(g => g.servicioId === servicioId).reduce((s, g) => s + g.monto, 0);
}

export function honorariosConDetalle() {
  return mock.honorarios.map(h => ({ ...h, cliente: nombreCliente(h.clienteId) }));
}

export function cobrosConSemaforo() {
  const hoy = HOY();
  return mock.cobros.map(c => {
    const honorario = mock.honorarios.find(h => h.id === c.honorarioId);
    const dias = diasEntre(c.fecha, hoy);
    return { ...c, cliente: honorario ? nombreCliente(honorario.clienteId) : '—', diasVencido: dias, semaforo: c.estatus === 'Pagado' ? 'verde' as const : semaforoVencimiento(dias) };
  });
}

export function gastosPorProyecto() {
  return mock.servicios.map(s => ({ servicio: s.id, cliente: nombreCliente(s.clienteId), costos: costosServicio(s.id) }));
}

export function margenPorServicio() {
  return mock.servicios.map(s => {
    const ingreso = mock.honorarios.filter(h => h.servicioId === s.id).reduce((acc, h) => acc + h.monto, 0);
    const costos = costosServicio(s.id);
    return { servicio: s.id, cliente: nombreCliente(s.clienteId), area: s.area, ingreso, costos, margen: ingreso - costos };
  });
}

export function fechasPagoYSaldos() {
  return cobrosConSemaforo();
}

export function proyectosPendientesFacturacion(o: OverridesState) {
  return serviciosConDetalle(o).filter(s => (s.estado === 'En revisión' || s.estado === 'Cerrado') && !mock.cobros.some(c => mock.honorarios.find(h => h.id === c.honorarioId)?.servicioId === s.id && c.estatus === 'Pagado'));
}

// ── Datos y gobierno ──

export function fuentesDatos() {
  return [
    { nombre: 'Google Drive', estado: 'Conectada (adaptador Drive)' as const },
    { nombre: 'Correo autorizado', estado: 'Conciliando' as const },
    { nombre: 'WhatsApp autorizado', estado: 'Conciliando' as const },
  ];
}

export function gobiernoDocumental() {
  return mock.documentos;
}

export function clientesConCamposFaltantes() {
  return mock.clientes.filter(c => !c.ciudad || !c.nombre);
}

export function calidadDatos() {
  return {
    seguimientosVencidos: seguimientosConSemaforo().filter(s => s.semaforo === 'rojo').length,
    documentosSinClasificar: mock.documentos.filter(d => d.estado === 'Borrador' || !d.autorizacionUso).length,
    camposFaltantes: clientesConCamposFaltantes().length,
  };
}
