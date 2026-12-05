import { AlertTriangle, CalendarClock, Repeat, Users } from 'lucide-react';
import { alertasSeguimiento, clasificacionPorCanal, clientesRecurrentesYRecompra, historialContacto, leadsConDetalle, proximasActividades, tasaConversionLeads } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { mock } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { DonutChart } from '../../ui/charts/charts';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoLead = (e: string) => (e === 'Convertido' ? 'ok' : e === 'Perdido' ? 'alerta' : 'pend');
const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function CrmVista({ subId }: VistaProps) {
  const leads = leadsConDetalle();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Leads abiertos', valor: fmt(leads.filter(l => l.estatus === 'Abierto').length), icono: <Users size={20} /> },
      { etiqueta: 'Convertidos', valor: fmt(leads.filter(l => l.estatus === 'Convertido').length) },
      { etiqueta: 'Tasa de conversión', valor: `${tasaConversionLeads().toFixed(0)}%` },
      { etiqueta: 'Clientes activos', valor: fmt(mock.clientes.filter(c => c.estatus === 'Activo').length) },
    ]} />
  );

  if (subId === 'clasificacion-canal') {
    const porCanal = clasificacionPorCanal();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Leads por canal de origen"><DonutChart datos={porCanal.map(c => ({ nombre: c.canal, valor: c.cantidad }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Clasificación" flush>
            <DataTable keyOf={l => l.id} filas={leads} columnas={[
              { titulo: 'Lead', render: l => <b>{l.cliente}</b> },
              { titulo: 'Canal', render: l => l.canalOrigen },
              { titulo: 'Clasificación', render: l => l.clasificacion },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'historial-contacto') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Historial de contacto" flush>
          <DataTable keyOf={l => l.id} filas={historialContacto()} columnas={[
            { titulo: 'Lead', render: l => <b>{l.cliente}</b> },
            { titulo: 'Canal', render: l => l.canalOrigen },
            { titulo: 'Fecha', render: l => l.fecha },
            { titulo: 'Estatus', render: l => <Etiqueta tono={tonoLead(l.estatus)}>{l.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'proximas-actividades') return (
    <>
      <Kpis items={[{ etiqueta: 'Actividades programadas', valor: fmt(proximasActividades().length), icono: <CalendarClock size={20} /> }]} />
      <BentoItem size="full">
        <Card titulo="Próximas actividades" flush>
          <DataTable keyOf={l => l.id} vacio="Sin actividades programadas." filas={proximasActividades()} columnas={[
            { titulo: 'Lead', render: l => <b>{l.cliente}</b> },
            { titulo: 'Próxima actividad', render: l => l.proximaActividad },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alertas-seguimiento') {
    const alertas = alertasSeguimiento();
    return (
      <>
        <Kpis items={[{ etiqueta: 'Leads sin cierre', valor: fmt(alertas.length), icono: <AlertTriangle size={20} /> }]} />
        <BentoItem size="full">
          <Card titulo="Alertas de seguimiento" flush>
            <DataTable keyOf={l => l.id} vacio="Sin leads en riesgo de perderse por falta de seguimiento." filas={alertas} columnas={[
              { titulo: 'Lead', render: l => <b>{l.cliente}</b> },
              { titulo: 'Días sin cierre', derecha: true, render: l => fmt(l.diasSinCierre) },
              { titulo: 'Semáforo', render: l => <Etiqueta tono={tonoNivel(l.semaforo)}>{l.semaforo}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'conversion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Conversión de leads" flush>
          <DataTable keyOf={l => l.id} filas={leads} columnas={[
            { titulo: 'Lead', render: l => <b>{l.cliente}</b> },
            { titulo: 'Canal', render: l => l.canalOrigen },
            { titulo: 'Estatus', render: l => <Etiqueta tono={tonoLead(l.estatus)}>{l.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'clientes-recurrentes') {
    const clientes = clientesRecurrentesYRecompra();
    return (
      <>
        <Kpis items={[{ etiqueta: 'Clientes con 2+ órdenes', valor: fmt(clientes.filter(c => c.recurrente).length), icono: <Repeat size={20} /> }]} />
        <BentoItem size="full">
          <Card titulo="Clientes recurrentes y recompra" flush>
            <DataTable keyOf={c => c.cliente} filas={clientes.filter(c => c.ordenes > 0)} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
              { titulo: 'Órdenes', derecha: true, render: c => fmt(c.ordenes) },
              { titulo: 'Recurrente', render: c => <Etiqueta tono={c.recurrente ? 'ok' : 'pend'}>{c.recurrente ? 'Sí' : 'No'}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // leads y solicitudes (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Leads y solicitudes" flush>
          <DataTable keyOf={l => l.id} filas={leads} columnas={[
            { titulo: 'Lead', render: l => <b>{l.cliente}</b> },
            { titulo: 'Canal', render: l => l.canalOrigen },
            { titulo: 'Fecha', render: l => l.fecha },
            { titulo: 'Clasificación', render: l => l.clasificacion },
            { titulo: 'Estatus', render: l => <Etiqueta tono={tonoLead(l.estatus)}>{l.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
