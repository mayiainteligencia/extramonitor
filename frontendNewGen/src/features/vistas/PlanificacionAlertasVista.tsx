import { AlertTriangle, ClipboardCheck, Users } from 'lucide-react';
import { observacionesPendientes, rubrosConSemaforo, utilizacionPorEquipo, horasDisponiblesTotales } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import { mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart } from '../../ui/charts/charts';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function PlanificacionAlertasVista({ subId }: VistaProps) {
  const o = useOverrides();
  const vencimientos = rubrosConSemaforo(o);
  const obs = observacionesPendientes();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Rubros en riesgo', valor: fmt(vencimientos.filter(r => r.semaforo !== 'verde').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Observaciones pendientes', valor: fmt(obs.length) },
      { etiqueta: 'Revisión pendiente', valor: fmt(mock.rubros.filter(r => r.estadoTecnico === 'Preparado').length), icono: <ClipboardCheck size={20} /> },
      { etiqueta: 'Supervisión pendiente', valor: fmt(mock.rubros.filter(r => r.estadoTecnico === 'Revisado').length) },
    ]} />
  );

  if (subId === 'revision-pendiente') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Rubros preparados, esperando revisión" flush>
          <DataTable keyOf={r => r.id} vacio="Sin rubros en espera de revisión." filas={mock.rubros.filter(r => r.estadoTecnico === 'Preparado')} columnas={[
            { titulo: 'Rubro', render: r => <b>{r.nombre}</b> },
            { titulo: 'Encargo', render: r => r.encargoId },
            { titulo: 'Responsable', render: r => mock.colaboradores.find(c => c.id === r.responsableId)?.nombre ?? r.responsableId },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'supervision-pendiente') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Rubros revisados, esperando supervisión" flush>
          <DataTable keyOf={r => r.id} vacio="Sin rubros en espera de supervisión." filas={mock.rubros.filter(r => r.estadoTecnico === 'Revisado')} columnas={[
            { titulo: 'Rubro', render: r => <b>{r.nombre}</b> },
            { titulo: 'Encargo', render: r => r.encargoId },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'observaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Observaciones" flush>
          <DataTable keyOf={x => x.id} filas={mock.observaciones} columnas={[
            { titulo: 'Rubro', render: x => mock.rubros.find(r => r.id === x.rubroId)?.nombre ?? x.rubroId },
            { titulo: 'Descripción', render: x => x.descripcion },
            { titulo: 'Autor', render: x => mock.colaboradores.find(c => c.id === x.autorId)?.nombre ?? x.autorId },
            { titulo: 'Estatus', render: x => <Etiqueta tono={x.estatus === 'Atendida' ? 'ok' : 'pend'}>{x.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'capacidad') {
    const equipos = utilizacionPorEquipo();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Utilización por equipo"><BarChart data={equipos.map(e => ({ label: e.equipo, valores: [e.utilizacionProm] }))} formato={v => `${v.toFixed(0)}%`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Capacidad del periodo">
            <p className="insights"><span><Users size={14} style={{ verticalAlign: 'text-bottom' }} /> Horas disponibles totales: <b>{fmt(horasDisponiblesTotales())}</b> por semana.</span></p>
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'resumenes-supervisor') {
    const supervisores = mock.colaboradores.filter(c => c.rol === 'supervisor');
    const resumen = supervisores.map(s => {
      const encargos = mock.encargos.filter(e => e.supervisorId === s.id);
      const rubros = mock.rubros.filter(r => encargos.some(e => e.id === r.encargoId));
      const obsDeSupervisor = mock.observaciones.filter(ob => rubros.some(r => r.id === ob.rubroId) && ob.estatus === 'Pendiente');
      return { supervisor: s.nombre, encargos: encargos.length, rubros: rubros.length, observaciones: obsDeSupervisor.length };
    });
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Resumen por supervisor" flush>
            <DataTable keyOf={r => r.supervisor} filas={resumen} columnas={[
              { titulo: 'Supervisor', render: r => <b>{r.supervisor}</b> },
              { titulo: 'Encargos', derecha: true, render: r => fmt(r.encargos) },
              { titulo: 'Rubros', derecha: true, render: r => fmt(r.rubros) },
              { titulo: 'Observaciones pendientes', derecha: true, render: r => fmt(r.observaciones) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // vencimientos y atrasos (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Vencimientos y atrasos — ordenado por días restantes" flush>
          <DataTable keyOf={r => r.id} filas={[...vencimientos].sort((a, b) => a.diasParaVencer - b.diasParaVencer)} columnas={[
            { titulo: 'Rubro', render: r => <b>{r.nombre}</b> },
            { titulo: 'Encargo', render: r => r.encargoId },
            { titulo: 'Compromiso', render: r => r.fechaCompromiso },
            { titulo: 'Días', derecha: true, render: r => fmt(r.diasParaVencer) },
            { titulo: 'Semáforo', render: r => <Etiqueta tono={tonoNivel(r.semaforo)}>{LABEL_SEMAFORO[r.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
