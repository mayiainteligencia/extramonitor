// Agregaciones de solo lectura sobre el store: lo que las vistas pintan, calculado en un solo lugar.
import { diasEntre, semaforoDesviacion, semaforoFechaComprometida, semaforoSeguimiento } from '../../domain/planeacion/metricas';
import { getCotizaciones, getOportunidades, getProyectos, mock, type OverridesState } from '../../infrastructure/planeacion/store';

const HOY = () => new Date().toISOString().slice(0, 10);

const nombreCliente = (id: string) => mock.clientes.find(c => c.id === id)?.nombre ?? id;

// ── Dashboard ejecutivo ──

export function indicadorRector(o: OverridesState) {
  const oportunidades = getOportunidades(o).filter(op => op.etapa !== 'Ganada' && op.etapa !== 'Perdida');
  const alDia = oportunidades.filter(op => op.siguienteActividad !== null);
  const pctAlDia = oportunidades.length > 0 ? (alDia.length / oportunidades.length) * 100 : 0;
  const totalCerradas = mock.oportunidades.filter(op => op.etapa === 'Ganada' || op.etapa === 'Perdida').length;
  const ganadas = mock.oportunidades.filter(op => op.etapa === 'Ganada').length;
  const conversion = totalCerradas > 0 ? (ganadas / totalCerradas) * 100 : 0;
  const margenes = margenPorLineaNegocio();
  const margenPromedio = margenes.length ? margenes.reduce((s, m) => s + m.margenPct, 0) / margenes.length : 0;
  return { pctAlDia, conversion, margenPromedio };
}

export function pipelineResumen() {
  return mock.serieMensual;
}

export function cotizacionesResumenEjecutivo(o: OverridesState) {
  const cotizaciones = getCotizaciones(o);
  return {
    enProceso: cotizaciones.filter(c => c.estado === 'Borrador' || c.estado === 'En revisión').length,
    autorizadas: cotizaciones.filter(c => c.estado === 'Autorizada' || c.estado === 'Enviada').length,
    ganadas: cotizaciones.filter(c => c.estado === 'Ganada').length,
  };
}

export function proyectosActivosResumen(o: OverridesState) {
  return getProyectos(o).filter(p => p.estado !== 'En servicio posterior').map(p => ({ ...p, cliente: nombreCliente(p.clienteId) }));
}

export function rentabilidadResumenEjecutivo() {
  const margenes = margenPorLineaNegocio();
  return { margenPromedio: margenes.length ? margenes.reduce((s, m) => s + m.margenPct, 0) / margenes.length : 0 };
}

export function serviciosPosterioresResumen() {
  return {
    programados: mock.serviciosPosteriores.filter(s => s.estatus === 'Programado').length,
    enProceso: mock.serviciosPosteriores.filter(s => s.estatus === 'En proceso').length,
    realizados: mock.serviciosPosteriores.filter(s => s.estatus === 'Realizado').length,
  };
}

export function mercadoMxUsResumen(o: OverridesState) {
  const oportunidades = getOportunidades(o);
  const mx = oportunidades.filter(op => op.mercado === 'México').length;
  const us = oportunidades.filter(op => op.mercado === 'Estados Unidos').length;
  return { mx, us };
}

export function alertasEjecutivo(o: OverridesState) {
  const seguimientoRiesgo = seguimientoOportunidades(o).filter(s => s.semaforo !== 'verde');
  const proyectosRiesgo = programacionProyectos(o).filter(p => p.semaforo !== 'verde');
  return { seguimientoRiesgo, proyectosRiesgo };
}

// ── CRM inteligente B2B ──

export function prospectosConDetalle() {
  return mock.prospectos;
}

export function oportunidadesConDetalle(o: OverridesState) {
  return getOportunidades(o).map(op => ({ ...op, cliente: nombreCliente(op.clienteId) }));
}

