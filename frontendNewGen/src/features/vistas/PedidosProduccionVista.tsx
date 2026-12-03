import { AlertTriangle, Factory, PackageCheck, Truck } from 'lucide-react';
import { ordenesPorEtapa, pedidosConSemaforo } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, LABEL_SEMAFORO, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { mock } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function PedidosProduccionVista({ subId }: VistaProps) {
  const pedidos = pedidosConSemaforo();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Pedidos confirmados', valor: fmt(mock.pedidos.filter(p => p.estatus !== 'Cancelado').length), icono: <PackageCheck size={20} /> },
      { etiqueta: 'En producción', valor: fmt(mock.pedidos.filter(p => p.estatus === 'En producción').length), icono: <Factory size={20} /> },
      { etiqueta: 'Incidencias abiertas', valor: fmt(mock.incidenciasProduccion.length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Entregados', valor: fmt(mock.pedidos.filter(p => p.estatus === 'Entregado').length), icono: <Truck size={20} /> },
    ]} />
  );

  if (subId === 'fechas-comprometidas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Fechas comprometidas" flush>
          <DataTable keyOf={p => p.id} filas={pedidos} columnas={[
            { titulo: 'Pedido', render: p => <b>{p.id}</b> },
            { titulo: 'Cliente', render: p => mock.clientes.find(c => c.id === p.clienteId)?.nombre ?? p.clienteId },
            { titulo: 'Compromiso', render: p => p.fechaCompromiso },
            { titulo: 'Días para vencer', derecha: true, render: p => fmt(p.diasParaVencer) },
            { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{LABEL_SEMAFORO[p.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'estado-produccion') {
    const porEtapa = ordenesPorEtapa();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Órdenes por etapa"><BarChart data={porEtapa.map(e => ({ label: e.etapa, valores: [e.cantidad] }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Órdenes de producción" flush>
            <DataTable keyOf={o => o.id} filas={mock.ordenesProduccion} columnas={[
              { titulo: 'Pedido', render: o => o.pedidoId },
              { titulo: 'Etapa', render: o => <b>{o.etapa}</b> },
              { titulo: 'Responsable', render: o => o.responsable },
              { titulo: 'Estatus', render: o => <Etiqueta tono={o.estatus === 'Completada' ? 'ok' : o.estatus === 'Retrasada' ? 'alerta' : 'pend'}>{o.estatus}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'incidencias') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Incidencias de producción" flush>
          <DataTable keyOf={i => i.id} vacio="Sin incidencias registradas." filas={mock.incidenciasProduccion} columnas={[
            { titulo: 'Pedido', render: i => i.pedidoId },
            { titulo: 'Tipo', render: i => <Etiqueta tono="alerta">{i.tipo}</Etiqueta> },
            { titulo: 'Descripción', render: i => i.descripcion },
            { titulo: 'Fecha', render: i => i.fecha },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'entregas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Entregas" flush>
          <DataTable keyOf={p => p.id} filas={mock.pedidos} columnas={[
            { titulo: 'Pedido', render: p => <b>{p.id}</b> },
            { titulo: 'Cliente', render: p => mock.clientes.find(c => c.id === p.clienteId)?.nombre ?? p.clienteId },
            { titulo: 'Compromiso', render: p => p.fechaCompromiso },
            { titulo: 'Entrega real', render: p => p.fechaEntregaReal ?? '—' },
            { titulo: 'Estatus', render: p => <Etiqueta tono={p.estatus === 'Entregado' ? 'ok' : p.estatus === 'Cancelado' ? 'alerta' : 'pend'}>{p.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // pedidos confirmados (por defecto)
  const nivel = NIVEL_AUTORIZACION.compromiso_produccion;
  return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="alerta">Producción confirma capacidad, materiales y fechas antes de comprometer un pedido. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Pedidos confirmados" flush>
          <DataTable keyOf={p => p.id} filas={mock.pedidos.filter(p => p.estatus !== 'Cancelado')} columnas={[
            { titulo: 'Pedido', render: p => <b>{p.id}</b> },
            { titulo: 'Cliente', render: p => mock.clientes.find(c => c.id === p.clienteId)?.nombre ?? p.clienteId },
            { titulo: 'Descripción', render: p => p.descripcion },
            { titulo: 'Importe', derecha: true, render: p => fmtMXNCorto(p.importe) },
            { titulo: 'Estatus', render: p => <Etiqueta tono={p.estatus === 'Entregado' ? 'ok' : 'pend'}>{p.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
