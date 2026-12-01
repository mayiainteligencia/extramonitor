// Agregaciones de solo lectura sobre el store: lo que las vistas pintan, calculado en un solo lugar.
import { diasEntre, semaforoSaldo, semaforoSeguimiento, semaforoViajeProximo } from '../../domain/planeacion/metricas';
import type { EtapaProspecto } from '../../domain/planeacion/types';
import { getEtapaProspecto, getPagosProveedor, mock, type OverridesState } from '../../infrastructure/planeacion/store';

const HOY = () => new Date().toISOString().slice(0, 10);

// ── Comerciales ──

export function pipelinePorEtapa(o: OverridesState) {
  const etapas: EtapaProspecto[] = ['Atracción', 'Contacto', 'Identificación de necesidades', 'Diseño del viaje', 'Propuesta', 'Seguimiento', 'Confirmación'];
  return etapas.map(etapa => {
    const fs = mock.prospectos.filter(p => getEtapaProspecto(o, p.id) === etapa);
    return { etapa, cantidad: fs.length, valor: fs.reduce((s, p) => s + p.valorEstimado, 0) };
  });
}

export function kpisComerciales(o: OverridesState) {
  const calificados = mock.prospectos.filter(p => !['Atracción', 'Contacto'].includes(getEtapaProspecto(o, p.id)));
  const cotizacionesEnviadas = mock.versiones.length;
  const reservasConfirmadas = mock.reservas.filter(r => r.estatus === 'Confirmada' || r.estatus === 'Completada').length;
  const ventasPorSegmento = mock.reservas.reduce<Record<string, number>>((acc, r) => {
    acc[r.segmento] = (acc[r.segmento] ?? 0) + r.valorTotal;
    return acc;
  }, {});
  const clientesRecurrentes = mock.clientes.filter(c => c.segmento === 'Clientes recurrentes' || mock.reservas.filter(r => r.clienteId === c.id).length > 1).length;
  const inversionTotal = mock.canales.reduce((s, c) => s + c.costoTotal, 0);
  const prospectosTotal = mock.canales.reduce((s, c) => s + c.prospectosGenerados, 0);
  return {
    prospectosNuevos: mock.prospectos.length,
    prospectosCalificados: calificados.length,
    cotizacionesEnviadas,
    reservasConfirmadas,
    tasaConversion: mock.prospectos.length ? (reservasConfirmadas / mock.prospectos.length) * 100 : 0,
    ventasPorSegmento,
    clientesRecurrentes,
    costoAdquisicion: prospectosTotal ? inversionTotal / prospectosTotal : 0,
  };
}

export function ventasPorCanal() {
  return mock.canales.map(c => ({ canal: c.nombre, prospectos: c.prospectosGenerados, costo: c.costoTotal, costoPorProspecto: c.prospectosGenerados ? c.costoTotal / c.prospectosGenerados : 0 }));
}

export function seguimientosVencidos(o: OverridesState) {
  return mock.prospectos.filter(p => semaforoSeguimiento(diasEntre(p.fechaAlta, HOY())) === 'rojo' && getEtapaProspecto(o, p.id) !== 'Confirmación');
}

export function motivosPerdida() {
  const perdidas = mock.resultados.filter(r => r.tipo === 'Pérdida');
  const acc: Record<string, number> = {};
  perdidas.forEach(r => { const m = r.motivo ?? 'Sin especificar'; acc[m] = (acc[m] ?? 0) + 1; });
  return Object.entries(acc).map(([motivo, cantidad]) => ({ motivo, cantidad }));
}

export function satisfaccionPromedio() {
  const ventas = mock.resultados.filter(r => r.tipo === 'Venta' && r.satisfaccion != null);
  return ventas.length ? ventas.reduce((s, r) => s + (r.satisfaccion ?? 0), 0) / ventas.length : 0;
}