export function pipelinePorEtapa(o: OverridesState) {
  const acc: Record<string, number> = {};
  getOportunidades(o).forEach(op => { acc[op.etapa] = (acc[op.etapa] ?? 0) + 1; });
  return Object.entries(acc).map(([etapa, cantidad]) => ({ etapa, cantidad }));
}

export function historialInteracciones() {
  return mock.interacciones.map(i => {
    const op = mock.oportunidades.find(o => o.id === i.oportunidadId);
    return { ...i, cliente: op ? nombreCliente(op.clienteId) : '—' };
  }).sort((a, b) => b.fecha.localeCompare(a.fecha));
}

export function clasificacionSolicitudes() {
  const acc: Record<string, number> = {};
  mock.oportunidades.forEach(op => { acc[op.segmento] = (acc[op.segmento] ?? 0) + 1; });
  return Object.entries(acc).map(([segmento, cantidad]) => ({ segmento, cantidad }));
}

export function seguimientoCotizaciones(o: OverridesState) {
  return getCotizaciones(o).map(c => ({ ...c, cliente: nombreCliente(c.clienteId) }));
}

export function seguimientoOportunidades(o: OverridesState) {
  const hoy = HOY();
  return oportunidadesConDetalle(o).filter(op => op.etapa !== 'Ganada' && op.etapa !== 'Perdida').map(op => {
    const dias = diasEntre(op.fecha, hoy);
    return { ...op, diasSinActividad: dias, semaforo: op.siguienteActividad ? 'verde' as const : semaforoSeguimiento(dias) };
  });
}

export function alertasDeActividadesPendientes(o: OverridesState) {
  return mock.actividades.filter(a => !a.completada).map(a => {
    const op = getOportunidades(o).find(x => x.id === a.oportunidadId);
    return { ...a, cliente: op ? nombreCliente(op.clienteId) : '—' };
  });
}

export function responsablesComercialesResumen(o: OverridesState) {
  const acc: Record<string, { total: number; activas: number }> = {};
  oportunidadesConDetalle(o).forEach(op => {
    acc[op.responsable] ??= { total: 0, activas: 0 };
    acc[op.responsable].total++;
    if (op.etapa !== 'Ganada' && op.etapa !== 'Perdida') acc[op.responsable].activas++;
  });
  return Object.entries(acc).map(([responsable, v]) => ({ responsable, ...v }));
}

export function indicadoresConversion() {
  const total = mock.oportunidades.length;
  const ganadas = mock.oportunidades.filter(op => op.etapa === 'Ganada').length;
  return { total, ganadas, pct: total > 0 ? (ganadas / total) * 100 : 0 };
}

export function clientesRecurrentes() {
  const acc: Record<string, number> = {};
  mock.proyectos.forEach(p => { acc[p.clienteId] = (acc[p.clienteId] ?? 0) + 1; });
  mock.serviciosPosteriores.forEach(s => { acc[s.clienteId] = (acc[s.clienteId] ?? 0) + 1; });
  return Object.entries(acc).map(([id, cantidad]) => ({ cliente: nombreCliente(id), cantidad, recurrente: cantidad > 1 })).filter(c => c.cantidad > 0);
}

// ── Prospección industrial ──

export function segmentosPorIndustria() {
  const acc: Record<string, number> = {};
  mock.prospectos.forEach(p => { acc[p.segmento] = (acc[p.segmento] ?? 0) + 1; });
  return Object.entries(acc).map(([segmento, cantidad]) => ({ segmento, cantidad }));
}

export function cuentasObjetivoConDetalle() {
  return mock.cuentasObjetivo;
}

export function mercadosRegionales() {
  const acc: Record<string, number> = {};
  mock.prospectos.forEach(p => { acc[p.mercado] = (acc[p.mercado] ?? 0) + 1; });
  return Object.entries(acc).map(([mercado, cantidad]) => ({ mercado, cantidad }));
}

export function fichasComerciales() {
  return mock.prospectos.map(p => ({ ...p }));
}

