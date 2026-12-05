import { AlertTriangle, BadgeDollarSign, TrendingUp } from 'lucide-react';
import { alertasDeVariaciones, costosPorProyectoConDetalle, desviacionesConSemaforo, margenPorLineaNegocio, presupuestoVsReal } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart } from '../../ui/charts/charts';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function FinanzasVista({ subId }: VistaProps) {
  const margenes = margenPorLineaNegocio();
  const variaciones = alertasDeVariaciones();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Margen promedio', valor: `${(margenes.reduce((s, m) => s + m.margenPct, 0) / Math.max(margenes.length, 1)).toFixed(1)}%`, icono: <TrendingUp size={20} /> },
      { etiqueta: 'Líneas de negocio', valor: fmt(margenes.length) },
      { etiqueta: 'Variaciones relevantes', valor: fmt(variaciones.length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Costos registrados', valor: fmt(costosPorProyectoConDetalle().length), icono: <BadgeDollarSign size={20} /> },
    ]} />
  );

  if (subId === 'presupuesto-real') {
    const comparativo = presupuestoVsReal();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Presupuesto vs real"><BarChart data={comparativo.map(c => ({ label: c.proyectoId, valores: [c.presupuestado, c.real] }))} series={['Presupuestado', 'Real']} formato={fmtMXNCorto} /></Card></BentoItem>
        <BentoItem size="full">
          <Card titulo="Detalle por proyecto" flush>
            <DataTable keyOf={c => c.proyectoId} filas={comparativo} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
              { titulo: 'Presupuestado', derecha: true, render: c => fmtMXNCorto(c.presupuestado) },
              { titulo: 'Real', derecha: true, render: c => fmtMXNCorto(c.real) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'desviaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Desviaciones" flush>
          <DataTable keyOf={c => c.id} filas={desviacionesConSemaforo()} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Tipo', render: c => c.tipo },
            { titulo: 'Presupuestado', derecha: true, render: c => fmtMXNCorto(c.presupuestado) },
            { titulo: 'Real', derecha: true, render: c => fmtMXNCorto(c.real) },
            { titulo: 'Semáforo', render: c => <Etiqueta tono={tonoNivel(c.semaforo)}>{c.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'margen-linea-negocio') return (
    <>
      {cabecera}
      <BentoItem size="full"><Card titulo="Margen por línea de negocio"><BarChart data={margenes.map(m => ({ label: m.lineaNegocio, valores: [m.margen] }))} formato={fmtMXNCorto} /></Card></BentoItem>
      <BentoItem size="full">
        <Card titulo="Detalle" flush>
          <DataTable keyOf={m => m.lineaNegocio} filas={margenes} columnas={[
            { titulo: 'Línea de negocio', render: m => <b>{m.lineaNegocio}</b> },
            { titulo: 'Margen', derecha: true, render: m => fmtMXNCorto(m.margen) },
            { titulo: 'Margen %', derecha: true, render: m => `${m.margenPct.toFixed(1)}%` },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alertas-variaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Alertas de variaciones relevantes" flush>
          <DataTable keyOf={c => c.id} vacio="Sin variaciones relevantes." filas={variaciones} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Tipo', render: c => c.tipo },
            { titulo: 'Desviación', derecha: true, render: c => `${c.desviacionPct.toFixed(1)}%` },
            { titulo: 'Semáforo', render: c => <Etiqueta tono={tonoNivel(c.semaforo)}>{c.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // costos por proyecto (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Costos por proyecto" flush>
          <DataTable keyOf={c => c.id} filas={costosPorProyectoConDetalle()} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Tipo', render: c => c.tipo },
            { titulo: 'Presupuestado', derecha: true, render: c => fmtMXNCorto(c.presupuestado) },
            { titulo: 'Real', derecha: true, render: c => fmtMXNCorto(c.real) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
