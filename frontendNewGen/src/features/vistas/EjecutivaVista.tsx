import { AlertTriangle, BadgeDollarSign, CheckSquare, Users } from 'lucide-react';
import {
  kpisComerciales, kpisFinancieros, serviciosSinConfirmar, seguimientosVencidos, saldosPendientesPorCliente, ventasPorCanal, viajesProximos,
} from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import { listaVersiones, mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart, DonutChart } from '../../ui/charts/charts';
import { Card, DataTable, Etiqueta, KpiCard } from '../../ui/widgets';
import { InsightsCard } from './compartido/InsightsCard';
import { Kpis, OrigenTag, signo, type VistaProps } from './compartido/util';

export function EjecutivaVista({ subId, rol }: VistaProps) {
  const o = useOverrides();
  const com = kpisComerciales(o);
  const fin = kpisFinancieros();
  const pendientes = listaVersiones(o).filter(v => v.estado === 'pendiente');

  if (subId === 'indicadores-rectores') return (
    <>
      <Kpis items={[
        { etiqueta: 'Tasa de conversión', valor: `${com.tasaConversion.toFixed(1)}%`, icono: <Users size={20} /> },
        { etiqueta: 'Clientes recurrentes', valor: fmt(com.clientesRecurrentes) },
        { etiqueta: 'Ingreso neto', valor: fmtMXNCorto(fin.ingresoNetoTotal) },
        { etiqueta: 'Saldos pendientes', valor: fmtMXNCorto(fin.saldosPendientes), icono: <AlertTriangle size={20} /> },
      ]} />
      <BentoItem size="lg">
        <Card titulo="Ventas por segmento">
          <BarChart data={Object.entries(com.ventasPorSegmento).map(([seg, v]) => ({ label: seg, valores: [v] }))} formato={fmtMXNCorto} />
        </Card>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Reservas" flush>
          <DataTable keyOf={r => r.id} filas={mock.reservas} columnas={[
            { titulo: 'Cliente', render: r => <b>{mock.clientes.find(x => x.id === r.clienteId)?.nombre ?? r.clienteId}</b> },
            { titulo: 'Segmento', render: r => r.segmento },
            { titulo: 'Estatus', render: r => <Etiqueta tono={r.estatus === 'Confirmada' || r.estatus === 'Completada' ? 'ok' : r.estatus === 'Cancelada' ? 'alerta' : 'pend'}>{r.estatus}</Etiqueta> },
            { titulo: 'Ingreso neto', derecha: true, render: r => fmtMXNCorto(r.ingresoNeto) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alertas') {
    const vencidos = seguimientosVencidos(o);
    const riesgo = viajesProximos().filter(v => v.semaforo !== 'verde');
    const saldos = saldosPendientesPorCliente().filter(s => s.semaforo !== 'verde');
    const sinConfirmar = serviciosSinConfirmar();
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Seguimientos vencidos', valor: fmt(vencidos.length), icono: <AlertTriangle size={20} /> },
          { etiqueta: 'Viajes en riesgo', valor: fmt(riesgo.length) },
          { etiqueta: 'Saldos por atender', valor: fmt(saldos.length) },
          { etiqueta: 'Servicios sin confirmar', valor: fmt(sinConfirmar.length) },
        ]} />
        <BentoItem size="full">
          <Card titulo="Viajes próximos que requieren atención" flush>
            <DataTable keyOf={v => v.id} vacio="No hay viajes en riesgo." filas={riesgo} columnas={[
              { titulo: 'Cliente', render: v => <b>{mock.clientes.find(c => c.id === v.clienteId)?.nombre ?? v.clienteId}</b> },
              { titulo: 'Sale', render: v => v.fechaSalida },
              { titulo: 'Días', derecha: true, render: v => fmt(v.dias) },
              { titulo: 'Semáforo', render: v => <Etiqueta tono={v.semaforo === 'rojo' ? 'alerta' : 'pend'}>{LABEL_SEMAFORO[v.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'resultados-canal') {
    const canales = ventasPorCanal();
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Canales activos', valor: fmt(canales.length) },
          { etiqueta: 'Costo de adquisición', valor: fmtMXNCorto(com.costoAdquisicion) },
          { etiqueta: 'Prospectos nuevos', valor: fmt(com.prospectosNuevos) },
          { etiqueta: 'Reservas confirmadas', valor: fmt(com.reservasConfirmadas) },
        ]} />
        <BentoItem size="lg"><Card titulo="Prospectos por canal"><BarChart data={canales.map(c => ({ label: c.canal, valores: [c.prospectos] }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Costo por prospecto por canal" flush>
            <DataTable keyOf={c => c.canal} filas={canales} columnas={[
              { titulo: 'Canal', render: c => <b>{c.canal}</b> },
              { titulo: 'Prospectos', derecha: true, render: c => fmt(c.prospectos) },
              { titulo: 'Costo', derecha: true, render: c => fmtMXNCorto(c.costo) },
              { titulo: 'Costo / prospecto', derecha: true, render: c => fmtMXNCorto(c.costoPorProspecto) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // resumen
  return (
    <>
      <BentoItem size="kpi"><KpiCard etiqueta="Ingreso neto" valor={fmtMXNCorto(fin.ingresoNetoTotal)} icono={<BadgeDollarSign size={20} />} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Clientes" valor={fmt(mock.clientes.filter(c => c.estatus === 'Activo').length)} sub={`${fmt(mock.clientes.length)} en total`} icono={<Users size={20} />} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Reservas confirmadas" valor={fmt(com.reservasConfirmadas)} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Propuestas pendientes" valor={fmt(pendientes.length)} icono={<CheckSquare size={20} />} /></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Ventas por segmento"><DonutChart datos={Object.entries(com.ventasPorSegmento).map(([seg, v]) => ({ nombre: seg, valor: v }))} formato={fmtMXNCorto} /></Card>
      </BentoItem>
      <BentoItem size="lg"><InsightsCard rol={rol} /></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Clientes" flush>
          <DataTable keyOf={c => c.id} filas={mock.clientes} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.nombre}</b> },
            { titulo: 'Segmento', render: c => c.segmento },
            { titulo: 'Origen', render: c => <OrigenTag origen={c.origen} /> },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Activo' ? 'ok' : 'pend'}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
      {pendientes.length > 0 && (
        <BentoItem size="full">
          <Card titulo="Propuestas pendientes — de mayor a menor monto" flush>
            <DataTable keyOf={v => v.id} filas={[...pendientes].sort((a, b) => Math.abs(b.delta_inversion ?? 0) - Math.abs(a.delta_inversion ?? 0))} columnas={[
              { titulo: 'Propuesta', render: v => <b>{v.etiqueta}</b> },
              { titulo: 'Autor', render: v => v.autor },
              { titulo: 'Fecha', render: v => v.fecha },
              { titulo: 'Monto', derecha: true, render: v => `${signo(v.delta_inversion ?? 0)}${fmtMXNCorto(v.delta_inversion ?? 0)}` },
            ]} />
          </Card>
        </BentoItem>
      )}
    </>
  );
}
