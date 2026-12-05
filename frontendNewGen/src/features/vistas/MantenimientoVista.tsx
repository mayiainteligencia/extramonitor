import { Repeat, ShieldCheck, Wrench } from 'lucide-react';
import { antecedentesDeServicio, instalacionesRegistradas, oportunidadesDeRecurrencia, serviciosPosterioresConDetalle } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

export function MantenimientoVista({ subId }: VistaProps) {
  const servicios = serviciosPosterioresConDetalle();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Instalaciones registradas', valor: fmt(instalacionesRegistradas().length), icono: <Wrench size={20} /> },
      { etiqueta: 'Servicios programados', valor: fmt(servicios.filter(s => s.estatus === 'Programado').length) },
      { etiqueta: 'Servicios realizados', valor: fmt(servicios.filter(s => s.estatus === 'Realizado').length), icono: <ShieldCheck size={20} /> },
      { etiqueta: 'Clientes con recurrencia', valor: fmt(oportunidadesDeRecurrencia().length), icono: <Repeat size={20} /> },
    ]} />
  );

  if (subId === 'inspecciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Inspecciones" flush>
          <DataTable keyOf={s => s.id} filas={servicios.filter(s => s.tipo === 'Inspección')} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Fecha', render: s => s.fecha },
            { titulo: 'Estatus', render: s => <Etiqueta tono={s.estatus === 'Realizado' ? 'ok' : 'pend'}>{s.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'reparaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Reparaciones" flush>
          <DataTable keyOf={s => s.id} filas={servicios.filter(s => s.tipo === 'Reparación')} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Fecha', render: s => s.fecha },
            { titulo: 'Estatus', render: s => <Etiqueta tono={s.estatus === 'Realizado' ? 'ok' : 'pend'}>{s.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'reconfiguraciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Reconfiguraciones" flush>
          <DataTable keyOf={s => s.id} filas={servicios.filter(s => s.tipo === 'Reconfiguración')} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Fecha', render: s => s.fecha },
            { titulo: 'Estatus', render: s => <Etiqueta tono={s.estatus === 'Realizado' ? 'ok' : 'pend'}>{s.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'antecedentes-servicio') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Antecedentes de servicio" flush>
          <DataTable keyOf={a => a.cliente} filas={antecedentesDeServicio()} columnas={[
            { titulo: 'Cliente', render: a => <b>{a.cliente}</b> },
            { titulo: 'Servicios registrados', derecha: true, render: a => fmt(a.cantidad) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'oportunidades-recurrencia') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Oportunidades de recurrencia" flush>
          <DataTable keyOf={c => c.cliente} filas={oportunidadesDeRecurrencia()} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Proyectos y servicios', derecha: true, render: c => fmt(c.cantidad) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // instalaciones registradas (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Instalaciones registradas" flush>
          <DataTable keyOf={i => i.id} filas={instalacionesRegistradas()} columnas={[
            { titulo: 'Cliente', render: i => <b>{i.cliente}</b> },
            { titulo: 'Fecha', render: i => i.fecha },
            { titulo: 'Dirección', render: i => i.direccion },
            { titulo: 'Estatus', render: i => <Etiqueta tono={i.estatus === 'Concluida' ? 'ok' : 'pend'}>{i.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
