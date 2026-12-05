import { AlertTriangle, FileText, ShieldCheck, Wrench } from 'lucide-react';
import type { EstadoProyecto } from '../../domain/planeacion/types';
import { documentosTecnicosPorProyecto, etapasYResponsables, fechasComprometidasConSemaforo, incidenciasConDetalle, proyectosConDetalle } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { avanzarEstadoProyecto, listaVersiones, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const ESTADOS: EstadoProyecto[] = ['Pedido confirmado', 'En ingeniería', 'En producción', 'Calidad y calibración', 'Entrega e instalación', 'Seguimiento', 'Cerrado'];
const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function ProyectosVista({ subId }: VistaProps) {
  const o = useOverrides();
  const proyectos = proyectosConDetalle(o);
  const incidencias = incidenciasConDetalle();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Proyectos activos', valor: fmt(proyectos.filter(p => p.estado !== 'Cerrado').length), icono: <Wrench size={20} /> },
      { etiqueta: 'En producción', valor: fmt(proyectos.filter(p => p.estado === 'En producción').length) },
      { etiqueta: 'Incidencias abiertas', valor: fmt(incidencias.filter(i => i.estatus !== 'Resuelta').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Cerrados', valor: fmt(proyectos.filter(p => p.estado === 'Cerrado').length), icono: <ShieldCheck size={20} /> },
    ]} />
  );

  if (subId === 'ordenes-produccion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Órdenes de producción" flush>
          <DataTable keyOf={p => p.id} filas={proyectos.filter(p => p.estado === 'En ingeniería' || p.estado === 'En producción')} columnas={[
            { titulo: 'Proyecto', render: p => <b>{p.id}</b> },
            { titulo: 'Cliente', render: p => p.cliente },
            { titulo: 'Tipo de báscula', render: p => p.tipoBascula },
            { titulo: 'Estado', render: p => <Etiqueta tono="pend">{p.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'etapas-responsables') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Etapas y responsables" flush>
          <DataTable keyOf={p => p.id} filas={etapasYResponsables(o)} columnas={[
            { titulo: 'Proyecto', render: p => <b>{p.id}</b> },
            { titulo: 'Comercial', render: p => p.responsableComercial },
            { titulo: 'Producción', render: p => p.responsableProduccion },
            { titulo: 'Instalación', render: p => p.responsableInstalacion },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'fechas-comprometidas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Fechas comprometidas" flush>
          <DataTable keyOf={p => p.id} filas={fechasComprometidasConSemaforo(o)} columnas={[
            { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
            { titulo: 'Fecha comprometida', render: p => p.fechaComprometida },
            { titulo: 'Días para vencer', derecha: true, render: p => fmt(p.diasParaVencer) },
            { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{p.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alertas-vencidas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Alertas de actividades vencidas" flush>
          <DataTable keyOf={p => p.id} vacio="Sin actividades vencidas." filas={fechasComprometidasConSemaforo(o).filter(p => p.semaforo === 'rojo')} columnas={[
            { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
            { titulo: 'Fecha comprometida', render: p => p.fechaComprometida },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'incidencias') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Incidencias" flush>
          <DataTable keyOf={i => i.id} filas={incidencias} columnas={[
            { titulo: 'Cliente', render: i => <b>{i.cliente}</b> },
            { titulo: 'Tipo', render: i => i.tipo },
            { titulo: 'Descripción', render: i => i.descripcion },
            { titulo: 'Estatus', render: i => <Etiqueta tono={i.estatus === 'Resuelta' ? 'ok' : i.semaforo === 'rojo' ? 'alerta' : 'pend'}>{i.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'documentos-tecnicos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Documentos técnicos" flush>
          <DataTable keyOf={d => d.id} filas={documentosTecnicosPorProyecto()} columnas={[
            { titulo: 'Proyecto', render: d => d.proyecto },
            { titulo: 'Documento', render: d => <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><FileText size={14} />{d.documento}</div> },
            { titulo: 'Completo', render: d => <Etiqueta tono={d.completa ? 'ok' : 'pend'}>{d.completa ? 'Sí' : 'Pendiente'}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // estado del proyecto (por defecto) — también permite mover de estado
  const versiones = listaVersiones(o);
  return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">La plataforma permite reconstruir qué recomendó la IA y quién autorizó la decisión final en cada etapa del proyecto.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Estado del proyecto — mover de estado" flush>
          <DataTable keyOf={p => p.id} filas={proyectos} columnas={[
            { titulo: 'Proyecto', render: p => <b>{p.id}</b> },
            { titulo: 'Cliente', render: p => p.cliente },
            { titulo: 'Estado', render: p => (
              <div className="chips">
                {ESTADOS.map(e => (
                  <button key={e} className={`chip ${p.estado === e ? 'is-on' : ''}`} onClick={() => avanzarEstadoProyecto(p.id, e)}>{e}</button>
                ))}
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="full"><Card titulo="Historial de decisiones"><LineaTiempo versiones={versiones} /></Card></BentoItem>
    </>
  );
}
