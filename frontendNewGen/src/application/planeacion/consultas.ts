// Agregaciones de solo lectura sobre el store: lo que las vistas pintan, calculado en un solo lugar.
import { diasEntre, semaforoDesviacion, semaforoFechaComprometida, semaforoScrap } from '../../domain/planeacion/metricas';
import { getCompras, getCotizaciones, getOrdenes, listaVersiones, mock, type OverridesState } from '../../infrastructure/planeacion/store';

const HOY = () => '2026-12-05';

const nombreCliente = (id: string) => mock.clientes.find(c => c.id === id)?.nombre ?? id;
const nombrePieza = (id: string) => mock.piezas.find(p => p.id === id)?.nombre ?? id;
const nombreMaquina = (id: string) => mock.maquinas.find(m => m.id === id)?.nombre ?? id;
const nombreProveedor = (id: string) => mock.proveedores.find(p => p.id === id)?.nombre ?? id;
const nombreMaterial = (id: string) => mock.materiales.find(m => m.id === id)?.nombre ?? id;

const ordenesConDetalle = (o: OverridesState) => getOrdenes(o).map(ord => ({
  ...ord, cliente: nombreCliente(mock.pedidos.find(p => p.id === ord.pedidoId)?.clienteId ?? ''), pieza: nombrePieza(ord.piezaId), maquina: nombreMaquina(ord.maquinaId),
}));

const costosDeOrden = (ordenId: string) => mock.costos.filter(c => c.ordenId === ordenId);
const costoTotal = (ordenId: string, campo: 'presupuestado' | 'real') => costosDeOrden(ordenId).reduce((s, c) => s + c[campo], 0);

// ── Dashboard ejecutivo ──

export function tableroKpis(o: OverridesState) {
  const ordenes = ordenesConDetalle(o);
  const entregadas = ordenes.filter(x => x.estado === 'Entregada');
  const aTiempo = entregadas.filter(x => x.fechaEntregaReal && x.fechaEntregaReal <= x.fechaEntregaEstimada);
  const lotes = mock.lotesCalidad;
  const producidas = lotes.reduce((s, l) => s + l.cantidadProducida, 0);
  const conformes = lotes.reduce((s, l) => s + l.conformes, 0);
  const rechazadas = lotes.reduce((s, l) => s + l.rechazados, 0);
  const costoMateriales = mock.costos.filter(c => c.tipo !== 'Extraordinario').reduce((s, c) => s + c.real, 0);
  const costoUnidadConforme = conformes > 0 ? costoMateriales / conformes : 0;
  const scrapPct = producidas > 0 ? (rechazadas / producidas) * 100 : 0;
  const utilizacionCapacidad = mock.maquinas.reduce((s, m) => s + m.utilizacionPct, 0) / Math.max(mock.maquinas.length, 1);
  const horasExtra = mock.serieMensual.at(-1)?.horasExtra ?? 0;
  const cambiosNoProgramados = mock.incidencias.filter(i => i.tipo === 'Cambio urgente').length;
  const comprasUrgentes = getCompras(o).filter(c => c.tipo === 'Urgente').length;
  const existenciaTotal = mock.materiales.reduce((s, m) => s + m.existencia, 0);
  const margenes = margenPorLineaNegocio();
  const margenPorProducto = margenes.length ? margenes.reduce((s, m) => s + m.margenPct, 0) / margenes.length : 0;
  return {
    costoUnidadConforme, cumplimientoPlan: mock.escenarios.find(e => e.tipo === 'Base')?.cumplimientoPct ?? 0,
    cambiosNoProgramados, horasExtra, scrapPct, utilizacionCapacidad, comprasUrgentes,
    inventarioDias: mock.serieMensual.at(-1)?.inventarioDias ?? 0, existenciaTotal,
    margenPorProducto, entregasATiempoPct: entregadas.length > 0 ? (aTiempo.length / entregadas.length) * 100 : 0,
  };
}

