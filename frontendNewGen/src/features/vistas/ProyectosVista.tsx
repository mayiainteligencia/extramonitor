import { AlertTriangle, CalendarClock, ClipboardCheck, FileCheck } from 'lucide-react';
import type { EstadoServicio } from '../../domain/planeacion/types';
import { actividadesConDetalle, cierreYResultados, documentosPorServicio, entregablesConSemaforo, evidenciasPorEntregable, serviciosConDetalle } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { avanzarEstadoServicio, listaVersiones, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const ESTADOS: EstadoServicio[] = ['Por iniciar', 'En ejecución', 'Entregables pendientes', 'En revisión', 'Cerrado'];
const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function ProyectosVista({ subId }: VistaProps) {
  const o = useOverrides();
  const servicios = serviciosConDetalle(o);
  const entregables = entregablesConSemaforo();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Servicios activos', valor: fmt(servicios.filter(s => s.estado !== 'Cerrado').length), icono: <ClipboardCheck size={20} /> },
      { etiqueta: 'Entregables pendientes', valor: fmt(entregables.filter(e => e.estatus !== 'Entregado').length), icono: <CalendarClock size={20} /> },
      { etiqueta: 'En riesgo de retraso', valor: fmt(entregables.filter(e => e.semaforo !== 'verde').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Entregados', valor: fmt(entregables.filter(e => e.estatus === 'Entregado').length), icono: <FileCheck size={20} /> },
    ]} />
  );

  if (subId === 'actividades-calendario') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Actividades y calendario" flush>
          <DataTable keyOf={a => a.id} filas={actividadesConDetalle()} columnas={[
            { titulo: 'Cliente', render: a => <b>{a.cliente}</b> },
            { titulo: 'Actividad', render: a => a.descripcion },
            { titulo: 'Fecha', render: a => a.fecha },
            { titulo: 'Completada', render: a => <Etiqueta tono={a.completada ? 'ok' : 'pend'}>{a.completada ? 'Sí' : 'No'}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'entregables') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Entregables" flush>
          <DataTable keyOf={e => e.id} filas={entregables} columnas={[
            { titulo: 'Cliente', render: e => <b>{e.cliente}</b> },
            { titulo: 'Entregable', render: e => e.nombre },
            { titulo: 'Compromiso', render: e => e.fechaCompromiso },
            { titulo: 'Semáforo', render: e => <Etiqueta tono={tonoNivel(e.semaforo)}>{e.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'evidencias') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Evidencias" flush>
          <DataTable keyOf={e => e.id} vacio="Sin evidencias registradas." filas={evidenciasPorEntregable()} columnas={[
            { titulo: 'Entregable', render: e => e.entregable },
            { titulo: 'Evidencia', render: e => <b>{e.nombre}</b> },
            { titulo: 'Fecha', render: e => e.fecha },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'documentos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Documentos" flush>
          <DataTable keyOf={d => d.id} vacio="Sin documentos asociados a servicios." filas={documentosPorServicio()} columnas={[
            { titulo: 'Cliente', render: d => <b>{d.cliente}</b> },
            { titulo: 'Documento', render: d => d.nombre },
            { titulo: 'Categoría', render: d => d.categoria },
            { titulo: 'Estado', render: d => <Etiqueta tono={d.estado === 'Vigente' ? 'ok' : 'pend'}>{d.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'estado') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Estado — mover de estado" flush>
          <DataTable keyOf={s => s.id} filas={servicios} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Área', render: s => s.area },
            { titulo: 'Estado', render: s => (
              <div className="chips">
                {ESTADOS.map(e => (
                  <button key={e} className={`chip ${s.estado === e ? 'is-on' : ''}`} onClick={() => avanzarEstadoServicio(s.id, e)}>{e}</button>
                ))}
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'cierre-resultados') {
    const versiones = listaVersiones(o);
    return (
      <>
        {cabecera}
        <BentoItem size="strip"><Aviso tipo="alerta">El cierre de un servicio requiere autorización humana; los compromisos definitivos de entrega no se liberan por recomendación de IA.</Aviso></BentoItem>
        <BentoItem size="full"><Card titulo="Historial de decisiones"><LineaTiempo versiones={versiones} /></Card></BentoItem>
        <BentoItem size="full">
          <Card titulo="Servicios en cierre" flush>
            <DataTable keyOf={s => s.id} vacio="Sin servicios en proceso de cierre." filas={cierreYResultados(o)} columnas={[
              { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
              { titulo: 'Estado', render: s => <Etiqueta tono="pend">{s.estado}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // servicios contratados (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Servicios contratados" flush>
          <DataTable keyOf={s => s.id} filas={servicios} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Área', render: s => s.area },
            { titulo: 'Modalidad', render: s => s.modalidad },
            { titulo: 'Responsable', render: s => s.responsable },
            { titulo: 'Estado', render: s => <Etiqueta tono={s.estado === 'Cerrado' ? 'ok' : 'pend'}>{s.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
