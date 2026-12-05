import { AlertTriangle, Boxes, TrendingDown } from 'lucide-react';
import { alertasDeMargen, analisisPorTipoProyecto, catalogoMaterialesConSemaforo, costosOperativosIndirectos, margenCotizadoVsReal, presupuestadoVsReal, reglasDeMerma } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function CostosVista({ subId }: VistaProps) {
  const materiales = catalogoMaterialesConSemaforo();
  const margenes = margenCotizadoVsReal();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Materiales en catálogo', valor: fmt(materiales.length), icono: <Boxes size={20} /> },
      { etiqueta: 'Vigencias en riesgo', valor: fmt(materiales.filter(m => m.semaforo !== 'verde').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Proyectos con margen en riesgo', valor: fmt(alertasDeMargen().length), icono: <TrendingDown size={20} /> },
      { etiqueta: 'Proyectos analizados', valor: fmt(margenes.length) },
    ]} />
  );

  if (subId === 'reglas-merma') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Reglas de merma y desperdicio" flush>
          <DataTable keyOf={m => m.id} filas={reglasDeMerma()} columnas={[
            { titulo: 'Proyecto', render: m => m.proyectoId },
            { titulo: 'Material', render: m => <b>{m.material}</b> },
            { titulo: 'Cantidad de merma', derecha: true, render: m => fmt(m.cantidadMerma) },
            { titulo: '% de merma', derecha: true, render: m => `${m.porcentaje}%` },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'historial-variaciones') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">El historial de variaciones de costo de materiales se consolida conforme se actualicen las vigencias en el catálogo.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Materiales con vigencia próxima a vencer" flush>
          <DataTable keyOf={m => m.id} vacio="Sin vigencias próximas a vencer." filas={materiales.filter(m => m.semaforo !== 'verde')} columnas={[
            { titulo: 'Material', render: m => <b>{m.nombre}</b> },
            { titulo: 'Costo vigente', derecha: true, render: m => fmtMXNCorto(m.costoVigente) },
            { titulo: 'Vigencia', render: m => m.fechaVigencia },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'presupuestado-real') {
    const comparativo = presupuestadoVsReal();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Presupuestado vs real"><BarChart data={comparativo.map(c => ({ label: c.proyectoId, valores: [c.presupuestado, c.real] }))} series={['Presupuestado', 'Real']} formato={fmtMXNCorto} /></Card></BentoItem>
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

  if (subId === 'costos-operativos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Costos operativos e indirectos" flush>
          <DataTable keyOf={c => c.id} filas={costosOperativosIndirectos()} columnas={[
            { titulo: 'Proyecto', render: c => c.proyectoId },
            { titulo: 'Tipo', render: c => c.tipo },
            { titulo: 'Monto', derecha: true, render: c => fmtMXNCorto(c.monto) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'margen-cotizado-real') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Margen cotizado vs real" flush>
          <DataTable keyOf={m => m.proyectoId} filas={margenes} columnas={[
            { titulo: 'Cliente', render: m => <b>{m.cliente}</b> },
            { titulo: 'Margen previsto', derecha: true, render: m => `${m.margenPrevistoPct}%` },
            { titulo: 'Margen real', derecha: true, render: m => `${m.margenRealPct.toFixed(1)}%` },
            { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{m.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alertas-margen') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Alertas de margen" flush>
          <DataTable keyOf={m => m.proyectoId} vacio="Sin alertas de margen." filas={alertasDeMargen()} columnas={[
            { titulo: 'Cliente', render: m => <b>{m.cliente}</b> },
            { titulo: 'Margen real', derecha: true, render: m => `${m.margenRealPct.toFixed(1)}%` },
            { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{m.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'analisis-tipo-proyecto') return (
    <>
      {cabecera}
      <BentoItem size="full"><Card titulo="Análisis por tipo de báscula"><BarChart data={analisisPorTipoProyecto().map(a => ({ label: a.tipoBascula, valores: [a.margen] }))} formato={fmtMXNCorto} /></Card></BentoItem>
    </>
  );

  // catálogo de materiales y costos vigentes (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Catálogo de materiales y costos vigentes" flush>
          <DataTable keyOf={m => m.id} filas={materiales} columnas={[
            { titulo: 'Material', render: m => <b>{m.nombre}</b> },
            { titulo: 'Unidad', render: m => m.unidad },
            { titulo: 'Costo vigente', derecha: true, render: m => fmtMXNCorto(m.costoVigente) },
            { titulo: 'Crítico', render: m => <Etiqueta tono={m.critico ? 'alerta' : 'ok'}>{m.critico ? 'Sí' : 'No'}</Etiqueta> },
            { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{LABEL_SEMAFORO[m.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
