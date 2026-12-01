import { CalendarClock, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { renovacionesProximas } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import { getBitacora, listaVersiones, mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { DonutChart } from '../../ui/charts/charts';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const tonoRenovacion = (e: string) => (e === 'Renovada' ? 'ok' : e === 'Perdida' ? 'alerta' : 'pend');

export function RenovacionesVista({ subId }: VistaProps) {
  const o = useOverrides();
  const renovaciones = renovacionesProximas();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Próximas', valor: fmt(renovaciones.filter(r => r.estatus === 'Próxima').length), icono: <CalendarClock size={20} /> },
      { etiqueta: 'En gestión', valor: fmt(renovaciones.filter(r => r.estatus === 'En gestión').length), icono: <Clock size={20} /> },
      { etiqueta: 'Renovadas', valor: fmt(renovaciones.filter(r => r.estatus === 'Renovada').length), icono: <CheckCircle2 size={20} /> },
      { etiqueta: 'Perdidas', valor: fmt(renovaciones.filter(r => r.estatus === 'Perdida').length), icono: <XCircle size={20} /> },
    ]} />
  );

  if (subId === 'proximos-programas') {
    const programadas = mock.sesiones.filter(s => s.estatus === 'Programada');
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Próximas sesiones programadas" flush>
            <DataTable keyOf={s => s.id} vacio="No hay sesiones programadas." filas={programadas} columnas={[
              { titulo: 'Grupo', render: s => <b>{mock.grupos.find(g => g.id === s.grupoId)?.nombre ?? '—'}</b> },
              { titulo: 'Programa', render: s => mock.programas.find(p => p.id === mock.grupos.find(g => g.id === s.grupoId)?.programaId)?.nombre ?? '—' },
              { titulo: 'Fecha', render: s => `${s.fecha} ${s.hora}` },
              { titulo: 'Tema', render: s => s.tema },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'seguimientos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Seguimientos de renovación" flush>
          <DataTable keyOf={r => r.id} filas={renovaciones} columnas={[
            { titulo: 'Cliente', render: r => <b>{mock.clientes.find(c => c.id === r.clienteId)?.nombre ?? r.clienteId}</b> },
            { titulo: 'Vence', render: r => r.fechaVencimiento },
            { titulo: 'Días', derecha: true, render: r => String(r.dias) },
            { titulo: 'Probabilidad', derecha: true, render: r => `${r.probabilidad}%` },
            { titulo: 'Responsable', render: r => r.responsable },
            { titulo: 'Estatus', render: r => <Etiqueta tono={tonoRenovacion(r.estatus)}>{r.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'historial-relacion') return (
    <>
      {cabecera}
      <BentoItem size="xl"><Card titulo="Historial de propuestas y aprobaciones"><LineaTiempo versiones={listaVersiones(o)} /></Card></BentoItem>
      <BentoItem size="wide">
        <Card titulo="Bitácora de actividad">
          <div className="insights">{getBitacora(o, 20).length === 0 ? <p>Todavía no hay cambios registrados en esta sesión.</p> : getBitacora(o, 20).map(b => <p key={b.id}>{b.mensaje}</p>)}</div>
        </Card>
      </BentoItem>
    </>
  );

  // calendario de vencimientos (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="side"><Card titulo="Renovaciones por estatus"><DonutChart datos={[
        { nombre: 'Próxima', valor: renovaciones.filter(r => r.estatus === 'Próxima').length },
        { nombre: 'En gestión', valor: renovaciones.filter(r => r.estatus === 'En gestión').length },
        { nombre: 'Renovada', valor: renovaciones.filter(r => r.estatus === 'Renovada').length },
        { nombre: 'Perdida', valor: renovaciones.filter(r => r.estatus === 'Perdida').length },
      ].filter(d => d.valor > 0)} formato={v => `${v}`} /></Card></BentoItem>
      <BentoItem size="xl">
        <Card titulo="Calendario de vencimientos — ordenado por días restantes" flush>
          <DataTable keyOf={r => r.id} filas={renovaciones} columnas={[
            { titulo: 'Cliente', render: r => <b>{mock.clientes.find(c => c.id === r.clienteId)?.nombre ?? r.clienteId}</b> },
            { titulo: 'Vence', render: r => r.fechaVencimiento },
            { titulo: 'Días', derecha: true, render: r => String(r.dias) },
            { titulo: 'Semáforo', render: r => <Etiqueta tono={r.semaforo === 'rojo' ? 'alerta' : r.semaforo === 'ambar' ? 'pend' : 'ok'}>{LABEL_SEMAFORO[r.semaforo]}</Etiqueta> },
            { titulo: 'Estatus', render: r => <Etiqueta tono={tonoRenovacion(r.estatus)}>{r.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
