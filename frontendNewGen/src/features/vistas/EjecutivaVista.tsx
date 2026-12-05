import { Briefcase, Globe2, TrendingUp } from 'lucide-react';
import { alertasEjecutivo, cotizacionesResumenEjecutivo, indicadorRector, mercadoMxUsResumen, pipelineResumen, proyectosActivosResumen, rentabilidadResumenEjecutivo, serviciosPosterioresResumen } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { LineChart } from '../../ui/charts/charts';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function EjecutivaVista({ subId }: VistaProps) {
  const o = useOverrides();
  const { enProceso, autorizadas, ganadas } = cotizacionesResumenEjecutivo(o);
  const proyectosActivos = proyectosActivosResumen(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Cotizaciones en proceso', valor: fmt(enProceso), icono: <Briefcase size={20} /> },
      { etiqueta: 'Proyectos activos', valor: fmt(proyectosActivos.length) },
      { etiqueta: 'Cotizaciones ganadas', valor: fmt(ganadas), icono: <TrendingUp size={20} /> },
      { etiqueta: 'Mercado México / EE. UU.', valor: `${mercadoMxUsResumen(o).mx} / ${mercadoMxUsResumen(o).us}`, icono: <Globe2 size={20} /> },
    ]} />
  );

  if (subId === 'indicadores-rectores') {
    const { pctAlDia, conversion, margenPromedio } = indicadorRector(o);
    return (
      <Kpis items={[
        { etiqueta: '% oportunidades con seguimiento al día', valor: `${pctAlDia.toFixed(0)}%` },
        { etiqueta: 'Conversión a proyectos', valor: `${conversion.toFixed(0)}%` },
        { etiqueta: 'Margen por proyecto', valor: `${margenPromedio.toFixed(1)}%` },
      ]} />
    );
  }

  if (subId === 'pipeline') {
    const serie = pipelineResumen();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Pipeline mensual"><LineChart labels={serie.map(s => s.mes.slice(5))} series={[{ nombre: 'Pipeline', valores: serie.map(s => s.pipeline) }]} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'cotizaciones') return (
    <Kpis items={[
      { etiqueta: 'En proceso', valor: fmt(enProceso) },
      { etiqueta: 'Autorizadas', valor: fmt(autorizadas) },
      { etiqueta: 'Ganadas', valor: fmt(ganadas) },
    ]} />
  );

  if (subId === 'proyectos-activos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Proyectos activos" flush>
          <DataTable keyOf={p => p.id} filas={proyectosActivos} columnas={[
            { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
            { titulo: 'Línea de negocio', render: p => p.lineaNegocio },
            { titulo: 'Estado', render: p => <Etiqueta tono="pend">{p.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'rentabilidad') {
    const { margenPromedio } = rentabilidadResumenEjecutivo();
    return <Kpis items={[{ etiqueta: 'Margen promedio por línea de negocio', valor: `${margenPromedio.toFixed(1)}%` }]} />;
  }

  if (subId === 'servicios-posteriores') {
    const { programados, enProceso: sp, realizados } = serviciosPosterioresResumen();
    return (
      <Kpis items={[
        { etiqueta: 'Programados', valor: fmt(programados) },
        { etiqueta: 'En proceso', valor: fmt(sp) },
        { etiqueta: 'Realizados', valor: fmt(realizados) },
      ]} />
    );
  }

  if (subId === 'mercado-mx-us') {
    const { mx, us } = mercadoMxUsResumen(o);
    return <Kpis items={[{ etiqueta: 'Oportunidades México', valor: fmt(mx) }, { etiqueta: 'Oportunidades Estados Unidos', valor: fmt(us) }]} />;
  }

  if (subId === 'alertas') {
    const { seguimientoRiesgo, proyectosRiesgo } = alertasEjecutivo(o);
    return (
      <>
        {cabecera}
        <BentoItem size="lg">
          <Card titulo="Oportunidades sin seguimiento al día" flush>
            <DataTable keyOf={s => s.id} vacio="Sin oportunidades en riesgo." filas={seguimientoRiesgo} columnas={[
              { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
              { titulo: 'Semáforo', render: s => <Etiqueta tono={tonoNivel(s.semaforo)}>{s.semaforo}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Proyectos con fecha en riesgo" flush>
            <DataTable keyOf={p => p.id} vacio="Sin proyectos en riesgo." filas={proyectosRiesgo} columnas={[
              { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
              { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{p.semaforo}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // resumen (por defecto)
  const { seguimientoRiesgo } = alertasEjecutivo(o);
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Oportunidades que requieren atención" flush>
          <DataTable keyOf={s => s.id} vacio="Sin oportunidades en riesgo." filas={seguimientoRiesgo.slice(0, 10)} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Etapa', render: s => s.etapa },
            { titulo: 'Semáforo', render: s => <Etiqueta tono={tonoNivel(s.semaforo)}>{s.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
