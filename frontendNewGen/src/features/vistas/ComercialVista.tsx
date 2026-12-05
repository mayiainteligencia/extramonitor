import { AlertTriangle, Briefcase, CalendarClock, Users } from 'lucide-react';
import type { EstadoOportunidad } from '../../domain/planeacion/types';
import { fichasConDetalle, historialComercial, necesidadesPorFicha, oportunidadesPorEstado, responsablesYProximasAcciones, seguimientosRealizadosYVencidos, solicitudesConDetalle } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { avanzarEstadoFicha, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { DonutChart } from '../../ui/charts/charts';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const ESTADOS: EstadoOportunidad[] = ['Nueva', 'En análisis', 'Propuesta enviada', 'Negociación', 'Ganada', 'Perdida'];
const tonoEstado = (e: string) => (e === 'Ganada' ? 'ok' : e === 'Perdida' ? 'alerta' : 'pend');
const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function ComercialVista({ subId }: VistaProps) {
  const o = useOverrides();
  const fichas = fichasConDetalle(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Solicitudes abiertas', valor: fmt(solicitudesConDetalle().filter(s => s.estatus !== 'Cerrada').length), icono: <Briefcase size={20} /> },
      { etiqueta: 'Oportunidades activas', valor: fmt(fichas.filter(f => f.estado !== 'Ganada' && f.estado !== 'Perdida').length), icono: <Users size={20} /> },
      { etiqueta: 'Próximas acciones', valor: fmt(responsablesYProximasAcciones(o).length), icono: <CalendarClock size={20} /> },
      { etiqueta: 'Seguimientos vencidos', valor: fmt(seguimientosRealizadosYVencidos().filter(s => s.semaforo === 'rojo').length), icono: <AlertTriangle size={20} /> },
    ]} />
  );

  if (subId === 'ficha-cliente') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Ficha de cliente / oportunidad" flush>
          <DataTable keyOf={f => f.id} filas={fichas} columnas={[
            { titulo: 'Oportunidad', render: f => <b>{f.id}</b> },
            { titulo: 'Cliente', render: f => f.cliente },
            { titulo: 'Contacto', render: f => f.contacto },
            { titulo: 'Área', render: f => f.area },
            { titulo: 'Estado', render: f => <Etiqueta tono={tonoEstado(f.estado)}>{f.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'necesidades') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Necesidades" flush>
          <DataTable keyOf={n => n.id} filas={necesidadesPorFicha()} columnas={[
            { titulo: 'Cliente', render: n => <b>{n.cliente}</b> },
            { titulo: 'Necesidad', render: n => n.descripcion },
            { titulo: 'Prioridad', render: n => <Etiqueta tono={n.prioridad === 'Alta' ? 'alerta' : n.prioridad === 'Media' ? 'pend' : 'ok'}>{n.prioridad}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'oportunidades-estados') {
    const porEstado = oportunidadesPorEstado(o);
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Oportunidades por estado"><DonutChart datos={porEstado.map(e => ({ nombre: e.estado, valor: e.cantidad }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Mover de estado" flush>
            <DataTable keyOf={f => f.id} filas={fichas} columnas={[
              { titulo: 'Oportunidad', render: f => <b>{f.id}</b> },
              { titulo: 'Estado', render: f => (
                <div className="chips">
                  {ESTADOS.map(e => (
                    <button key={e} className={`chip ${f.estado === e ? 'is-on' : ''}`} onClick={() => avanzarEstadoFicha(f.id, e)}>{e}</button>
                  ))}
                </div>
              ) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'responsables-acciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Responsables y próximas acciones" flush>
          <DataTable keyOf={f => f.id} vacio="Sin próximas acciones pendientes." filas={responsablesYProximasAcciones(o)} columnas={[
            { titulo: 'Cliente', render: f => <b>{f.cliente}</b> },
            { titulo: 'Responsable', render: f => f.responsable },
            { titulo: 'Próxima acción', render: f => f.proximaAccion },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'seguimientos-realizados-vencidos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Seguimientos realizados y vencidos" flush>
          <DataTable keyOf={s => s.id} filas={seguimientosRealizadosYVencidos()} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Fecha', render: s => s.fecha },
            { titulo: 'Nota', render: s => s.nota },
            { titulo: 'Estatus', render: s => <Etiqueta tono={tonoNivel(s.semaforo)}>{s.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'historial-comercial') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Historial comercial" flush>
          <DataTable keyOf={f => f.id} filas={historialComercial(o)} columnas={[
            { titulo: 'Cliente', render: f => <b>{f.cliente}</b> },
            { titulo: 'Área', render: f => f.area },
            { titulo: 'Fecha', render: f => f.fecha },
            { titulo: 'Estado', render: f => <Etiqueta tono={tonoEstado(f.estado)}>{f.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // solicitudes (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Solicitudes" flush>
          <DataTable keyOf={s => s.id} filas={solicitudesConDetalle()} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Área', render: s => s.area },
            { titulo: 'Fecha', render: s => s.fecha },
            { titulo: 'Estatus', render: s => <Etiqueta tono={s.estatus === 'Cerrada' ? 'ok' : 'pend'}>{s.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