export function indicadoresRectores(o: OverridesState) {
  const serie = mock.serieMensual;
  const ultimo = serie.at(-1)!, previo = serie.at(-7) ?? serie[0];
  return [
    { etiqueta: 'Cambios no programados', valor: ultimo.cambiosNoProgramados, anterior: previo.cambiosNoProgramados, destacado: true },
    { etiqueta: 'Horas extra evitables', valor: ultimo.horasExtra, anterior: previo.horasExtra, destacado: false },
    { etiqueta: 'Costo por unidad conforme', valor: tableroKpis(o).costoUnidadConforme, anterior: undefined, destacado: false },
    { etiqueta: 'Aprovechamiento de recursos', valor: mock.maquinas.reduce((s, m) => s + m.utilizacionPct, 0) / mock.maquinas.length, anterior: undefined, destacado: false },
    { etiqueta: 'Scrap', valor: ultimo.scrapPct, anterior: previo.scrapPct, destacado: false },
  ];
}

export function cumplimientoSerie() {
  return mock.serieMensual;
}

export function alertasEjecutivo(o: OverridesState) {
  const ordenesRiesgo = seguimientoPlanEjecutado(o).filter(x => x.semaforo !== 'verde');
  const faltantes = faltantesAnticipados();
  const scrapAlto = conformesRechazados().filter(l => semaforoScrap(l.scrapPct) !== 'verde');
  return { ordenesRiesgo, faltantes, scrapAlto };
}

// ── Planeador inteligente ──

export function pedidosConRequerimientos() {
  return mock.pedidos.filter(p => p.estatus === 'Activo').map(p => ({
    ...p, cliente: nombreCliente(p.clienteId), pieza: nombrePieza(p.piezaId),
    requerimientos: mock.requerimientos.filter(r => r.pedidoId === p.id),
  }));
}

export function modeloCapacidad() {
  return mock.maquinas;
}

export function moldesHerramentales() {
  return mock.moldes;
}

export function restriccionesActivas() {
  return mock.restricciones.filter(r => r.activa);
}

export function todasRestricciones() {
  return mock.restricciones;
}

export function generadorEscenarios() {
  return mock.escenarios;
}

export function comparadorEconomico() {
  return mock.escenarios.map(e => ({ ...e }));
}

export function aprobacionHumanaPlan(o: OverridesState) {
  return listaVersiones(o).filter(v => v.contratoId?.startsWith('PLAN'));
}

export function seguimientoPlanEjecutado(o: OverridesState) {
  const hoy = HOY();
  return ordenesConDetalle(o).map(ord => {
    const dias = diasEntre(hoy, ord.fechaEntregaEstimada);
    return { ...ord, diasParaVencer: dias, semaforo: ord.estado === 'Entregada' ? 'verde' as const : semaforoFechaComprometida(dias) };
  });
}

export function programaAutorizado(o: OverridesState) {
  return ordenesConDetalle(o).filter(x => x.estado !== 'Planeada');
}

// ── Simulador de escenarios ──

export function escenarioBase() {
  return mock.escenarios.find(e => e.tipo === 'Base')!;
}

export function cambioDePedidos() {
  return mock.pedidos.filter(p => p.estatus === 'Activo' && p.prioridad === 'Alta').map(p => ({ ...p, cliente: nombreCliente(p.clienteId), pieza: nombrePieza(p.piezaId) }));
}

export function capacidadDisponible() {
  return mock.maquinas.map(m => ({ ...m, horasDisponiblesTurno: m.turnoCapacidadHoras * (1 - m.utilizacionPct / 100) }));
}

export function materialesEnRiesgo() {
  return mock.materiales.filter(m => m.faltanteProyectado > 0);
}

export function personalRestricciones() {
  return mock.restricciones.filter(r => r.tipo === 'Personal');
}

export function costosPorEscenario() {
  return mock.escenarios.map(e => ({ nombre: e.nombre, costoEstimado: e.costoEstimado, horasExtra: e.horasExtra }));
}

export function riesgosDePlaneacion() {
  return restriccionesActivas();
}

export function comparadorEjecutivoEscenarios() {
  const base = escenarioBase();
  return mock.escenarios.filter(e => e.tipo === 'Alternativa').map(alt => ({
    ...alt,
    ventaja: alt.cumplimientoPct > base.cumplimientoPct ? `+${(alt.cumplimientoPct - base.cumplimientoPct).toFixed(1)} pts de cumplimiento vs base` : 'Sin ventaja de cumplimiento vs base',
    desventaja: alt.cambiosNoProgramados > base.cambiosNoProgramados ? `+${alt.cambiosNoProgramados - base.cambiosNoProgramados} cambios no programados vs base` : `${base.horasExtra - alt.horasExtra} horas extra menos que la base`,
  }));
}

