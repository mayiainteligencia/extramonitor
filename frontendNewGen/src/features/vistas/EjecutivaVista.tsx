import { AlertTriangle, BadgeDollarSign, CheckSquare, FileWarning, Users } from 'lucide-react';
import {
  contratosSinPrograma, facturasSinConciliar, kpisAcademicos, kpisComerciales, kpisFinancieros, renovacionesProximas, seguimientosVencidos,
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
  const fin = kpisFinancieros(o);
  const aca = kpisAcademicos();
  const pendientes = listaVersiones(o).filter(v => v.estado === 'pendiente');

  if (subId === 'indicadores-rectores') return (
    <>
      <Kpis items={[
        { etiqueta: 'Tasa de conversión', valor: `${com.tasaConversion.toFixed(1)}%`, icono: <Users size={20} /> },
        { etiqueta: 'Asistencia promedio', valor: `${aca.asistenciaProm.toFixed(0)}%` },
        { etiqueta: 'Cobranza realizada', valor: fmtMXNCorto(fin.cobranzaRealizada), sub: `de ${fmtMXNCorto(fin.cobranzaProgramada)}` },
        { etiqueta: 'Cartera vencida', valor: fmtMXNCorto(fin.carteraVencida), icono: <AlertTriangle size={20} /> },
      ]} />
      <BentoItem size="lg">
        <Card titulo="Ventas por modelo de negocio">
          <BarChart data={[
            { label: 'B2B', valores: [com.ventasB2B] }, { label: 'B2C', valores: [com.ventasB2C] }, { label: 'B2B2C', valores: [com.ventasB2B2C] },
          ]} formato={fmtMXNCorto} />
        </Card>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Contratos activos" flush>
          <DataTable keyOf={c => c.id} filas={mock.contratos} columnas={[
            { titulo: 'Cliente', render: c => <b>{mock.clientes.find(x => x.id === c.clienteId)?.nombre ?? c.clienteId}</b> },
            { titulo: 'Modelo', render: c => c.modelo },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Vigente' ? 'ok' : c.estatus === 'Vencido' ? 'alerta' : 'pend'}>{c.estatus}</Etiqueta> },
            { titulo: 'Valor', derecha: true, render: c => fmtMXNCorto(c.valorTotal) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alertas-gestion') {
    const vencidos = seguimientosVencidos(o);
    const sinPrograma = contratosSinPrograma();
    const renov = renovacionesProximas().filter(r => r.semaforo !== 'verde');
    const sinConciliar = facturasSinConciliar(o);
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Seguimientos vencidos', valor: fmt(vencidos.length), icono: <AlertTriangle size={20} /> },
          { etiqueta: 'Contratos sin programa', valor: fmt(sinPrograma.length) },
          { etiqueta: 'Planes próximos a vencer', valor: fmt(renov.length) },
          { etiqueta: 'Facturas sin conciliar', valor: fmt(sinConciliar.length), icono: <FileWarning size={20} /> },
        ]} />
        <BentoItem size="full">
          <Card titulo="Renovaciones que requieren atención" flush>
            <DataTable keyOf={r => r.id} vacio="No hay renovaciones en riesgo." filas={renov} columnas={[
              { titulo: 'Cliente', render: r => <b>{mock.clientes.find(c => c.id === r.clienteId)?.nombre ?? r.clienteId}</b> },
              { titulo: 'Vence', render: r => r.fechaVencimiento },
              { titulo: 'Días', derecha: true, render: r => fmt(r.dias) },
              { titulo: 'Semáforo', render: r => <Etiqueta tono={r.semaforo === 'rojo' ? 'alerta' : 'pend'}>{LABEL_SEMAFORO[r.semaforo]}</Etiqueta> },
              { titulo: 'Responsable', render: r => r.responsable },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'aprobaciones-pendientes') return (
    <>
    <Kpis items={[
      { etiqueta: 'Pendientes', valor: fmt(pendientes.length) },
      { etiqueta: 'Monto neto', valor: `${signo(pendientes.reduce((s, v) => s + (v.delta_inversion ?? 0), 0))}${fmtMXNCorto(pendientes.reduce((s, v) => s + (v.delta_inversion ?? 0), 0))}` },
      { etiqueta: 'Mayor monto', valor: fmtMXNCorto(Math.max(0, ...pendientes.map(v => Math.abs(v.delta_inversion ?? 0)))) },
      { etiqueta: 'Autores', valor: fmt(new Set(pendientes.map(v => v.autor)).size) },
    ]} />
    <BentoItem size="full">
      <Card titulo="Aprobaciones pendientes — de mayor a menor monto" flush>
        <DataTable keyOf={v => v.id} vacio="No hay propuestas pendientes." filas={[...pendientes].sort((a, b) => Math.abs(b.delta_inversion ?? 0) - Math.abs(a.delta_inversion ?? 0))} columnas={[
          { titulo: 'Etiqueta', render: v => <b>{v.etiqueta}</b> },
          { titulo: 'Motivo', render: v => v.motivo },
          { titulo: 'Autor', render: v => v.autor },
          { titulo: 'Fecha', render: v => v.fecha },
          { titulo: 'Monto', derecha: true, render: v => `${signo(v.delta_inversion ?? 0)}${fmtMXNCorto(v.delta_inversion ?? 0)}` },
        ]} />
      </Card>
    </BentoItem>
    </>
  );

  // resumen
  return (
    <>
      <BentoItem size="kpi"><KpiCard etiqueta="Ventas contratadas" valor={fmtMXNCorto(com.ventasB2B + com.ventasB2C + com.ventasB2B2C)} icono={<BadgeDollarSign size={20} />} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Clientes" valor={fmt(mock.clientes.filter(c => c.estatus === 'Activo').length)} sub={`${fmt(mock.clientes.length)} en total`} icono={<Users size={20} />} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Contratos vigentes" valor={fmt(mock.contratos.filter(c => c.estatus === 'Vigente').length)} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Propuestas pendientes" valor={fmt(pendientes.length)} icono={<CheckSquare size={20} />} /></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Ventas por modelo"><DonutChart datos={[
          { nombre: 'B2B', valor: com.ventasB2B }, { nombre: 'B2C', valor: com.ventasB2C }, { nombre: 'B2B2C', valor: com.ventasB2B2C },
        ]} formato={fmtMXNCorto} /></Card>
      </BentoItem>
      <BentoItem size="lg"><InsightsCard rol={rol} /></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Clientes activos" flush>
          <DataTable keyOf={c => c.id} filas={mock.clientes} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.nombre}</b> },
            { titulo: 'Modelo', render: c => c.modelo },
            { titulo: 'Origen', render: c => <OrigenTag origen={c.origen} /> },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Activo' ? 'ok' : 'pend'}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
