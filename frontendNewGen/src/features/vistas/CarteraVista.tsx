import { AlertTriangle, Repeat, Shuffle, Users } from 'lucide-react';
import { aseguradorasYRamos, calendarioVencimientos, clientesConPolizas, historialContacto, oportunidadesVentaCruzada, polizasConDetalle, retencionCartera } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function CarteraVista({ subId }: VistaProps) {
  const polizas = polizasConDetalle();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Clientes activos', valor: fmt(clientesConPolizas().filter(c => c.estatus === 'Activo').length), icono: <Users size={20} /> },
      { etiqueta: 'Pólizas activas', valor: fmt(polizas.filter(p => p.estatus === 'Activa').length) },
      { etiqueta: 'Renovaciones en riesgo', valor: fmt(polizas.filter(p => p.semaforo !== 'verde' && p.estatus !== 'Cancelada').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Tasa de retención', valor: `${retencionCartera().toFixed(0)}%` },
    ]} />
  );

  if (subId === 'polizas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Pólizas" flush>
          <DataTable keyOf={p => p.id} filas={polizas} columnas={[
            { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
            { titulo: 'Número', render: p => p.numero },
            { titulo: 'Ramo', render: p => p.ramo },
            { titulo: 'Prima', derecha: true, render: p => fmtMXNCorto(p.prima) },
            { titulo: 'Estatus', render: p => <Etiqueta tono={p.estatus === 'Activa' ? 'ok' : p.estatus === 'Por vencer' ? 'pend' : 'alerta'}>{p.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'aseguradoras-ramos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Aseguradoras y ramos" flush>
          <DataTable keyOf={a => a.id} filas={aseguradorasYRamos()} columnas={[
            { titulo: 'Aseguradora', render: a => <b>{a.nombre}</b> },
            { titulo: 'Ramos', render: a => a.ramos.join(', ') },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'calendario-vencimientos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Calendario de vencimientos" flush>
          <DataTable keyOf={p => p.id} filas={calendarioVencimientos()} columnas={[
            { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
            { titulo: 'Vence', render: p => p.vigenciaFin },
            { titulo: 'Días para vencer', derecha: true, render: p => fmt(p.diasParaVencer) },
            { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{p.semaforo} (alerta a 60 y 30 días)</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'estado-renovacion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Estado de renovación y responsable" flush>
          <DataTable keyOf={p => p.id} filas={polizas} columnas={[
            { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
            { titulo: 'Estado de renovación', render: p => <Etiqueta tono={p.estadoRenovacion === 'Renovada' ? 'ok' : p.estadoRenovacion === 'Perdida' ? 'alerta' : 'pend'}>{p.estadoRenovacion}</Etiqueta> },
            { titulo: 'Responsable', render: p => p.responsable },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'historial-contacto') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Historial de contacto" flush>
          <DataTable keyOf={c => c.id} filas={historialContacto()} columnas={[
            { titulo: 'Cliente / prospecto', render: c => <b>{c.nombre}</b> },
            { titulo: 'Medio', render: c => c.medio },
            { titulo: 'Fecha', render: c => c.fecha },
            { titulo: 'Nota', render: c => c.nota },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'oportunidades-venta-cruzada') return (
    <>
      <Kpis items={[{ etiqueta: 'Oportunidades de venta cruzada', valor: fmt(oportunidadesVentaCruzada().length), icono: <Shuffle size={20} /> }]} />
      <BentoItem size="full">
        <Card titulo="Oportunidades complementarias y venta cruzada" flush>
          <DataTable keyOf={c => c.cliente} vacio="Sin oportunidades detectadas." filas={oportunidadesVentaCruzada()} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Ramos actuales', render: c => c.ramosActuales.join(', ') },
            { titulo: 'Ramos faltantes', render: c => c.ramosFaltantes.join(', ') },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'retencion') return (
    <>
      <Kpis items={[{ etiqueta: 'Tasa de retención', valor: `${retencionCartera().toFixed(0)}%`, icono: <Repeat size={20} /> }]} />
    </>
  );

  // clientes (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Clientes" flush>
          <DataTable keyOf={c => c.id} filas={clientesConPolizas()} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.nombre}</b> },
            { titulo: 'Tipo', render: c => c.tipo },
            { titulo: 'Pólizas', derecha: true, render: c => fmt(c.polizas) },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Activo' ? 'ok' : 'pend'}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