// ── Financieros ──
// Regla económica: el ingreso comercial de la agencia es el ingreso neto, no el valor
// total cobrado al cliente (ese dinero en gran parte se destina a proveedores).

export function kpisFinancieros() {
  const ingresoNetoTotal = mock.reservas.reduce((s, r) => s + r.ingresoNeto, 0);
  const valorTotalVendido = mock.reservas.reduce((s, r) => s + r.valorTotal, 0);
  const costoProveedores = mock.servicios.reduce((s, sv) => s + sv.costo, 0);
  const anticipos = mock.reservas.reduce((s, r) => s + r.anticipoPagado, 0);
  const saldosPendientes = mock.reservas.reduce((s, r) => s + Math.max(0, r.valorTotal - r.anticipoPagado), 0);
  const margenContribucion = ingresoNetoTotal; // la comisión/honorario YA es neta de costo de servicio
  return { ingresoNetoTotal, valorTotalVendido, costoProveedores, anticipos, saldosPendientes, margenContribucion };
}

export function saldosPendientesPorCliente() {
  return mock.reservas.filter(r => r.valorTotal > r.anticipoPagado).map(r => {
    const cliente = mock.clientes.find(c => c.id === r.clienteId);
    const diasVencido = Math.max(0, diasEntre(r.fechaSalida, HOY())); // saldo que debió liquidarse antes de salir
    return { cliente: cliente?.nombre ?? r.clienteId, reservaId: r.id, saldo: r.valorTotal - r.anticipoPagado, semaforo: semaforoSaldo(diasVencido) };
  });
}

export function compromisosConProveedores(o: OverridesState) {
  return getPagosProveedor(o).filter(p => p.estatus === 'Pendiente');
}

export function rentabilidadPorSegmento() {
  const segmentos = Array.from(new Set(mock.reservas.map(r => r.segmento)));
  return segmentos.map(segmento => {
    const rs = mock.reservas.filter(r => r.segmento === segmento);
    const ingresoNeto = rs.reduce((s, r) => s + r.ingresoNeto, 0);
    const valorTotal = rs.reduce((s, r) => s + r.valorTotal, 0);
    return { segmento, reservas: rs.length, ingresoNeto, valorTotal };
  });
}

export function rentabilidadPorProveedor() {
  return mock.proveedores.map(p => {
    const servicios = mock.servicios.filter(s => s.proveedorId === p.id);
    return { proveedor: p.nombre, servicios: servicios.length, costoTotal: servicios.reduce((s, x) => s + x.costo, 0) };
  });
}

export function flujoEsperado() {
  const porMes: Record<string, number> = {};
  mock.reservas.filter(r => r.valorTotal > r.anticipoPagado).forEach(r => {
    const mes = r.fechaSalida.slice(0, 7);
    porMes[mes] = (porMes[mes] ?? 0) + (r.valorTotal - r.anticipoPagado);
  });
  return Object.entries(porMes).sort(([a], [b]) => a.localeCompare(b)).map(([mes, total]) => ({ mes, total }));
}

export function reservasDelCliente(clienteId: string) {
  return mock.reservas.filter(r => r.clienteId === clienteId);
}

// ── Gestión / próximos viajes ──

export function viajesProximos() {
  return mock.reservas
    .filter(r => r.estatus !== 'Completada' && r.estatus !== 'Cancelada')
    .map(r => ({ ...r, dias: diasEntre(HOY(), r.fechaSalida), semaforo: semaforoViajeProximo(diasEntre(HOY(), r.fechaSalida)) }))
    .sort((a, b) => a.dias - b.dias);
}

export function serviciosSinConfirmar() {
  return mock.servicios.filter(s => s.estatus === 'Pendiente');
}

// ── Fidelización ──

export function clientesAnteriores() {
  return mock.clientes.map(c => ({ cliente: c, reservas: reservasDelCliente(c.id).filter(r => r.estatus === 'Completada') }))
    .filter(x => x.reservas.length > 0);
}
