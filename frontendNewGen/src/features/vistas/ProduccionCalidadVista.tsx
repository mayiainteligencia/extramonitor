import { AlertOctagon, CheckCircle2, Clock, FileText } from 'lucide-react';
import { cumplimientoOrdenes, incidenciasPorTipo, ordenesConSemaforo, costoRetrabajoTotal } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, LABEL_SEMAFORO, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { marcarOrdenCompletada, mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart, Gauge } from '../../ui/charts/charts';
import { Aviso, Boton, Card, DataTable, Etiqueta, useToast } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');
const EVIDENCIAS_GENERICAS = ['Foto de corte', 'Reporte de calidad', 'Ficha de empaque'];

export function ProduccionCalidadVista({ subId }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const ordenes = ordenesConSemaforo(o);
  const cumplimiento = cumplimientoOrdenes(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Órdenes en proceso', valor: fmt(ordenes.filter(x => x.estatus !== 'Completada').length), icono: <Clock size={20} /> },
      { etiqueta: 'Completadas', valor: fmt(ordenes.filter(x => x.estatus === 'Completada').length), icono: <CheckCircle2 size={20} /> },
      { etiqueta: 'Cumplimiento', valor: `${cumplimiento.cumplimientoPct.toFixed(0)}%` },
      { etiqueta: 'Costo de retrabajo', valor: fmtMXNCorto(costoRetrabajoTotal()), icono: <AlertOctagon size={20} /> },
    ]} />
  );

  if (subId === 'etapas-responsables') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Etapas y responsables" flush>
          <DataTable keyOf={x => x.id} filas={ordenes} columnas={[
            { titulo: 'Orden', render: x => <b>{x.id}</b> },
            { titulo: 'Modelo', render: x => mock.modelos.find(m => m.id === x.modeloId)?.nombre ?? x.modeloId },
            { titulo: 'Etapa', render: x => x.etapa },
            { titulo: 'Responsable', render: x => x.responsable },
            { titulo: 'Estatus', render: x => <Etiqueta tono={x.estatus === 'Completada' ? 'ok' : x.estatus === 'Retrasada' ? 'alerta' : 'pend'}>{x.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'tiempos-cumplimiento') return (
    <>
      {cabecera}
      <BentoItem size="third"><Card titulo="Cumplimiento"><Gauge valor={cumplimiento.cumplimientoPct} etiqueta="de las órdenes completadas a tiempo" formato={v => `${v.toFixed(0)}%`} /></Card></BentoItem>
      <BentoItem size="twothirds">
        <Card titulo="Días de retraso por orden">
          <BarChart data={ordenes.map(x => ({ label: x.id, valores: [x.diasRetraso] }))} formato={v => `${v} días`} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'incidencias-retrabajo') {
    const porTipo = incidenciasPorTipo();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Incidencias por tipo"><BarChart data={porTipo.map(t => ({ label: t.tipo, valores: [t.cantidad] }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Detalle de incidencias" flush>
            <DataTable keyOf={i => i.id} filas={mock.incidenciasCalidad} columnas={[
              { titulo: 'Orden', render: i => i.ordenId },
              { titulo: 'Tipo', render: i => i.tipo },
              { titulo: 'Descripción', render: i => i.descripcion },
              { titulo: 'Costo', derecha: true, render: i => fmtMXNCorto(i.costoRetrabajo) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'evidencias') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Evidencias por orden" flush>
          <DataTable keyOf={x => x.id} filas={ordenes} columnas={[
            { titulo: 'Orden', render: x => <b>{x.id}</b> },
            { titulo: 'Evidencias', render: () => <div className="chips">{EVIDENCIAS_GENERICAS.map(e => <span key={e} className="chip">{e}</span>)}</div> },
            { titulo: 'Acción', render: x => <Boton onClick={() => toast({ titulo: 'Evidencia generada', msg: `Reporte de ${x.id} listo.` })}><FileText size={13} /> Generar</Boton> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // órdenes de producción (por defecto)
  const nivel = NIVEL_AUTORIZACION.orden_produccion_vinculante;
  return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="info">Cerrar una orden de producción es una acción vinculante. Nivel de autorización: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Órdenes de producción" flush>
          <DataTable keyOf={x => x.id} filas={ordenes} columnas={[
            { titulo: 'Orden', render: x => <b>{x.id}</b> },
            { titulo: 'Modelo', render: x => mock.modelos.find(m => m.id === x.modeloId)?.nombre ?? x.modeloId },
            { titulo: 'Cantidad', derecha: true, render: x => fmt(x.cantidad) },
            { titulo: 'Etapa', render: x => x.etapa },
            { titulo: 'Semáforo', render: x => <Etiqueta tono={tonoNivel(x.semaforo)}>{LABEL_SEMAFORO[x.semaforo]}</Etiqueta> },
            { titulo: 'Estatus', render: x => <Etiqueta tono={x.estatus === 'Completada' ? 'ok' : x.estatus === 'Retrasada' ? 'alerta' : 'pend'}>{x.estatus}</Etiqueta> },
            { titulo: 'Acción', render: x => x.estatus !== 'Completada'
              ? <Boton onClick={() => { marcarOrdenCompletada(x.id); toast({ titulo: 'Orden completada', msg: x.id }); }}>Marcar completada</Boton>
              : <span>—</span> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