export function seguimientoProspeccion() {
  const hoy = HOY();
  return mock.prospectos.filter(p => p.estatus !== 'Descartado').map(p => {
    const dias = diasEntre(p.fecha, hoy);
    return { ...p, diasSinContacto: dias, semaforo: semaforoSeguimiento(dias) };
  });
}

export function referentesDeMercado() {
  return [
    { nombre: 'Empire Mex', oferta: 'Estantería industrial y soluciones de almacenamiento — oferta publicada en sitio web.' },
    { nombre: 'RC Racks', oferta: 'Fabricación de racks selectivos y especiales — oferta publicada en sitio web.' },
    { nombre: 'JAGA Sistemas de Almacenaje', oferta: 'Sistemas de almacenaje industrial — oferta publicada en sitio web.' },
  ];
}

// ── Cotizador técnico-comercial ──

export function requerimientosConDetalle() {
  return mock.requerimientos.map(r => {
    const op = mock.oportunidades.find(o => o.id === r.oportunidadId);
    return { ...r, cliente: op ? nombreCliente(op.clienteId) : '—' };
  });
}

export function catalogosAutorizados() {
  return mock.racks;
}

export function borradoresCotizacion(o: OverridesState) {
  return seguimientoCotizaciones(o).filter(c => c.estado === 'Borrador' || c.estado === 'En revisión');
}

export function alternativasNuevoSeminuevo(o: OverridesState) {
  return seguimientoCotizaciones(o);
}

export function informacionFaltanteCotizador() {
  return requerimientosConDetalle().filter(r => !r.completo);
}

// ── Proyectos e instalación ──

export function proyectosConDetalle(o: OverridesState) {
  return getProyectos(o).map(p => ({ ...p, cliente: nombreCliente(p.clienteId) }));
}

export function programacionProyectos(o: OverridesState) {
  const hoy = HOY();
  return proyectosConDetalle(o).map(p => {
    const dias = diasEntre(hoy, p.fechaEntregaEstimada);
    return { ...p, diasParaVencer: dias, semaforo: p.estado === 'Entregado' || p.estado === 'En servicio posterior' ? 'verde' as const : semaforoFechaComprometida(dias) };
  });
}

export function capacidadDeEjecucion(o: OverridesState) {
  const acc: Record<string, number> = {};
  getProyectos(o).forEach(p => { if (p.estado !== 'Entregado' && p.estado !== 'En servicio posterior') acc[p.responsable] = (acc[p.responsable] ?? 0) + 1; });
  return Object.entries(acc).map(([responsable, proyectosActivos]) => ({ responsable, proyectosActivos }));
}

export function catalogoRacksDisponibilidad() {
  return mock.racks;
}

// ── Mantenimiento y servicios posteriores ──

export function instalacionesRegistradas() {
  return mock.instalaciones.map(i => ({ ...i, cliente: nombreCliente(i.clienteId) }));
}

export function serviciosPosterioresConDetalle() {
  return mock.serviciosPosteriores.map(s => ({ ...s, cliente: nombreCliente(s.clienteId) }));
}

export function antecedentesDeServicio() {
  const acc: Record<string, number> = {};
  mock.serviciosPosteriores.forEach(s => { acc[s.clienteId] = (acc[s.clienteId] ?? 0) + 1; });
  return Object.entries(acc).map(([id, cantidad]) => ({ cliente: nombreCliente(id), cantidad }));
}

export function oportunidadesDeRecurrencia() {
  return clientesRecurrentes().filter(c => c.recurrente);
}

// ── Rentabilidad por proyecto ──

export function costosPorProyectoConDetalle() {
  return mock.costosProyecto.map(c => {
    const p = mock.proyectos.find(py => py.id === c.proyectoId);
    return { ...c, cliente: p ? nombreCliente(p.clienteId) : '—', desviacionPct: c.presupuestado > 0 ? ((c.real - c.presupuestado) / c.presupuestado) * 100 : 0 };
  });
}

