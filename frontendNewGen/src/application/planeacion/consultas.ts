// Agregaciones de solo lectura sobre el store: lo que las vistas pintan, calculado en un solo lugar.
import { diasEntre, semaforoCartera, semaforoRenovacion, semaforoSeguimiento } from '../../domain/planeacion/metricas';
import type { Contrato, EtapaProspecto } from '../../domain/planeacion/types';
import { getEtapaProspecto, getFacturas, mock, type OverridesState } from '../../infrastructure/planeacion/store';

const HOY = () => new Date().toISOString().slice(0, 10);

// ── Comerciales ──

export function pipelinePorEtapa(o: OverridesState) {
  const etapas: EtapaProspecto[] = ['Captación', 'Calificación', 'Diagnóstico', 'Propuesta', 'Contratación'];
  return etapas.map(etapa => {
    const fs = mock.prospectos.filter(p => getEtapaProspecto(o, p.id) === etapa);
    return { etapa, cantidad: fs.length, valor: fs.reduce((s, p) => s + p.valorEstimado, 0) };
  });
}

export function kpisComerciales(o: OverridesState) {
  const propuestas = mock.prospectos.filter(p => getEtapaProspecto(o, p.id) === 'Propuesta' || getEtapaProspecto(o, p.id) === 'Contratación').length;
  const contratosNuevos = mock.contratos.length;
  const ventasB2B = mock.contratos.filter(c => c.modelo === 'B2B').reduce((s, c) => s + c.valorTotal, 0);
  const ventasB2C = mock.contratos.filter(c => c.modelo === 'B2C').reduce((s, c) => s + c.valorTotal, 0);
  const ventasB2B2C = mock.contratos.filter(c => c.modelo === 'B2B2C').reduce((s, c) => s + c.valorTotal, 0);
  return {
    prospectos: mock.prospectos.length,
    propuestas,
    contratos: contratosNuevos,
    tasaConversion: mock.prospectos.length ? (contratosNuevos / mock.prospectos.length) * 100 : 0,
    ventasB2B, ventasB2C, ventasB2B2C,
  };
}

export function seguimientosVencidos(o: OverridesState) {
  return mock.prospectos.filter(p => semaforoSeguimiento(diasEntre(p.fechaAlta, HOY())) === 'rojo' && getEtapaProspecto(o, p.id) !== 'Contratación');
}

// ── Académicos ──

export function kpisAcademicos() {
  const activos = mock.participantes.filter(p => p.estatus === 'Activo');
  const egresados = mock.participantes.filter(p => p.estatus === 'Egresado');
  const horasImpartidas = mock.sesiones.filter(s => s.estatus === 'Impartida').reduce((s, x) => s + x.horasImpartidas, 0);
  const asistenciaProm = activos.length ? activos.reduce((s, p) => s + p.asistenciaPct, 0) / activos.length : 0;
  const finalizacionPct = mock.participantes.length ? (egresados.length / mock.participantes.length) * 100 : 0;
  return {
    programasActivos: mock.programas.length,
    alumnos: mock.participantes.length,
    grupos: mock.grupos.length,
    horasImpartidas,
    asistenciaProm,
    finalizacionPct,
  };
}

export function asistenciaPorGrupo() {
  return mock.grupos.map(g => {
    const ps = mock.participantes.filter(p => p.grupoId === g.id);
    const prom = ps.length ? ps.reduce((s, p) => s + p.asistenciaPct, 0) / ps.length : 0;
    return { grupo: g.nombre, asistencia: prom, alumnos: ps.length };
  });
}

// ── Financieros ──

export function kpisFinancieros(o: OverridesState) {
  const facturas = getFacturas(o);
  const ingresosContratados = mock.contratos.reduce((s, c) => s + c.valorTotal, 0);
  const facturado = facturas.reduce((s, f) => s + f.monto, 0);
  const cobranzaRealizada = facturas.filter(f => f.estatus === 'Pagada').reduce((s, f) => s + f.monto, 0);
  const cobranzaProgramada = facturas.reduce((s, f) => s + f.monto, 0);
  const carteraVencida = facturas.filter(f => f.estatus === 'Vencida').reduce((s, f) => s + f.monto, 0);
  return { ingresosContratados, facturado, cobranzaRealizada, cobranzaProgramada, carteraVencida };
}

export function carteraPorCliente(o: OverridesState) {
  const facturas = getFacturas(o).filter(f => f.estatus !== 'Pagada');
  const acc: Record<string, { monto: number; diasVencido: number }> = {};
  facturas.forEach(f => {
    const dias = Math.max(0, diasEntre(f.fechaVencimiento, HOY()));
    acc[f.clienteId] = { monto: (acc[f.clienteId]?.monto ?? 0) + f.monto, diasVencido: Math.max(acc[f.clienteId]?.diasVencido ?? 0, dias) };
  });
  return Object.entries(acc).map(([clienteId, v]) => {
    const cliente = mock.clientes.find(c => c.id === clienteId);
    return { cliente: cliente?.nombre ?? clienteId, ...v, semaforo: semaforoCartera(v.diasVencido) };
  });
}

export function margenPorPrograma() {
  return mock.programas.map(programa => {
    const participantes = mock.participantes.filter(p => p.programaId === programa.id);
    const contratos = mock.contratos.filter(c => c.programaId === programa.id);
    const ingreso = contratos.reduce((s, c) => s + c.valorTotal, 0);
    const costo = participantes.length * programa.costoVariablePorAlumno;
    return { programa: programa.nombre, ingreso, costo, margen: ingreso - costo };
  });
}

export function flujoPrevisto(o: OverridesState) {
  const facturas = getFacturas(o).filter(f => f.estatus !== 'Pagada');
  const porMes: Record<string, number> = {};
  facturas.forEach(f => { const mes = f.fechaVencimiento.slice(0, 7); porMes[mes] = (porMes[mes] ?? 0) + f.monto; });
  return Object.entries(porMes).sort(([a], [b]) => a.localeCompare(b)).map(([mes, total]) => ({ mes, total }));
}

export function contratosDelCliente(clienteId: string): Contrato[] {
  return mock.contratos.filter(c => c.clienteId === clienteId);
}

// ── Gestión ──

export function contratosSinPrograma() {
  return mock.contratos.filter(c => !c.programaId);
}

export function renovacionesProximas() {
  return mock.renovaciones.map(r => ({ ...r, dias: diasEntre(HOY(), r.fechaVencimiento), semaforo: semaforoRenovacion(diasEntre(HOY(), r.fechaVencimiento)) }))
    .sort((a, b) => a.dias - b.dias);
}

export function facturasSinConciliar(o: OverridesState) {
  const pagos = new Set(mock.pagos.map(p => p.facturaId));
  return getFacturas(o).filter(f => f.estatus === 'Pagada' && !pagos.has(f.id));
}

// ── Inteligencia B2B ──

export function conversionB2B() {
  return mock.sectores.map(s => ({ ...s }));
}
