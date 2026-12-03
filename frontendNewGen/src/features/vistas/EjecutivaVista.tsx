import { AlertTriangle, CheckSquare, ClipboardList, FileWarning } from 'lucide-react';
import { cumplimientoFechas, kpisHoras, kpisOperativos, observacionesPendientes, rubrosConSemaforo } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, LABEL_SEMAFORO, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { listaVersiones, mock, setEstadoVersion, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { DonutChart } from '../../ui/charts/charts';
import { Aviso, Boton, Card, DataTable, Etiqueta, KpiCard, useToast } from '../../ui/widgets';
import { InsightsCard } from './compartido/InsightsCard';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');
const ESTADOS = ['Pendiente', 'En proceso', 'Preparado', 'En revisión', 'Observado', 'Revisado', 'Supervisado', 'Cerrado'] as const;

export function EjecutivaVista({ subId, rol }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const op = kpisOperativos(o);
  const pendientes = listaVersiones(o).filter(v => v.estado === 'pendiente');

  if (subId === 'indicadores-rectores') {
    const hrs = kpisHoras();
    const cumple = cumplimientoFechas();
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Horas presupuestadas', valor: fmt(hrs.presupuestadas) },
          { etiqueta: 'Horas registradas', valor: fmt(hrs.registradas) },
          { etiqueta: 'Desviación de horas', valor: `${hrs.desviacionPct >= 0 ? '+' : ''}${hrs.desviacionPct.toFixed(1)}%` },
          { etiqueta: 'Cumplimiento de fechas', valor: `${cumple.pct.toFixed(0)}%`, sub: `${cumple.aTiempo}/${cumple.total} a tiempo` },
        ]} />
        <BentoItem size="full">
          <Card titulo="Encargos" flush>
            <DataTable keyOf={e => e.id} filas={mock.encargos} columnas={[
              { titulo: 'Encargo', render: e => <b>{e.id}</b> },
              { titulo: 'Cliente', render: e => mock.clientes.find(c => c.id === e.clienteId)?.nombre ?? e.clienteId },
              { titulo: 'Tipo de servicio', render: e => e.tipoServicio },
              { titulo: 'Periodo', render: e => e.periodo },
              { titulo: 'Estatus', render: e => <Etiqueta tono={e.estatus === 'Activo' ? 'pend' : 'ok'}>{e.estatus}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'alertas') {
    const riesgo = rubrosConSemaforo(o).filter(r => r.semaforo !== 'verde');
    const obs = observacionesPendientes();
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Rubros en riesgo', valor: fmt(riesgo.length), icono: <AlertTriangle size={20} /> },
          { etiqueta: 'Observaciones pendientes', valor: fmt(obs.length), icono: <FileWarning size={20} /> },
          { etiqueta: 'Encargos activos', valor: fmt(op.encargosActivos) },
          { etiqueta: 'Aprobaciones pendientes', valor: fmt(pendientes.length) },
        ]} />
        <BentoItem size="lg">
          <Card titulo="Rubros por fecha comprometida" flush>
            <DataTable keyOf={r => r.id} vacio="Sin rubros en riesgo." filas={riesgo} columnas={[
              { titulo: 'Rubro', render: r => <b>{r.nombre}</b> },
              { titulo: 'Encargo', render: r => r.encargoId },
              { titulo: 'Compromiso', render: r => r.fechaCompromiso },
              { titulo: 'Semáforo', render: r => <Etiqueta tono={tonoNivel(r.semaforo)}>{LABEL_SEMAFORO[r.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Observaciones pendientes" flush>
            <DataTable keyOf={x => x.id} vacio="Sin observaciones pendientes." filas={obs} columnas={[
              { titulo: 'Rubro', render: x => mock.rubros.find(r => r.id === x.rubroId)?.nombre ?? x.rubroId },
              { titulo: 'Descripción', render: x => x.descripcion },
              { titulo: 'Fecha', render: x => x.fecha },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'aprobaciones-pendientes') {
    const nivel = NIVEL_AUTORIZACION.aprobacion_papel_trabajo;
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Pendientes', valor: fmt(pendientes.length), icono: <CheckSquare size={20} /> },
          { etiqueta: 'Autores', valor: fmt(new Set(pendientes.map(v => v.autor)).size) },
          { etiqueta: 'Nivel de autorización', valor: LABEL_AUTORIZACION[nivel] },
          { etiqueta: 'Total de versiones', valor: fmt(listaVersiones(o).length) },
        ]} />
        <BentoItem size="strip">
          <Aviso tipo="info">La IA no aprueba conclusión técnica ni declara una revisión concluida. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Aprobaciones pendientes" flush>
            <DataTable keyOf={v => v.id} vacio="No hay aprobaciones pendientes." filas={pendientes} columnas={[
              { titulo: 'Versión', render: v => <b>{v.etiqueta}</b> },
              { titulo: 'Motivo', render: v => v.motivo },
              { titulo: 'Autor', render: v => v.autor },
              { titulo: 'Fecha', render: v => v.fecha },
              { titulo: 'Acciones', render: v => (
                <div style={{ display: 'flex', gap: 6 }}>
                  <Boton onClick={() => { setEstadoVersion(v.id, 'aprobada'); toast({ titulo: 'Versión aprobada', msg: v.etiqueta }); }}>Aprobar</Boton>
                  <Boton variante="peligro" onClick={() => { setEstadoVersion(v.id, 'rechazada'); toast({ titulo: 'Versión rechazada', msg: v.etiqueta }); }}>Rechazar</Boton>
                </div>
              ) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // resumen
  const porEstado = ESTADOS.map(e => ({ estado: e, cantidad: mock.rubros.filter(r => r.estadoTecnico === e).length })).filter(e => e.cantidad > 0);
  return (
    <>
      <BentoItem size="kpi"><KpiCard etiqueta="Encargos activos" valor={fmt(op.encargosActivos)} icono={<ClipboardList size={20} />} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Actividades revisadas" valor={fmt(op.actividadesRevisadas)} sub={`de ${fmt(op.actividadesRegistradas)}`} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Observaciones pendientes" valor={fmt(op.observacionesPendientes)} icono={<FileWarning size={20} />} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Aprobaciones pendientes" valor={fmt(pendientes.length)} icono={<CheckSquare size={20} />} /></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Rubros por estado técnico"><DonutChart datos={porEstado.map(e => ({ nombre: e.estado, valor: e.cantidad }))} formato={v => `${v}`} /></Card>
      </BentoItem>
      <BentoItem size="lg"><InsightsCard rol={rol} /></BentoItem>
    </>
  );
}
