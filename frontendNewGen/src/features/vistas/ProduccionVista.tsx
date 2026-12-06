import { AlertTriangle, Clock, Factory } from 'lucide-react';
import { avancePlaneadoVsReal, cambiosNoProgramadosSerie, horasExtraSerie, incidenciasConDetalle, tiemposYDesviaciones, utilizacionPorMaquina } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart, LineChart } from '../../ui/charts/charts';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function ProduccionVista({ subId }: VistaProps) {
  const o = useOverrides();
  const avance = avancePlaneadoVsReal(o);
  const incidencias = incidenciasConDetalle();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Órdenes en proceso', valor: fmt(avance.filter(x => x.estado === 'En producción').length), icono: <Factory size={20} /> },
      { etiqueta: 'Entregadas', valor: fmt(avance.filter(x => x.estado === 'Entregada').length) },
      { etiqueta: 'Incidencias sin resolver', valor: fmt(incidencias.filter(i => !i.resuelta).length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Horas extra (mes)', valor: fmt(horasExtraSerie().at(-1)?.horasExtra ?? 0), icono: <Clock size={20} /> },
    ]} />
  );

  if (subId === 'tiempos-desviaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Tiempos y desviaciones" flush>
          <DataTable keyOf={x => x.id} filas={tiemposYDesviaciones(o)} columnas={[
            { titulo: 'Cliente', render: x => <b>{x.cliente}</b> },
            { titulo: 'Días planeados', derecha: true, render: x => fmt(x.diasPlan) },
            { titulo: 'Días reales', derecha: true, render: x => x.diasReal !== null ? fmt(x.diasReal) : '—' },
            { titulo: 'Desviación', derecha: true, render: x => x.desviacionDias !== null ? `${x.desviacionDias >= 0 ? '+' : ''}${x.desviacionDias} días` : '—' },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'utilizacion-maquina') return (
    <>
      {cabecera}
      <BentoItem size="full"><Card titulo="Utilización por máquina"><BarChart data={utilizacionPorMaquina().map(m => ({ label: m.nombre, valores: [m.utilizacionPct] }))} formato={v => `${v.toFixed(0)}%`} /></Card></BentoItem>
    </>
  );

  if (subId === 'horas-extra') {
    const serie = horasExtraSerie();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Horas extra (mensual)"><LineChart labels={serie.map(s => s.mes.slice(5))} series={[{ nombre: 'Horas extra', valores: serie.map(s => s.horasExtra) }]} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'cambios-no-programados') {
    const serie = cambiosNoProgramadosSerie();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Cambios no programados (mensual)"><LineChart labels={serie.map(s => s.mes.slice(5))} series={[{ nombre: 'Cambios', valores: serie.map(s => s.cambios) }]} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'incidencias') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Incidencias" flush>
          <DataTable keyOf={i => i.id} filas={incidencias} columnas={[
            { titulo: 'Máquina', render: i => <b>{i.maquina}</b> },
            { titulo: 'Tipo', render: i => i.tipo },
            { titulo: 'Descripción', render: i => i.descripcion },
            { titulo: 'Estatus', render: i => <Etiqueta tono={i.resuelta ? 'ok' : 'alerta'}>{i.resuelta ? 'Resuelta' : 'Pendiente'}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // avance planeado vs real (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Avance planeado vs real" flush>
          <DataTable keyOf={x => x.id} filas={avance} columnas={[
            { titulo: 'Cliente', render: x => <b>{x.cliente}</b> },
            { titulo: 'Pieza', render: x => x.pieza },
            { titulo: 'Entrega estimada', render: x => x.fechaEntregaEstimada },
            { titulo: 'Entrega real', render: x => x.fechaEntregaReal ?? '—' },
            { titulo: 'Semáforo', render: x => <Etiqueta tono={tonoNivel(x.semaforo)}>{x.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
