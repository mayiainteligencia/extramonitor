// Agregaciones de solo lectura sobre el store: lo que las vistas pintan, calculado en un solo lugar.
import { diasEntre, semaforoCarga, semaforoDesviacionHoras, semaforoFecha } from '../../domain/planeacion/metricas';
import { getRubros, mock, type OverridesState } from '../../infrastructure/planeacion/store';

const HOY = () => new Date().toISOString().slice(0, 10);
const ESTADOS_CONCLUIDOS = new Set(['Revisado', 'Supervisado', 'Cerrado']);

// ── Operativos ──

export function kpisOperativos(o: OverridesState) {
  const rubros = getRubros(o);
  const encargosActivos = mock.encargos.filter(e => e.estatus === 'Activo').length;
  const encargosConcluidos = mock.encargos.filter(e => e.estatus === 'Concluido').length;
  const actividadesRegistradas = mock.actividades.length;
  const actividadesConcluidas = mock.actividades.filter(a => ESTADOS_CONCLUIDOS.has(a.estadoTecnico)).length;
  const actividadesRevisadas = mock.actividades.filter(a => a.estadoTecnico === 'Revisado' || a.estadoTecnico === 'Supervisado' || a.estadoTecnico === 'Cerrado').length;
  const actividadesSupervisadas = mock.actividades.filter(a => a.estadoTecnico === 'Supervisado' || a.estadoTecnico === 'Cerrado').length;
  const observacionesPendientes = mock.observaciones.filter(ob => ob.estatus === 'Pendiente').length;
  return { encargosActivos, encargosConcluidos, actividadesRegistradas, actividadesConcluidas, actividadesRevisadas, actividadesSupervisadas, observacionesPendientes, rubrosTotal: rubros.length };
}

export function rubrosConSemaforo(o: OverridesState) {
  return getRubros(o).map(r => {
    const dias = r.estadoTecnico === 'Cerrado' ? 0 : diasEntre(HOY(), r.fechaCompromiso);
    return { ...r, diasParaVencer: dias, semaforo: semaforoFecha(dias) };
  });
}

export function observacionesPendientes() {
  return mock.observaciones.filter(o => o.estatus === 'Pendiente');
}

export function cumplimientoFechas() {
  const cerrados = mock.rubros.filter(r => r.estadoTecnico === 'Cerrado' && r.fechaReal);
  const aTiempo = cerrados.filter(r => (r.fechaReal as string) <= r.fechaCompromiso);
  return { total: cerrados.length, aTiempo: aTiempo.length, pct: cerrados.length ? (aTiempo.length / cerrados.length) * 100 : 0 };
}

/** Días entre que un rubro quedó "Revisado" y su supervisión — y entre preparación (última actividad) y revisión. */
export function tiemposPreparacionRevisionSupervision() {
  return mock.rubros.map(r => {
    const actividadesRubro = mock.actividades.filter(a => a.rubroId === r.id);
    const ultimaActividad = actividadesRubro.length ? actividadesRubro.reduce((a, b) => (a.fecha > b.fecha ? a : b)).fecha : null;
    const revision = mock.revisiones.find(rv => rv.rubroId === r.id);
    const supervision = mock.supervisiones.find(sv => sv.rubroId === r.id);
    return {
      rubro: r.nombre,
      diasPreparacionARevision: ultimaActividad && revision ? diasEntre(ultimaActividad, revision.fecha) : null,
      diasRevisionASupervision: revision && supervision ? diasEntre(revision.fecha, supervision.fecha) : null,
    };
  }).filter(x => x.diasPreparacionARevision !== null || x.diasRevisionASupervision !== null);
}

export function alertasAtendidas() {
  const atendidas = mock.observaciones.filter(o => o.estatus === 'Atendida').length;
  return { atendidas, total: mock.observaciones.length };
}

// ── Horas ──

export function kpisHoras() {
  const presupuestadas = mock.rubros.reduce((s, r) => s + r.horasPresupuestadas, 0);
  const registradas = mock.rubros.reduce((s, r) => s + r.horasRegistradas, 0);
  const desviacionPct = presupuestadas ? ((registradas - presupuestadas) / presupuestadas) * 100 : 0;
  const horasRetrabajo = mock.rubros.reduce((s, r) => s + Math.max(0, r.horasRegistradas - r.horasPresupuestadas), 0);
  return { presupuestadas, registradas, desviacionPct, horasRetrabajo };
}

export function horasPorRubro() {
  return mock.rubros.map(r => {
    const desviacionPct = r.horasPresupuestadas ? ((r.horasRegistradas - r.horasPresupuestadas) / r.horasPresupuestadas) * 100 : 0;
    return { rubro: r.nombre, presupuestadas: r.horasPresupuestadas, registradas: r.horasRegistradas, desviacionPct, semaforo: semaforoDesviacionHoras(Math.abs(desviacionPct)) };
  });
}

export function horasPorColaborador() {
  return mock.colaboradores.filter(c => c.rol !== 'sistemas').map(c => {
    const horas = mock.registrosHoras.filter(h => h.colaboradorId === c.id).reduce((s, h) => s + h.horas, 0);
    const pctUtilizacion = c.horasDisponiblesSemana ? (horas / c.horasDisponiblesSemana) * 100 : 0;
    return { colaborador: c.nombre, horas, disponibles: c.horasDisponiblesSemana, pctUtilizacion, semaforo: semaforoCarga(pctUtilizacion) };
  });
}

export function actividadesPorResponsable() {
  return mock.colaboradores.filter(c => c.rol !== 'sistemas').map(c => ({
    colaborador: c.nombre,
    actividades: mock.actividades.filter(a => a.responsableId === c.id).length,
  })).filter(x => x.actividades > 0);
}

export function utilizacionPorEquipo() {
  return mock.equipos.map(eq => {
    const miembros = mock.colaboradores.filter(c => c.equipoId === eq.id);
    const cargas = horasPorColaborador().filter(h => miembros.some(m => m.nombre === h.colaborador));
    const prom = cargas.length ? cargas.reduce((s, c) => s + c.pctUtilizacion, 0) / cargas.length : 0;
    return { equipo: eq.nombre, miembros: miembros.length, utilizacionProm: prom };
  });
}

export function horasDisponiblesTotales() {
  return mock.colaboradores.reduce((s, c) => s + c.horasDisponiblesSemana, 0);
}

// ── Rentabilidad (pend) ──
// No se calcula: todavía no hay costos ni honorarios autorizados por la firma.
// margen de contribución = honorarios netos atribuibles − costos variables directamente atribuibles.

export function rentabilidadPorEncargo() {
  return mock.encargos.map(e => ({ encargo: e.id, cliente: mock.clientes.find(c => c.id === e.clienteId)?.nombre ?? e.clienteId, disponible: false as const }));
}

// ── Visibilidad por rol: el Auditor solo ve sus actividades y encargos asignados ──
// Demo: sin login por colaborador todavía, se ilustra con el primer auditor del mock.

export function actividadesVisiblesPara(o: OverridesState) {
  if (o.rol !== 'auditor') return mock.actividades;
  const yo = mock.colaboradores.find(c => c.rol === 'auditor');
  return yo ? mock.actividades.filter(a => a.responsableId === yo.id) : mock.actividades;
}
