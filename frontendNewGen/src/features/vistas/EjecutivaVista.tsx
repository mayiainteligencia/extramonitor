import { AlertTriangle, BadgeDollarSign, Gauge as GaugeIcon, TrendingUp } from 'lucide-react';
import { alertasEjecutivo, cumplimientoSerie, indicadoresRectores, tableroKpis } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Gauge, LineChart } from '../../ui/charts/charts';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function EjecutivaVista({ subId }: VistaProps) {
  const o = useOverrides();
  const k = tableroKpis(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Cumplimiento del plan', valor: `${k.cumplimientoPlan.toFixed(1)}%`, icono: <GaugeIcon size={20} /> },
      { etiqueta: 'Costo por unidad conforme', valor: fmtMXNCorto(k.costoUnidadConforme) },
      { etiqueta: 'Scrap', valor: `${k.scrapPct.toFixed(1)}%`, icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Entregas a tiempo', valor: `${k.entregasATiempoPct.toFixed(0)}%`, icono: <TrendingUp size={20} /> },
    ]} />
  );

  if (subId === 'indicadores-rectores') {
    const rectores = indicadoresRectores(o);
    return (
      <>
        <Kpis items={rectores.map(r => ({ etiqueta: r.etiqueta, valor: Number.isInteger(r.valor) ? fmt(r.valor) : `${r.valor.toFixed(1)}%`, sub: r.destacado ? 'Indicador rector principal' : undefined }))} />
      </>
    );
  }

  if (subId === 'cumplimiento') {
    const serie = cumplimientoSerie();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Cumplimiento del plan (mensual)"><LineChart labels={serie.map(s => s.mes.slice(5))} series={[{ nombre: 'Cumplimiento %', valores: serie.map(s => s.cumplimientoPct) }]} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'alertas') {
    const { ordenesRiesgo, faltantes, scrapAlto } = alertasEjecutivo(o);
    return (
      <>
        {cabecera}
        <BentoItem size="lg">
          <Card titulo="Órdenes con fecha en riesgo" flush>
            <DataTable keyOf={x => x.id} vacio="Sin órdenes en riesgo." filas={ordenesRiesgo.slice(0, 10)} columnas={[
              { titulo: 'Cliente', render: x => <b>{x.cliente}</b> },
              { titulo: 'Pieza', render: x => x.pieza },
              { titulo: 'Semáforo', render: x => <Etiqueta tono={tonoNivel(x.semaforo)}>{x.semaforo}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Faltantes anticipados de materiales" flush>
            <DataTable keyOf={m => m.id} vacio="Sin faltantes anticipados." filas={faltantes.slice(0, 10)} columnas={[
              { titulo: 'Material', render: m => <b>{m.nombre}</b> },
              { titulo: 'Faltante', derecha: true, render: m => fmt(m.faltanteProyectado) },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Lotes con scrap por encima del objetivo" flush>
            <DataTable keyOf={l => l.id} vacio="Sin lotes en alerta." filas={scrapAlto.slice(0, 10)} columnas={[
              { titulo: 'Pieza', render: l => <b>{l.pieza}</b> },
              { titulo: 'Rechazados', derecha: true, render: l => fmt(l.rechazados) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // tablero ejecutivo (por defecto) — los 10 KPIs
  return (
    <>
      {cabecera}
      <Kpis items={[
        { etiqueta: 'Cambios no programados', valor: fmt(k.cambiosNoProgramados) },
        { etiqueta: 'Horas extra (mes)', valor: fmt(k.horasExtra) },
        { etiqueta: 'Utilización de capacidad', valor: `${k.utilizacionCapacidad.toFixed(1)}%` },
        { etiqueta: 'Compras urgentes', valor: fmt(k.comprasUrgentes), icono: <BadgeDollarSign size={20} /> },
      ]} />
      <Kpis items={[
        { etiqueta: 'Inventario (días)', valor: fmt(k.inventarioDias) },
        { etiqueta: 'Margen por producto', valor: `${k.margenPorProducto.toFixed(1)}%` },
      ]} />
      <BentoItem size="sm"><Card titulo="Cumplimiento del plan"><Gauge valor={k.cumplimientoPlan} etiqueta="Cumplimiento" /></Card></BentoItem>
    </>
  );
}