// ── Inventarios y compras ──

export function inventarioDisponible() {
  return mock.materiales.map(m => ({ ...m, disponible: m.existencia - m.comprometido }));
}

export function inventarioComprometido() {
  return mock.materiales.filter(m => m.comprometido > 0);
}

export function requerimientosPorPrograma() {
  return mock.materiales.map(m => ({ ...m, cubreRequerimiento: m.existencia >= m.comprometido }));
}

export function faltantesAnticipados() {
  return mock.materiales.filter(m => m.faltanteProyectado > 0).map(m => ({ ...m }));
}

export function alertasDeCompra() {
  return faltantesAnticipados();
}

export function comprasUrgentesConDetalle(o: OverridesState) {
  return getCompras(o).filter(c => c.tipo === 'Urgente').map(c => ({ ...c, material: nombreMaterial(c.materialId), proveedor: nombreProveedor(c.proveedorId) }));
}

export function comparacionProveedores() {
  return mock.proveedores.map(p => ({ ...p }));
}

export function rotacionCapitalInmovilizado() {
  const serie = mock.serieMensual;
  return serie.map(s => ({ mes: s.mes, inventarioDias: s.inventarioDias }));
}

// ── Producción y productividad ──

export function avancePlaneadoVsReal(o: OverridesState) {
  return seguimientoPlanEjecutado(o);
}

export function tiemposYDesviaciones(o: OverridesState) {
  return ordenesConDetalle(o).map(ord => {
    const diasPlan = diasEntre(ord.fechaInicio, ord.fechaEntregaEstimada);
    const diasReal = ord.fechaEntregaReal ? diasEntre(ord.fechaInicio, ord.fechaEntregaReal) : null;
    return { ...ord, diasPlan, diasReal, desviacionDias: diasReal !== null ? diasReal - diasPlan : null };
  });
}

export function utilizacionPorMaquina() {
  return mock.maquinas;
}

export function horasExtraSerie() {
  return mock.serieMensual.map(s => ({ mes: s.mes, horasExtra: s.horasExtra }));
}

export function cambiosNoProgramadosSerie() {
  return mock.serieMensual.map(s => ({ mes: s.mes, cambios: s.cambiosNoProgramados }));
}

export function incidenciasConDetalle() {
  return mock.incidencias.map(i => ({ ...i, maquina: nombreMaquina(i.maquinaId) }));
}

// ── Calidad y scrap ──

export function conformesRechazados() {
  return mock.lotesCalidad.map(l => ({ ...l, pieza: nombrePieza(l.piezaId), scrapPct: l.cantidadProducida > 0 ? (l.rechazados / l.cantidadProducida) * 100 : 0 }));
}

export function causasDeScrapPareto() {
  const acc: Record<string, number> = {};
  mock.causasScrap.forEach(c => { acc[c.causa] = (acc[c.causa] ?? 0) + c.cantidad; });
  const entradas = Object.entries(acc).sort((a, b) => b[1] - a[1]);
  const total = entradas.reduce((s, [, n]) => s + n, 0) || 1;
  let acumulado = 0;
  return entradas.map(([causa, cantidad]) => {
    acumulado += cantidad;
    return { causa, cantidad, pctAcumulado: (acumulado / total) * 100 };
  });
}

export function analisisPorProductoProceso() {
  const acc: Record<string, { producida: number; rechazada: number }> = {};
  conformesRechazados().forEach(l => {
    acc[l.pieza] ??= { producida: 0, rechazada: 0 };
    acc[l.pieza].producida += l.cantidadProducida;
    acc[l.pieza].rechazada += l.rechazados;
  });
  return Object.entries(acc).map(([pieza, v]) => ({ pieza, ...v, scrapPct: v.producida > 0 ? (v.rechazada / v.producida) * 100 : 0 }));
}

export function comparacionPeriodosScrap() {
  return mock.serieMensual.map(s => ({ mes: s.mes, scrapPct: s.scrapPct }));
}

export function alertasDesviacionesCalidad() {
  return conformesRechazados().filter(l => semaforoScrap(l.scrapPct) !== 'verde');
}

