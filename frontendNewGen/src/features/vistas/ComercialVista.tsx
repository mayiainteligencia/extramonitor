import { useState } from 'react';
import { AlertTriangle, Repeat, TrendingUp, Users } from 'lucide-react';
import { alertasDeActividadesPendientes, clasificacionSolicitudes, clientesRecurrentes, historialInteracciones, indicadoresConversion, oportunidadesConDetalle, pipelinePorEtapa, prospectosConDetalle, responsablesComercialesResumen, seguimientoCotizaciones, seguimientoOportunidades } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { DonutChart } from '../../ui/charts/charts';
import { Aviso, Boton, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoEtapa = (e: string) => (e === 'Ganada' ? 'ok' : e === 'Perdida' ? 'alerta' : 'pend');

export function ComercialVista({ subId }: VistaProps) {
  const o = useOverrides();
  const [borrador, setBorrador] = useState('');
  const oportunidades = oportunidadesConDetalle(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Prospectos', valor: fmt(prospectosConDetalle().length), icono: <Users size={20} /> },
      { etiqueta: 'Oportunidades activas', valor: fmt(oportunidades.filter(op => op.etapa !== 'Ganada' && op.etapa !== 'Perdida').length) },
      { etiqueta: 'Conversión', valor: `${indicadoresConversion().pct.toFixed(0)}%`, icono: <TrendingUp size={20} /> },
      { etiqueta: 'Actividades pendientes', valor: fmt(alertasDeActividadesPendientes(o).length), icono: <AlertTriangle size={20} /> },
    ]} />
  );

  if (subId === 'oportunidades') {
    const porEtapa = pipelinePorEtapa(o);
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Oportunidades por etapa"><DonutChart datos={porEtapa.map(e => ({ nombre: e.etapa, valor: e.cantidad }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Oportunidades" flush>
            <DataTable keyOf={op => op.id} filas={oportunidades} columnas={[
              { titulo: 'Cliente', render: op => <b>{op.cliente}</b> },
              { titulo: 'Mercado', render: op => op.mercado },
              { titulo: 'Etapa', render: op => <Etiqueta tono={tonoEtapa(op.etapa)}>{op.etapa}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'historial-interacciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Historial de interacciones" flush>
          <DataTable keyOf={i => i.id} filas={historialInteracciones()} columnas={[
            { titulo: 'Cliente', render: i => <b>{i.cliente}</b> },
            { titulo: 'Medio', render: i => i.medio },
            { titulo: 'Fecha', render: i => i.fecha },
            { titulo: 'Nota', render: i => i.nota },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'clasificacion-solicitudes') {
    const porSegmento = clasificacionSolicitudes();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Clasificación de solicitudes por segmento" flush>
            <DataTable keyOf={s => s.segmento} filas={porSegmento} columnas={[
              { titulo: 'Segmento', render: s => <b>{s.segmento}</b> },
              { titulo: 'Oportunidades', derecha: true, render: s => fmt(s.cantidad) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'seguimiento-cotizaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Seguimiento de cotizaciones" flush>
          <DataTable keyOf={c => c.id} filas={seguimientoCotizaciones(o)} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Condición', render: c => c.condicion },
            { titulo: 'Estado', render: c => <Etiqueta tono={c.estado === 'Ganada' ? 'ok' : c.estado === 'Perdida' ? 'alerta' : 'pend'}>{c.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alertas-pendientes') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Alertas de actividades pendientes" flush>
          <DataTable keyOf={a => a.id} vacio="Sin actividades pendientes." filas={alertasDeActividadesPendientes(o)} columnas={[
            { titulo: 'Cliente', render: a => <b>{a.cliente}</b> },
            { titulo: 'Actividad', render: a => a.descripcion },
            { titulo: 'Responsable', render: a => a.responsable },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'responsables') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Responsables" flush>
          <DataTable keyOf={r => r.responsable} filas={responsablesComercialesResumen(o)} columnas={[
            { titulo: 'Responsable', render: r => <b>{r.responsable}</b> },
            { titulo: 'Oportunidades totales', derecha: true, render: r => fmt(r.total) },
            { titulo: 'Activas', derecha: true, render: r => fmt(r.activas) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'indicadores-conversion') {
    const { total, ganadas, pct } = indicadoresConversion();
    return <Kpis items={[{ etiqueta: 'Oportunidades totales', valor: fmt(total) }, { etiqueta: 'Ganadas', valor: fmt(ganadas) }, { etiqueta: 'Conversión', valor: `${pct.toFixed(0)}%` }]} />;
  }

  if (subId === 'clientes-recurrentes') {
    const recurrentes = clientesRecurrentes();
    return (
      <>
        <Kpis items={[{ etiqueta: 'Clientes recurrentes', valor: fmt(recurrentes.filter(c => c.recurrente).length), icono: <Repeat size={20} /> }]} />
        <BentoItem size="full">
          <Card titulo="Clientes recurrentes" flush>
            <DataTable keyOf={c => c.cliente} filas={recurrentes} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
              { titulo: 'Proyectos y servicios', derecha: true, render: c => fmt(c.cantidad) },
              { titulo: 'Recurrente', render: c => <Etiqueta tono={c.recurrente ? 'ok' : 'pend'}>{c.recurrente ? 'Sí' : 'No'}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'asistente-seguimiento') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="alerta">La IA prepara borradores de seguimiento y NO los envía al cliente sin aprobación — el asistente es interno antes que atención automatizada directa.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Borrador de respuesta de seguimiento">
          <label className="fld">Mensaje<textarea value={borrador} onChange={e => setBorrador(e.target.value)} placeholder="Estimado cliente, con relación a su cotización... (pendiente de revisión de Comercial)" /></label>
          <Boton disabled={!borrador.trim()} onClick={() => setBorrador('')}>Guardar borrador</Boton>
        </Card>
      </BentoItem>
    </>
  );

  // prospectos (por defecto)
  const seguimiento = seguimientoOportunidades(o);
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Prospectos" flush>
          <DataTable keyOf={p => p.id} filas={prospectosConDetalle()} columnas={[
            { titulo: 'Contacto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Empresa', render: p => p.empresa },
            { titulo: 'Mercado', render: p => p.mercado },
            { titulo: 'Canal', render: p => p.canal },
            { titulo: 'Estatus', render: p => <Etiqueta tono={p.estatus === 'Calificado' ? 'ok' : p.estatus === 'Descartado' ? 'alerta' : 'pend'}>{p.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="strip">
        <Aviso tipo="info">{fmt(seguimiento.filter(s => s.semaforo !== 'verde').length)} oportunidades necesitan seguimiento esta semana.</Aviso>
      </BentoItem>
    </>
  );
}
