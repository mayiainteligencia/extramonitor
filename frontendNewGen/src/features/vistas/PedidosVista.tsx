import { AlertTriangle, CalendarClock, ClipboardList, PackageX } from 'lucide-react';
import { entregasAtrasadas, entregasParciales, entregasProximas, historialSeguimiento, pedidosConRiesgo, pedidosPorEstado } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { LABEL_RIESGO } from '../../domain/planeacion/metricas';
import { mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { DonutChart } from '../../ui/charts/charts';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoRiesgo = (n: 'verde' | 'amarillo' | 'rojo' | 'vencido') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function PedidosVista({ subId }: VistaProps) {
  const o = useOverrides();
  const pedidos = pedidosConRiesgo(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Pedidos abiertos', valor: fmt(pedidos.filter(p => p.estado !== 'Cerrado').length), icono: <ClipboardList size={20} /> },
      { etiqueta: 'Entregas próximas (5 días)', valor: fmt(entregasProximas(o).length), icono: <CalendarClock size={20} /> },
      { etiqueta: 'Entregas atrasadas', valor: fmt(entregasAtrasadas(o).length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Entregas parciales', valor: fmt(entregasParciales().length), icono: <PackageX size={20} /> },
    ]} />
  );

  if (subId === 'pedidos-por-estado') {
    const porEstado = pedidosPorEstado(o);
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Pedidos por estado"><DonutChart datos={porEstado.map(e => ({ nombre: e.estado, valor: e.cantidad }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Detalle" flush>
            <DataTable keyOf={e => e.estado} filas={porEstado} columnas={[
              { titulo: 'Estado', render: e => <b>{e.estado}</b> },
              { titulo: 'Pedidos', derecha: true, render: e => fmt(e.cantidad) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'entregas-proximas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Entregas próximas" flush>
          <DataTable keyOf={p => p.id} vacio="Sin entregas próximas." filas={entregasProximas(o)} columnas={[
            { titulo: 'Pedido', render: p => <b>{p.id}</b> },
            { titulo: 'Cliente', render: p => p.cliente },
            { titulo: 'Fecha prometida', render: p => p.fechaPrometida },
            { titulo: 'Días restantes', derecha: true, render: p => fmt(p.diasParaFecha) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'entregas-atrasadas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Entregas atrasadas" flush>
          <DataTable keyOf={p => p.id} vacio="Sin entregas atrasadas." filas={entregasAtrasadas(o)} columnas={[
            { titulo: 'Pedido', render: p => <b>{p.id}</b> },
            { titulo: 'Cliente', render: p => p.cliente },
            { titulo: 'Fecha prometida', render: p => p.fechaPrometida },
            { titulo: 'Riesgo', render: p => <Etiqueta tono={tonoRiesgo(p.riesgo)}>{LABEL_RIESGO[p.riesgo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'entregas-parciales') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Entregas parciales" flush>
          <DataTable keyOf={e => e.id} vacio="Sin entregas parciales registradas." filas={entregasParciales()} columnas={[
            { titulo: 'Pedido', render: e => e.pedidoId },
            { titulo: 'Cliente', render: e => e.cliente },
            { titulo: 'Entregado', derecha: true, render: e => fmt(e.cantidadEntregada) },
            { titulo: 'Total', derecha: true, render: e => fmt(e.cantidadTotal) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'historial-seguimiento') {
    const historial = historialSeguimiento(o);
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Historial de seguimiento" flush>
            <DataTable keyOf={b => b.id} vacio="Sin actividad registrada todavía en esta sesión." filas={historial} columnas={[
              { titulo: 'Autor', render: b => <b>{b.autor}</b> },
              { titulo: 'Mensaje', render: b => b.mensaje },
              { titulo: 'Fecha', render: b => new Date(b.fecha).toLocaleString('es-MX') },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // pedidos abiertos (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Pedidos abiertos" flush>
          <DataTable keyOf={p => p.id} filas={pedidos.filter(p => p.estado !== 'Cerrado')} columnas={[
            { titulo: 'Pedido', render: p => <b>{p.id}</b> },
            { titulo: 'Cliente', render: p => p.cliente },
            { titulo: 'Partidas', derecha: true, render: p => fmt(mock.partidas.filter(pt => pt.pedidoId === p.id).length) },
            { titulo: 'Estado', render: p => p.estado },
            { titulo: 'Fecha comprometida', render: p => p.fechaPrometida },
            { titulo: 'Responsable', render: p => p.responsable },
            { titulo: 'Riesgo', render: p => <Etiqueta tono={tonoRiesgo(p.riesgo)}>{LABEL_RIESGO[p.riesgo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
