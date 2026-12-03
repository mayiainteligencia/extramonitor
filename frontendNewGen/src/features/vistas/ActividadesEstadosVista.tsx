import { CheckCircle2, Clock, ListChecks, Users } from 'lucide-react';
import { actividadesPorResponsable, actividadesVisiblesPara } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { getBitacora, mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart, DonutChart } from '../../ui/charts/charts';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const ESTADOS = ['Pendiente', 'En proceso', 'Preparado', 'En revisión', 'Observado', 'Revisado', 'Supervisado', 'Cerrado'] as const;
const tonoEstado = (e: string) => (e === 'Cerrado' || e === 'Supervisado' || e === 'Revisado' ? 'ok' : e === 'Observado' ? 'alerta' : 'pend');

export function ActividadesEstadosVista({ subId, rol }: VistaProps) {
  const o = useOverrides();
  const mias = actividadesVisiblesPara(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Actividades visibles', valor: fmt(mias.length), icono: <ListChecks size={20} /> },
      { etiqueta: 'Concluidas', valor: fmt(mias.filter(a => ['Revisado', 'Supervisado', 'Cerrado'].includes(a.estadoTecnico)).length), icono: <CheckCircle2 size={20} /> },
      { etiqueta: 'En proceso', valor: fmt(mias.filter(a => a.estadoTecnico === 'En proceso').length), icono: <Clock size={20} /> },
      { etiqueta: 'Responsables', valor: fmt(new Set(mias.map(a => a.responsableId)).size), icono: <Users size={20} /> },
    ]} />
  );

  if (subId === 'por-rubro') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Actividades por rubro" flush>
          <DataTable keyOf={a => a.id} filas={mock.actividades} columnas={[
            { titulo: 'Rubro', render: a => mock.rubros.find(r => r.id === a.rubroId)?.nombre ?? a.rubroId },
            { titulo: 'Actividad', render: a => <b>{a.descripcion}</b> },
            { titulo: 'Fecha', render: a => a.fecha },
            { titulo: 'Horas', derecha: true, render: a => fmt(a.horas) },
            { titulo: 'Estado', render: a => <Etiqueta tono={tonoEstado(a.estadoTecnico)}>{a.estadoTecnico}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'por-responsable') {
    const datos = actividadesPorResponsable();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Actividades por responsable"><BarChart data={datos.map(d => ({ label: d.colaborador, valores: [d.actividades] }))} formato={v => `${v}`} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'estados-tecnicos') {
    const porEstado = ESTADOS.map(e => ({ estado: e, cantidad: mock.actividades.filter(a => a.estadoTecnico === e).length })).filter(e => e.cantidad > 0);
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Actividades por estado técnico"><DonutChart datos={porEstado.map(e => ({ nombre: e.estado, valor: e.cantidad }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Detalle" flush>
            <DataTable keyOf={a => a.id} filas={mock.actividades} columnas={[
              { titulo: 'Actividad', render: a => <b>{a.descripcion}</b> },
              { titulo: 'Estado', render: a => <Etiqueta tono={tonoEstado(a.estadoTecnico)}>{a.estadoTecnico}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'historial-seguimiento') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Historial de seguimiento">
          <div className="insights">{getBitacora(o, 30).length === 0 ? <p>Todavía no hay cambios registrados en esta sesión.</p> : getBitacora(o, 30).map(b => <p key={b.id}>{b.mensaje}</p>)}</div>
        </Card>
      </BentoItem>
    </>
  );

  // mis actividades (por defecto)
  return (
    <>
      {cabecera}
      {rol === 'auditor' && (
        <BentoItem size="strip">
          <Card titulo="Visibilidad por rol"><p className="insights"><span>Como Auditor, solo ves tus actividades y encargos asignados.</span></p></Card>
        </BentoItem>
      )}
      <BentoItem size="full">
        <Card titulo="Mis actividades" flush>
          <DataTable keyOf={a => a.id} filas={mias} columnas={[
            { titulo: 'Actividad', render: a => <b>{a.descripcion}</b> },
            { titulo: 'Rubro', render: a => mock.rubros.find(r => r.id === a.rubroId)?.nombre ?? a.rubroId },
            { titulo: 'Fecha', render: a => a.fecha },
            { titulo: 'Horas', derecha: true, render: a => fmt(a.horas) },
            { titulo: 'Estado', render: a => <Etiqueta tono={tonoEstado(a.estadoTecnico)}>{a.estadoTecnico}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
