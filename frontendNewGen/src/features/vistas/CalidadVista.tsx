import { AlertTriangle, CheckCircle2, Scale } from 'lucide-react';
import { alertasDesviacionesCalidad, analisisPorProductoProceso, causasDeScrapPareto, comparacionPeriodosScrap, conformesRechazados, recomendacionesSupervisadasCalidad } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { LineChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

export function CalidadVista({ subId }: VistaProps) {
  const lotes = conformesRechazados();
  const producidas = lotes.reduce((s, l) => s + l.cantidadProducida, 0);
  const rechazadas = lotes.reduce((s, l) => s + l.rechazados, 0);
  const scrapPct = producidas > 0 ? (rechazadas / producidas) * 100 : 0;

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Scrap general', valor: `${scrapPct.toFixed(1)}%`, icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Unidades conformes', valor: fmt(producidas - rechazadas), icono: <CheckCircle2 size={20} /> },
      { etiqueta: 'Lotes en alerta', valor: fmt(alertasDesviacionesCalidad().length) },
      { etiqueta: 'Causas registradas', valor: fmt(causasDeScrapPareto().length) },
    ]} />
  );

  if (subId === 'causas') {
    const pareto = causasDeScrapPareto();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Registro de causas (Pareto)" flush>
            <DataTable keyOf={c => c.causa} filas={pareto} columnas={[
              { titulo: 'Causa', render: c => <b>{c.causa}</b> },
              { titulo: 'Cantidad', derecha: true, render: c => fmt(c.cantidad) },
              { titulo: '% acumulado', derecha: true, render: c => `${c.pctAcumulado.toFixed(1)}%` },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'analisis-producto-proceso') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Análisis por producto y proceso" flush>
          <DataTable keyOf={a => a.pieza} filas={analisisPorProductoProceso()} columnas={[
            { titulo: 'Pieza', render: a => <b>{a.pieza}</b> },
            { titulo: 'Producida', derecha: true, render: a => fmt(a.producida) },
            { titulo: 'Rechazada', derecha: true, render: a => fmt(a.rechazada) },
            { titulo: 'Scrap', derecha: true, render: a => `${a.scrapPct.toFixed(1)}%` },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'comparacion-periodos') {
    const serie = comparacionPeriodosScrap();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Scrap mensual"><LineChart labels={serie.map(s => s.mes.slice(5))} series={[{ nombre: 'Scrap %', valores: serie.map(s => s.scrapPct) }]} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'alertas-desviaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Alertas de desviaciones" flush>
          <DataTable keyOf={l => l.id} vacio="Sin lotes en alerta." filas={alertasDesviacionesCalidad()} columnas={[
            { titulo: 'Pieza', render: l => <b>{l.pieza}</b> },
            { titulo: 'Scrap', derecha: true, render: l => `${l.scrapPct.toFixed(1)}%` },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'recomendaciones-supervisadas') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="alerta">Recomendaciones automáticas sujetas a revisión de Calidad — la IA no cambia parámetros de proceso por su cuenta.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Recomendaciones supervisadas" flush>
          <DataTable keyOf={r => r.pieza} vacio="Sin recomendaciones activas." filas={recomendacionesSupervisadasCalidad()} columnas={[
            { titulo: 'Pieza', render: r => <b>{r.pieza}</b> },
            { titulo: 'Recomendación', render: r => r.recomendacion },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'inspeccion-visual') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="info"><Scale size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Capacidad de fase posterior — no implementada todavía.</Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Inspección visual por visión computacional">
          <p className="insights"><span>Inspección automática de defectos visuales por cámara. <Etiqueta tono="pend">pend</Etiqueta></span></p>
        </Card>
      </BentoItem>
    </>
  );

  // unidades conformes y rechazadas (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Unidades conformes y rechazadas" flush>
          <DataTable keyOf={l => l.id} filas={lotes} columnas={[
            { titulo: 'Pieza', render: l => <b>{l.pieza}</b> },
            { titulo: 'Producida', derecha: true, render: l => fmt(l.cantidadProducida) },
            { titulo: 'Conformes', derecha: true, render: l => fmt(l.conformes) },
            { titulo: 'Rechazados', derecha: true, render: l => fmt(l.rechazados) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
