import { AlertTriangle, BadgeDollarSign, TrendingUp } from 'lucide-react';
import { alertasDeVariacionesCostos, costoPorUnidadConformeSerie, costosPorTipo, escenariosDeInversion, flujoYCapitalDeTrabajo, presupuestoVsRealGeneral, rentabilidadPorProductoOPedido } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { semaforoDesviacion } from '../../domain/planeacion/metricas';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart, LineChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function CostosVista({ subId }: VistaProps) {
  const rentabilidad = rentabilidadPorProductoOPedido();
  const variaciones = alertasDeVariacionesCostos();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Margen promedio', valor: `${(rentabilidad.reduce((s, m) => s + m.margenPct, 0) / Math.max(rentabilidad.length, 1)).toFixed(1)}%`, icono: <TrendingUp size={20} /> },
      { etiqueta: 'Piezas con margen calculado', valor: fmt(rentabilidad.length) },
      { etiqueta: 'Variaciones relevantes', valor: fmt(variaciones.length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Cobranza promedio', valor: '60 días', icono: <BadgeDollarSign size={20} /> },
    ]} />
  );

  const tablaCostos = (tipo: string, titulo: string) => (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo={titulo} flush>
          <DataTable keyOf={c => c.id} filas={costosPorTipo(tipo)} columnas={[
            { titulo: 'Orden', render: c => <b>{c.orden}</b> },
            { titulo: 'Presupuestado', derecha: true, render: c => fmtMXNCorto(c.presupuestado) },
            { titulo: 'Real', derecha: true, render: c => fmtMXNCorto(c.real) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'costos-materiales') return tablaCostos('Materiales', 'Costos de materiales');
  if (subId === 'mano-obra') return tablaCostos('Mano de obra', 'Mano de obra');
  if (subId === 'costos-operacion') return tablaCostos('Operación', 'Costos de operación');
  if (subId === 'costos-extraordinarios') return tablaCostos('Extraordinario', 'Costos extraordinarios');

  if (subId === 'presupuesto-real') {
    const comparativo = presupuestoVsRealGeneral();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Presupuesto vs real por orden"><BarChart data={comparativo.slice(0, 12).map(c => ({ label: c.ordenId, valores: [c.presupuestado, c.real] }))} series={['Presupuestado', 'Real']} formato={fmtMXNCorto} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'rentabilidad-producto') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Rentabilidad por producto" flush>
          <DataTable keyOf={m => m.pieza} filas={rentabilidad} columnas={[
            { titulo: 'Pieza', render: m => <b>{m.pieza}</b> },
            { titulo: 'Margen', derecha: true, render: m => fmtMXNCorto(m.margen) },
            { titulo: 'Margen %', derecha: true, render: m => `${m.margenPct.toFixed(1)}%` },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'costo-unidad-conforme') {
    const serie = costoPorUnidadConformeSerie();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Margen mensual"><LineChart labels={serie.map(s => s.mes.slice(5))} series={[{ nombre: 'Margen %', valores: serie.map(s => s.margenPct) }]} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'flujo-capital') {
    const { cobranzaPromedioDias, inventarioDiasPromedio } = flujoYCapitalDeTrabajo();
    return (
      <Kpis items={[
        { etiqueta: 'Cobranza promedio', valor: `${fmt(cobranzaPromedioDias)} días` },
        { etiqueta: 'Inventario promedio', valor: `${inventarioDiasPromedio.toFixed(0)} días` },
      ]} />
    );
  }

  if (subId === 'escenarios-inversion') {
    const inversiones = escenariosDeInversion();
    return (
      <>
        {cabecera}
        <BentoItem size="strip"><Aviso tipo="info">Comparación de escenarios de inversión, no beneficios ya logrados — no hay línea base de cuarto limpio en operación. La decisión es de Dirección General.</Aviso></BentoItem>
        <BentoItem size="full">
          <Card titulo="Escenarios de inversión — cuarto limpio" flush>
            <DataTable keyOf={i => i.id} filas={inversiones} columnas={[
              { titulo: 'Escenario', render: i => <b>{i.nombre}</b> },
              { titulo: 'Inversión inicial', derecha: true, render: i => fmtMXNCorto(i.inversionInicial) },
              { titulo: 'Adecuación', derecha: true, render: i => fmtMXNCorto(i.adecuacion) },
              { titulo: 'Capacidad adicional', derecha: true, render: i => `${i.capacidadAdicionalPct}%` },
              { titulo: 'Margen esperado', derecha: true, render: i => `${i.margenEsperadoPct}%` },
              { titulo: 'Recuperación', derecha: true, render: i => `${i.periodoRecuperacionMeses} meses` },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // presupuesto vs real por orden (por defecto)
  const comparativo = presupuestoVsRealGeneral();
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Presupuesto vs real por orden" flush>
          <DataTable keyOf={c => c.ordenId} filas={comparativo} columnas={[
            { titulo: 'Orden', render: c => <b>{c.ordenId}</b> },
            { titulo: 'Presupuestado', derecha: true, render: c => fmtMXNCorto(c.presupuestado) },
            { titulo: 'Real', derecha: true, render: c => fmtMXNCorto(c.real) },
            { titulo: 'Semáforo', render: c => <Etiqueta tono={tonoNivel(semaforoDesviacion(c.desviacionPct))}>{c.desviacionPct.toFixed(1)}%</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