export function recomendacionesSupervisadasCalidad() {
  return analisisPorProductoProceso().filter(a => a.scrapPct > 5).map(a => ({
    pieza: a.pieza, recomendacion: `Revisar parámetros de proceso para ${a.pieza} — scrap por encima del objetivo (${a.scrapPct.toFixed(1)}%).`,
  }));
}

// ── Costos y rentabilidad ──

export function costosPorTipo(tipo: string) {
  return mock.costos.filter(c => c.tipo === tipo).map(c => ({ ...c, orden: c.ordenId }));
}

export function presupuestoVsRealGeneral() {
  const acc: Record<string, { presupuestado: number; real: number }> = {};
  mock.costos.forEach(c => {
    acc[c.ordenId] ??= { presupuestado: 0, real: 0 };
    acc[c.ordenId].presupuestado += c.presupuestado;
    acc[c.ordenId].real += c.real;
  });
  return Object.entries(acc).map(([ordenId, v]) => ({ ordenId, ...v, desviacionPct: v.presupuestado > 0 ? ((v.real - v.presupuestado) / v.presupuestado) * 100 : 0 }));
}

export function rentabilidadPorProductoOPedido() {
  const acc: Record<string, { ingreso: number; costo: number }> = {};
  mock.ordenes.forEach(ord => {
    const cot = mock.cotizaciones.find(c => c.piezaId === ord.piezaId);
    const ingreso = cot ? (cot.monto / cot.cantidad) * ord.cantidad : ord.cantidad * 15;
    const costo = costoTotal(ord.id, 'real');
    const pieza = nombrePieza(ord.piezaId);
    acc[pieza] ??= { ingreso: 0, costo: 0 };
    acc[pieza].ingreso += ingreso;
    acc[pieza].costo += costo;
  });
  return Object.entries(acc).map(([pieza, v]) => ({ pieza, margen: v.ingreso - v.costo, margenPct: v.ingreso > 0 ? ((v.ingreso - v.costo) / v.ingreso) * 100 : 0 }));
}

export const margenPorLineaNegocio = rentabilidadPorProductoOPedido;

export function costoPorUnidadConformeSerie() {
  return mock.serieMensual.map(s => ({ mes: s.mes, margenPct: s.margenPct }));
}

export function flujoYCapitalDeTrabajo() {
  return { cobranzaPromedioDias: mock.meta.cobranzaPromedioDias, inventarioDiasPromedio: mock.serieMensual.reduce((s, m) => s + m.inventarioDias, 0) / mock.serieMensual.length };
}

export function escenariosDeInversion() {
  return mock.inversiones;
}

export function alertasDeVariacionesCostos() {
  return presupuestoVsRealGeneral().map(p => ({ ...p, semaforo: semaforoDesviacion(p.desviacionPct) })).filter(p => p.semaforo !== 'verde');
}

// ── Clientes y cotizaciones ──

export function cotizacionesConDetalle(o: OverridesState) {
  return getCotizaciones(o).map(c => ({ ...c, cliente: nombreCliente(c.clienteId), pieza: nombrePieza(c.piezaId) }));
}

export function pedidosYCumplimiento(o: OverridesState) {
  return seguimientoPlanEjecutado(o);
}

export function dashboardPorCliente() {
  const acc: Record<string, { ventas: number; margen: number; pedidos: number }> = {};
  mock.cotizaciones.filter(c => c.estado === 'Ganada').forEach(c => {
    const cliente = nombreCliente(c.clienteId);
    acc[cliente] ??= { ventas: 0, margen: 0, pedidos: 0 };
    acc[cliente].ventas += c.monto;
    acc[cliente].pedidos += 1;
  });
  return Object.entries(acc).map(([cliente, v]) => ({ cliente, ...v }));
}

export function concentracionDeClientes() {
  const total = mock.cotizaciones.filter(c => c.estado === 'Ganada').reduce((s, c) => s + c.monto, 0) || 1;
  const porCliente = dashboardPorCliente();
  return porCliente.map(c => ({ ...c, pctDelTotal: (c.ventas / total) * 100 })).sort((a, b) => b.ventas - a.ventas);
}

export function seguimientoComercial(o: OverridesState) {
  const hoy = HOY();
  return cotizacionesConDetalle(o).filter(c => c.estado !== 'Ganada' && c.estado !== 'Perdida').map(c => ({ ...c, diasDesdeEmision: diasEntre(c.fecha, hoy) }));
}

// ── Datos y gobierno ──

