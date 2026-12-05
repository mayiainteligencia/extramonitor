import { AlertTriangle, Boxes, ClipboardList, Users } from 'lucide-react';
import { alertasYCausas, entregaATiempoVigente, indicadorRector, incidenciasConDetalle, pedidosConRiesgo, resumenClientes, resumenInventarios } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { LABEL_RIESGO } from '../../domain/planeacion/metricas';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoRiesgo = (n: 'verde' | 'amarillo' | 'rojo' | 'vencido') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function EjecutivaVista({ subId }: VistaProps) {
  const o = useOverrides();
  const pedidos = pedidosConRiesgo(o);
  const incidencias = incidenciasConDetalle();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Pedidos abiertos', valor: fmt(pedidos.filter(p => p.estado !== 'Cerrado').length), icono: <ClipboardList size={20} /> },
      { etiqueta: 'Pedidos en riesgo', valor: fmt(pedidos.filter(p => p.riesgo === 'rojo' || p.riesgo === 'vencido').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Clientes activos', valor: fmt(resumenClientes().filter(c => c.estatus === 'Activo').length), icono: <Users size={20} /> },
      { etiqueta: 'Productos en riesgo de faltante', valor: fmt(resumenInventarios().filter(p => p.semaforo !== 'verde').length), icono: <Boxes size={20} /> },
    ]} />
  );

  if (subId === 'indicador-rector') {
    const { pct, total, aTiempo } = indicadorRector();
    const vigente = entregaATiempoVigente();
    return (
      <>
        <Kpis items={[
          { etiqueta: '% entregados completos en fecha originalmente comprometida', valor: `${pct.toFixed(0)}%`, sub: `${fmt(aTiempo)} de ${fmt(total)} pedidos cerrados` },
          { etiqueta: '% a tiempo según fecha vigente autorizada', valor: `${vigente.toFixed(0)}%` },
        ]} />
        <BentoItem size="strip"><Aviso tipo="info">La plataforma nunca modifica la fecha prometida automáticamente para ocultar un incumplimiento: todo cambio queda autorizado y documentado en el historial.</Aviso></BentoItem>
      </>
    );
  }

  if (subId === 'pedidos-riesgo') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Pedidos en riesgo" flush>
          <DataTable keyOf={p => p.id} vacio="Sin pedidos en riesgo." filas={pedidos.filter(p => p.riesgo !== 'verde')} columnas={[
            { titulo: 'Pedido', render: p => <b>{p.id}</b> },
            { titulo: 'Cliente', render: p => p.cliente },
            { titulo: 'Estado', render: p => p.estado },
            { titulo: 'Riesgo', render: p => <Etiqueta tono={tonoRiesgo(p.riesgo)}>{LABEL_RIESGO[p.riesgo]}</Etiqueta> },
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
          <DataTable keyOf={i => i.id} vacio="Sin incidencias abiertas." filas={incidencias.filter(i => i.estatus !== 'Resuelta')} columnas={[
            { titulo: 'Pedido', render: i => i.pedidoId },
            { titulo: 'Cliente', render: i => i.cliente },
            { titulo: 'Tipo', render: i => i.tipo },
            { titulo: 'Días abierta', derecha: true, render: i => fmt(i.diasAbierta) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'clientes') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Clientes" flush>
          <DataTable keyOf={c => c.id} filas={resumenClientes()} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.nombre}</b> },
            { titulo: 'Tipo', render: c => c.tipo },
            { titulo: 'Pedidos', derecha: true, render: c => fmt(c.pedidos) },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Activo' ? 'ok' : 'pend'}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'inventarios') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Inventarios" flush>
          <DataTable keyOf={p => p.id} filas={resumenInventarios()} columnas={[
            { titulo: 'Producto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Stock', derecha: true, render: p => fmt(p.stock) },
            { titulo: 'Semáforo', render: p => <Etiqueta tono={p.semaforo === 'verde' ? 'ok' : p.semaforo === 'amarillo' ? 'pend' : 'alerta'}>{p.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alertas') {
    const alertas = alertasYCausas(o);
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Alertas" flush>
            <DataTable keyOf={p => p.id} vacio="Sin alertas activas." filas={alertas} columnas={[
              { titulo: 'Pedido', render: p => <b>{p.id}</b> },
              { titulo: 'Cliente', render: p => p.cliente },
              { titulo: 'Causa', render: p => p.causa },
              { titulo: 'Riesgo', render: p => <Etiqueta tono={tonoRiesgo(p.riesgo)}>{LABEL_RIESGO[p.riesgo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // resumen (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Pedidos por estado" flush>
          <DataTable keyOf={p => p.id} filas={pedidos} columnas={[
            { titulo: 'Pedido', render: p => <b>{p.id}</b> },
            { titulo: 'Cliente', render: p => p.cliente },
            { titulo: 'Estado', render: p => p.estado },
            { titulo: 'Riesgo', render: p => <Etiqueta tono={tonoRiesgo(p.riesgo)}>{LABEL_RIESGO[p.riesgo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
