import { Clock, Gauge as GaugeIcon, Repeat, Users } from 'lucide-react';
import {
  horasPorColaborador, horasPorRubro, kpisHoras, rentabilidadPorEncargo, utilizacionPorEquipo, horasDisponiblesTotales,
} from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import { mock } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function HorasProductividadVista({ subId }: VistaProps) {
  const hrs = kpisHoras();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Presupuestadas', valor: fmt(hrs.presupuestadas), icono: <Clock size={20} /> },
      { etiqueta: 'Registradas', valor: fmt(hrs.registradas) },
      { etiqueta: 'Desviación', valor: `${hrs.desviacionPct >= 0 ? '+' : ''}${hrs.desviacionPct.toFixed(1)}%`, icono: <GaugeIcon size={20} /> },
      { etiqueta: 'Horas de retrabajo', valor: fmt(Math.round(hrs.horasRetrabajo)), icono: <Repeat size={20} /> },
    ]} />
  );

  if (subId === 'por-cliente') {
    const acc: Record<string, number> = {};
    mock.rubros.forEach(r => {
      const encargo = mock.encargos.find(e => e.id === r.encargoId);
      const cliente = encargo ? mock.clientes.find(c => c.id === encargo.clienteId)?.nombre : undefined;
      if (cliente) acc[cliente] = (acc[cliente] ?? 0) + r.horasRegistradas;
    });
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Horas registradas por cliente"><BarChart data={Object.entries(acc).map(([label, v]) => ({ label, valores: [v] }))} formato={v => `${v}`} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'por-rubro') {
    const datos = horasPorRubro();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Presupuestadas vs. registradas por rubro"><BarChart series={['Presupuestadas', 'Registradas']} data={datos.map(d => ({ label: d.rubro, valores: [d.presupuestadas, d.registradas] }))} formato={v => `${v}`} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'por-colaborador') {
    const datos = horasPorColaborador();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Horas por colaborador" flush>
            <DataTable keyOf={d => d.colaborador} filas={datos} columnas={[
              { titulo: 'Colaborador', render: d => <b>{d.colaborador}</b> },
              { titulo: 'Horas registradas', derecha: true, render: d => fmt(d.horas) },
              { titulo: 'Disponibles/semana', derecha: true, render: d => fmt(d.disponibles) },
              { titulo: 'Utilización', derecha: true, render: d => `${d.pctUtilizacion.toFixed(0)}%` },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'por-equipo') {
    const datos = utilizacionPorEquipo();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Utilización por equipo" flush>
            <DataTable keyOf={d => d.equipo} filas={datos} columnas={[
              { titulo: 'Equipo', render: d => <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Users size={14} /><b>{d.equipo}</b></div> },
              { titulo: 'Miembros', derecha: true, render: d => fmt(d.miembros) },
              { titulo: 'Utilización promedio', derecha: true, render: d => `${d.utilizacionProm.toFixed(0)}%` },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'desviaciones') {
    const datos = [...horasPorRubro()].sort((a, b) => Math.abs(b.desviacionPct) - Math.abs(a.desviacionPct));
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Desviaciones de horas por rubro" flush>
            <DataTable keyOf={d => d.rubro} filas={datos} columnas={[
              { titulo: 'Rubro', render: d => <b>{d.rubro}</b> },
              { titulo: 'Presupuestadas', derecha: true, render: d => fmt(d.presupuestadas) },
              { titulo: 'Registradas', derecha: true, render: d => fmt(d.registradas) },
              { titulo: 'Desviación', derecha: true, render: d => `${d.desviacionPct >= 0 ? '+' : ''}${d.desviacionPct.toFixed(1)}%` },
              { titulo: 'Semáforo', render: d => <Etiqueta tono={tonoNivel(d.semaforo)}>{LABEL_SEMAFORO[d.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'cargas-trabajo') {
    const datos = horasPorColaborador();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Utilización por colaborador"><BarChart data={datos.map(d => ({ label: d.colaborador, valores: [d.pctUtilizacion] }))} formato={v => `${v.toFixed(0)}%`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Carga de trabajo" flush>
            <DataTable keyOf={d => d.colaborador} filas={datos} columnas={[
              { titulo: 'Colaborador', render: d => <b>{d.colaborador}</b> },
              { titulo: 'Utilización', derecha: true, render: d => `${d.pctUtilizacion.toFixed(0)}%` },
              { titulo: 'Semáforo', render: d => <Etiqueta tono={tonoNivel(d.semaforo)}>{LABEL_SEMAFORO[d.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        <p className="insights"><span>Horas disponibles del equipo (semana): <b>{fmt(horasDisponiblesTotales())}</b></span></p>
      </>
    );
  }

  if (subId === 'rentabilidad-encargo') {
    const filas = rentabilidadPorEncargo();
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="info">Rentabilidad por encargo = honorarios netos atribuibles − costos variables directamente atribuibles. Todavía no hay costos ni honorarios autorizados por la firma — no se calcula con datos inventados.</Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Rentabilidad por encargo" flush>
            <DataTable keyOf={f => f.encargo} filas={filas} columnas={[
              { titulo: 'Encargo', render: f => <b>{f.encargo}</b> },
              { titulo: 'Cliente', render: f => f.cliente },
              { titulo: 'Margen de contribución', render: () => <Etiqueta tono="pend">pend</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // presupuestadas vs registradas (por defecto)
  const datos = horasPorRubro();
  return (
    <>
      {cabecera}
      <BentoItem size="full"><Card titulo="Presupuestadas vs. registradas"><BarChart series={['Presupuestadas', 'Registradas']} data={datos.map(d => ({ label: d.rubro, valores: [d.presupuestadas, d.registradas] }))} formato={v => `${v}`} /></Card></BentoItem>
    </>
  );
}