export function fuentesDatos() {
  return [
    { nombre: 'Aspel (ERP declarado)', estado: 'Conectada (adaptador genérico, sin asumir módulos)' as const },
    { nombre: 'Bases de datos internas', estado: 'Conectada (adaptador genérico)' as const },
    { nombre: 'Excel (registros e información)', estado: 'Conectada (adaptador genérico)' as const },
    { nombre: 'Aplicaciones complementarias', estado: 'Conciliando' as const },
  ];
}

export function integracionesDeclaradas() {
  return [
    { integracion: 'Aspel ↔ Excel', estado: 'Carga manual por archivo, sin sincronización automática.' },
    { integracion: 'Excel ↔ aplicaciones complementarias', estado: 'Importación periódica por adaptador, sujeta a revisión.' },
  ];
}

export function registrosDuplicadosOIncompletos() {
  const acc: Record<string, number> = {};
  mock.pedidos.forEach(p => { const k = `${p.clienteId}-${p.piezaId}-${p.cantidad}`; acc[k] = (acc[k] ?? 0) + 1; });
  const duplicados = Object.values(acc).filter(n => n > 1).length;
  const requerimientosIncompletos = mock.requerimientos.filter(r => !r.completo).length;
  return { duplicados, requerimientosIncompletos, diferenciasEntreSistemas: Math.max(0, Math.round(mock.pedidos.length * 0.08)) };
}

export const FORTALEZAS_SEGURIDAD = [
  'Políticas de seguridad', 'Inventario tecnológico', 'Roles y permisos', 'Autenticación multifactor',
  'Protección de equipos y redes', 'Respuesta a incidentes', 'Respaldos protegidos', 'Evaluación de proveedores',
];
export const BRECHAS_SEGURIDAD = [
  'Sin procedimiento formal de altas y bajas de usuarios', 'Sin cifrado conforme a los criterios consultados',
  'Sin gestión documentada de parches', 'Sin registro y supervisión de accesos relevantes',
  'Sin plan formal de respuesta a incidentes', 'Sin RTO/RPO definidos', 'Sin pruebas periódicas completas de continuidad',
  'Sin reglas sobre uso de IA',
];
export const CONTROLES_RECOMENDADOS = ['Roles', 'Auditoría de accesos', 'Parches', 'Respaldos y restauración', 'Cifrado', 'Política de IA'];

export const HOJA_DE_RUTA = [
  { etapa: 'Etapa 1', nombre: 'Optimizar', detalle: 'Estructurar pedidos, materiales, maquinaria, recursos, restricciones e indicadores.' },
  { etapa: 'Etapa 2', nombre: 'Modernizar', detalle: 'Integración, datos de capacidad, disponibilidad, dashboard, reglas de negocio.' },
  { etapa: 'Etapa 3', nombre: 'Inteligencia aplicada', detalle: 'Optimización, simulación, recomendaciones, análisis de costos, evaluación de restricciones.' },
  { etapa: 'Etapa 4', nombre: 'Inteligencia industrial integrada', detalle: 'Inventarios, compras, calidad, costos, cumplimiento, analítica predictiva.' },
];

export const SSAC_MADUREZ = [
  { nivel: 1, nombre: 'Visibilidad' }, { nivel: 2, nombre: 'Diagnóstico' }, { nivel: 3, nombre: 'Predicción' },
  { nivel: 4, nombre: 'Recomendaciones (nivel objetivo)' }, { nivel: 5, nombre: 'IA generativa' }, { nivel: 6, nombre: 'IA integrada' },
  { nivel: 7, nombre: 'Automatización avanzada' }, { nivel: 8, nombre: 'Orquestación industrial' },
];

export const PILOTO = {
  alcance: 'Una familia de productos o un conjunto controlado de máquinas, comparando la planeación actual con las alternativas del sistema sin modificar automáticamente la producción.',
  responsable: 'Gerente de Producción',
  criteriosExito: ['Recomendaciones viables', 'Que respeten restricciones', 'Que mejoren indicadores', 'Que se entiendan fácilmente', 'Que puedan aplicarse sin comprometer calidad ni seguridad'],
  riesgoPrincipal: 'Resistencia al cambio',
  fechaRevisionDeclarada: '2026-12-04',
  fechaEvidenciaDeclarada: '2026-12-07',
};
