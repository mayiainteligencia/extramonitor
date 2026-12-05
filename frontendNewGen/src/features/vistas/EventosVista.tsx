import { CalendarClock, Truck, Users } from 'lucide-react';
import type { EstatusEvento } from '../../domain/planeacion/types';
import { eventosConDetalle, eventosEnEstatus, reservasConDetalle, transportePorEvento } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { avanzarEstatusEvento, listaVersiones, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const ESTATUS: EstatusEvento[] = ['Programado', 'En preparación', 'En validación', 'En tránsito', 'En operación', 'En desmontaje', 'Cerrado'];

export function EventosVista({ subId }: VistaProps) {
  const o = useOverrides();
  const eventos = eventosConDetalle(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Eventos activos', valor: fmt(eventos.filter(e => e.estatus !== 'Cerrado').length), icono: <CalendarClock size={20} /> },
      { etiqueta: 'En operación', valor: fmt(eventos.filter(e => e.estatus === 'En operación').length) },
      { etiqueta: 'En preparación', valor: fmt(eventos.filter(e => e.estatus === 'En preparación').length) },
      { etiqueta: 'Cerrados', valor: fmt(eventos.filter(e => e.estatus === 'Cerrado').length) },
    ]} />
  );

  if (subId === 'clientes-proyectos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Clientes y proyectos" flush>
          <DataTable keyOf={e => e.id} filas={eventos} columnas={[
            { titulo: 'Cliente', render: e => <b>{e.cliente}</b> },
            { titulo: 'Tipo de evento', render: e => e.tipoEvento },
            { titulo: 'Ubicación', render: e => e.ubicacion },
            { titulo: 'Fechas', render: e => `${e.fechaInicio} a ${e.fechaFin}` },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'reservas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Reservas" flush>
          <DataTable keyOf={r => r.id} filas={reservasConDetalle(o)} columnas={[
            { titulo: 'Evento', render: r => r.evento },
            { titulo: 'Cliente', render: r => r.cliente },
            { titulo: 'Activo', render: r => <b>{r.activo}</b> },
            { titulo: 'Estatus', render: r => <Etiqueta tono={r.estatus === 'Confirmado' ? 'ok' : r.estatus === 'Liberado' ? 'pend' : 'pend'}>{r.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'equipos-asignados') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Equipos asignados (paquetes y componentes)" flush>
          <DataTable keyOf={r => r.id} filas={reservasConDetalle(o)} columnas={[
            { titulo: 'Evento', render: r => r.evento },
            { titulo: 'Activo', render: r => <b>{r.activo}</b> },
            { titulo: 'Estatus', render: r => <Etiqueta tono="pend">{r.estatus}</Etiqueta> },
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
          <DataTable keyOf={e => e.id} filas={eventos} columnas={[
            { titulo: 'Evento', render: e => <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Users size={14} />{e.cliente}</div> },
            { titulo: 'Responsable', render: e => e.responsable },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'preparacion-validacion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Preparación y validación" flush>
          <DataTable keyOf={e => e.id} vacio="Sin eventos en preparación o validación." filas={[...eventosEnEstatus(o, 'En preparación'), ...eventosEnEstatus(o, 'En validación')]} columnas={[
            { titulo: 'Cliente', render: e => <b>{e.cliente}</b> },
            { titulo: 'Estatus', render: e => <Etiqueta tono="pend">{e.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'transporte') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Transporte" flush>
          <DataTable keyOf={m => m.id} filas={transportePorEvento()} columnas={[
            { titulo: 'Activo', render: m => <b>{m.activo}</b> },
            { titulo: 'Tipo', render: m => m.tipo },
            { titulo: 'Origen', render: m => m.ubicacionOrigen },
            { titulo: 'Destino', render: m => m.ubicacionDestino },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'instalacion-operacion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Instalación y operación" flush>
          <DataTable keyOf={e => e.id} vacio="Sin eventos en operación." filas={eventosEnEstatus(o, 'En operación')} columnas={[
            { titulo: 'Cliente', render: e => <b>{e.cliente}</b> },
            { titulo: 'Ubicación', render: e => e.ubicacion },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'desmontaje') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Desmontaje" flush>
          <DataTable keyOf={e => e.id} vacio="Sin eventos en desmontaje." filas={eventosEnEstatus(o, 'En desmontaje')} columnas={[
            { titulo: 'Cliente', render: e => <b>{e.cliente}</b> },
            { titulo: 'Ubicación', render: e => e.ubicacion },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'cierre-operativo') {
    const versiones = listaVersiones(o);
    return (
      <>
        {cabecera}
        <BentoItem size="strip"><Aviso tipo="info">El cierre operativo documenta retorno, inspección y reintegración o mantenimiento antes de dar por terminado el evento.</Aviso></BentoItem>
        <BentoItem size="full"><Card titulo="Historial de decisiones"><LineaTiempo versiones={versiones} /></Card></BentoItem>
      </>
    );
  }

  // calendario de eventos (por defecto) — también permite mover de estatus
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Calendario de eventos — mover de estatus" flush>
          <DataTable keyOf={e => e.id} filas={eventos} columnas={[
            { titulo: 'Cliente', render: e => <b>{e.cliente}</b> },
            { titulo: 'Fechas', render: e => `${e.fechaInicio} a ${e.fechaFin}` },
            { titulo: 'Estatus', render: e => (
              <div className="chips">
                {ESTATUS.map(s => (
                  <button key={s} className={`chip ${e.estatus === s ? 'is-on' : ''}`} onClick={() => avanzarEstatusEvento(e.id, s)}>{s}</button>
                ))}
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="strip"><Aviso tipo="info"><Truck size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />"Evento" aquí es siempre un evento audiovisual (congreso, expo, boda, concierto).</Aviso></BentoItem>
    </>
  );
}