export function presupuestoVsReal() {
  const acc: Record<string, { presupuestado: number; real: number }> = {};
  mock.costosProyecto.forEach(c => {
    acc[c.proyectoId] ??= { presupuestado: 0, real: 0 };
    acc[c.proyectoId].presupuestado += c.presupuestado;
    acc[c.proyectoId].real += c.real;
  });
  return Object.entries(acc).map(([proyectoId, v]) => {
    const p = mock.proyectos.find(py => py.id === proyectoId);
    return { proyectoId, cliente: p ? nombreCliente(p.clienteId) : '—', ...v };
  });
}

export function desviacionesConSemaforo() {
  return costosPorProyectoConDetalle().map(c => ({ ...c, semaforo: semaforoDesviacion(c.desviacionPct) }));
}

export function margenPorLineaNegocio() {
  const acc: Record<string, { ingreso: number; costo: number }> = {};
  mock.proyectos.forEach(p => {
    const cot = mock.cotizaciones.find(c => c.id === p.cotizacionId);
    const ingreso = cot ? (cot.moneda === 'USD' ? cot.monto * 18.5 : cot.monto) : 0;
    const costo = mock.costosProyecto.filter(c => c.proyectoId === p.id).reduce((s, c) => s + c.real, 0);
    acc[p.lineaNegocio] ??= { ingreso: 0, costo: 0 };
    acc[p.lineaNegocio].ingreso += ingreso;
    acc[p.lineaNegocio].costo += costo;
  });
  return Object.entries(acc).map(([lineaNegocio, v]) => ({
    lineaNegocio, margen: v.ingreso - v.costo, margenPct: v.ingreso > 0 ? ((v.ingreso - v.costo) / v.ingreso) * 100 : 0,
  }));
}

export function alertasDeVariaciones() {
  return desviacionesConSemaforo().filter(d => d.semaforo !== 'verde');
}

// ── Documentos y administración ──

export function repositorioAutorizado() {
  return mock.documentos.map(d => ({ ...d, cliente: d.clienteId ? nombreCliente(d.clienteId) : '—' }));
}

export function clasificacionDocumental() {
  const acc: Record<string, number> = {};
  mock.documentos.forEach(d => { acc[d.categoria] = (acc[d.categoria] ?? 0) + 1; });
  return Object.entries(acc).map(([categoria, cantidad]) => ({ categoria, cantidad }));
}

export function expedientesPorCliente() {
  const acc: Record<string, number> = {};
  mock.documentos.forEach(d => { if (d.clienteId) acc[d.clienteId] = (acc[d.clienteId] ?? 0) + 1; });
  return Object.entries(acc).map(([id, cantidad]) => ({ cliente: nombreCliente(id), cantidad }));
}

export function informacionFaltanteDocumentos() {
  return repositorioAutorizado().filter(d => d.estatus === 'Incompleto');
}

export function requisitosYActividadesPendientes(o: OverridesState) {
  return alertasDeActividadesPendientes(o);
}

// ── Datos y gobierno ──

export function fuentesDatos() {
  return [
    { nombre: 'Microsoft 365 (correo, documentos, hojas de cálculo)', estado: 'Conectada (adaptador genérico)' as const },
    { nombre: 'Excel (registros e información)', estado: 'Conectada (adaptador genérico)' as const },
    { nombre: 'WhatsApp (comunicación comercial)', estado: 'Conciliando' as const },
  ];
}

export function prospectosDuplicados() {
  const acc: Record<string, number> = {};
  mock.prospectos.forEach(p => { const k = p.empresa.trim().toLowerCase(); acc[k] = (acc[k] ?? 0) + 1; });
  return Object.entries(acc).filter(([, n]) => n > 1).map(([empresa, veces]) => ({ empresa, veces }));
}

export function calidadDatos(o: OverridesState) {
  return {
    duplicados: prospectosDuplicados(),
    oportunidadesSinResponsable: getOportunidades(o).filter(op => !op.responsable).length,
    documentosIncompletos: mock.documentos.filter(d => d.estatus === 'Incompleto').length,
  };
}
