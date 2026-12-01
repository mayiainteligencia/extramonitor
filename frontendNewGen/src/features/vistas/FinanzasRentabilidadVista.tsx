import { BadgeDollarSign, PiggyBank, TrendingDown, TrendingUp } from 'lucide-react';
import { capitalComprometido, costoPorModelo, desviacionesCosto, kpisRentabilidad, ventasPorCanal, ventasPorModelo } from '../../application/planeacion/consultas';
import { fmtMXN, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart } from '../../ui/charts/charts';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function FinanzasRentabilidadVista({ subId }: VistaProps) {
  const rent = kpisRentabilidad();
  const costos = costoPorModelo();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Ventas netas', valor: fmtMXNCorto(rent.ventasNetas), icono: <BadgeDollarSign size={20} /> },
      { etiqueta: 'Costos variables', valor: fmtMXNCorto(rent.costosVariables) },
      { etiqueta: 'Margen de contribución', valor: fmtMXNCorto(rent.margenContribucion), icono: <TrendingUp size={20} /> },
      { etiqueta: 'Margen %', valor: `${rent.margenPct.toFixed(1)}%` },
    ]} />
  );

  if (subId === 'margenes') return (
    <>
      {cabecera}
      <BentoItem size="full"><Card titulo="Margen por modelo (%)"><BarChart data={costos.map(c => ({ label: c.modelo, valores: [c.margenPct] }))} formato={v => `${v.toFixed(0)}%`} /></Card></BentoItem>
    </>
  );

  if (subId === 'precios') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Precios y costos por modelo" flush>
          <DataTable keyOf={c => c.modelo} filas={costos} columnas={[
            { titulo: 'Modelo', render: c => <b>{c.modelo}</b> },
            { titulo: 'Costo total', derecha: true, render: c => fmtMXN(c.costoMaterial + c.costoManoObra + c.costoEmpaque) },
            { titulo: 'Precio de venta', derecha: true, render: c => fmtMXN(c.precioVenta) },
            { titulo: 'Margen', derecha: true, render: c => fmtMXN(c.margen) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'desviaciones') {
    const desv = desviacionesCosto();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Desviaciones de margen vs. objetivo (35%)" flush>
            <DataTable keyOf={d => d.modelo} filas={desv} columnas={[
              { titulo: 'Modelo', render: d => <b>{d.modelo}</b> },
              { titulo: 'Margen %', derecha: true, render: d => `${d.margenPct.toFixed(1)}%` },
              { titulo: 'Desviación', derecha: true, render: d => (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  {d.desviacionPct >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}{d.desviacionPct.toFixed(1)} pts
                </span>
              ) },
              { titulo: 'Semáforo', render: d => <Etiqueta tono={tonoNivel(d.semaforo)}>{LABEL_SEMAFORO[d.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'resultados-modelo-canal') {
    const modelos = ventasPorModelo();
    const canales = ventasPorCanal();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Resultados por modelo" flush>
          <DataTable keyOf={m => m.modelo} filas={modelos} columnas={[
            { titulo: 'Modelo', render: m => <b>{m.modelo}</b> }, { titulo: 'Unidades', derecha: true, render: m => String(m.unidades) }, { titulo: 'Ingreso', derecha: true, render: m => fmtMXNCorto(m.ingreso) },
          ]} />
        </Card></BentoItem>
        <BentoItem size="lg"><Card titulo="Resultados por canal" flush>
          <DataTable keyOf={c => c.canal} filas={canales} columnas={[
            { titulo: 'Canal', render: c => <b>{c.canal}</b> }, { titulo: 'Unidades', derecha: true, render: c => String(c.unidades) }, { titulo: 'Ingreso', derecha: true, render: c => fmtMXNCorto(c.ingreso) },
          ]} />
        </Card></BentoItem>
      </>
    );
  }

  if (subId === 'capital-trabajo') {
    const capital = capitalComprometido();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Capital de trabajo comprometido en inventario" derecha={<PiggyBank size={16} color="var(--accent)" />}>
            <DataTable keyOf={k => k} filas={['Materia prima', 'Producto terminado', 'Total']} columnas={[
              { titulo: 'Concepto', render: k => <b>{k}</b> },
              { titulo: 'Monto', derecha: true, render: k => fmtMXNCorto(k === 'Materia prima' ? capital.materiaPrima : k === 'Producto terminado' ? capital.productoTerminado : capital.total) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // costos por modelo (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Costos por modelo" flush>
          <DataTable keyOf={c => c.modelo} filas={costos} columnas={[
            { titulo: 'Modelo', render: c => <b>{c.modelo}</b> },
            { titulo: 'Material', derecha: true, render: c => fmtMXN(c.costoMaterial) },
            { titulo: 'Mano de obra', derecha: true, render: c => fmtMXN(c.costoManoObra) },
            { titulo: 'Empaque/logística', derecha: true, render: c => fmtMXN(c.costoEmpaque) },
            { titulo: 'Precio', derecha: true, render: c => fmtMXN(c.precioVenta) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
