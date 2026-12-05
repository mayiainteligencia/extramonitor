import { AlertTriangle, PackageCheck, Truck, Users } from 'lucide-react';
import type { EstadoPedido } from '../../domain/planeacion/types';
import { accionesYResponsables, confirmacionesEntrega, incidenciasConDetalle, pedidosEnEstado } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { avanzarEstadoPedido, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const ESTADOS: EstadoPedido[] = ['En preparación', 'Listo para despacho', 'En tránsito', 'Entregado', 'Entrega parcial', 'En incidencia', 'Cerrado'];

export function LogisticaVista({ subId }: VistaProps) {
  const o = useOverrides();
  const incidencias = incidenciasConDetalle();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'En preparación', valor: fmt(pedidosEnEstado(o, 'En preparación').length), icono: <Truck size={20} /> },
      { etiqueta: 'En tránsito', valor: fmt(pedidosEnEstado(o, 'En tránsito').length) },
      { etiqueta: 'Entregados', valor: fmt(pedidosEnEstado(o, 'Entregado').length), icono: <PackageCheck size={20} /> },
      { etiqueta: 'Incidencias abiertas', valor: fmt(incidencias.filter(i => i.estatus !== 'Resuelta').length), icono: <AlertTriangle size={20} /> },
    ]} />
  );

  if (subId === 'despacho') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Despacho" flush>
          <DataTable keyOf={p => p.id} vacio="Sin pedidos listos para despacho." filas={pedidosEnEstado(o, 'Listo para despacho')} columnas={[
            { titulo: 'Pedido', render: p => <b>{p.id}</b> },
            { titulo: 'Cliente', render: p => p.cliente },
            { titulo: 'Fecha prometida', render: p => p.fechaPrometida },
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
          <DataTable keyOf={p => p.id} vacio="Sin pedidos en tránsito." filas={pedidosEnEstado(o, 'En tránsito')} columnas={[
            { titulo: 'Pedido', render: p => <b>{p.id}</b> },
            { titulo: 'Cliente', render: p => p.cliente },
            { titulo: 'Fecha estimada', render: p => p.fechaEstimada },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'confirmacion-entrega') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Confirmación de entrega" flush>
          <DataTable keyOf={e => e.id} filas={confirmacionesEntrega()} columnas={[
            { titulo: 'Pedido', render: e => e.pedidoId },
            { titulo: 'Cliente', render: e => e.cliente },
            { titulo: 'Fecha', render: e => e.fecha },
            { titulo: 'Estatus', render: e => <Etiqueta tono={e.estatus === 'Confirmada' ? 'ok' : e.estatus === 'Parcial' ? 'alerta' : 'pend'}>{e.estatus}</Etiqueta> },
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
            { titulo: 'Pedido', render: i => i.pedidoId },
            { titulo: 'Cliente', render: i => i.cliente },
            { titulo: 'Tipo', render: i => i.tipo },
            { titulo: 'Descripción', render: i => i.descripcion },
            { titulo: 'Estatus', render: i => <Etiqueta tono={i.estatus === 'Resuelta' ? 'ok' : i.semaforo === 'rojo' ? 'alerta' : 'pend'}>{i.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'acciones-responsables') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Acciones y responsables" flush>
          <DataTable keyOf={a => a.id} filas={accionesYResponsables()} columnas={[
            { titulo: 'Pedido', render: a => a.pedido },
            { titulo: 'Acción', render: a => a.descripcion },
            { titulo: 'Responsable', render: a => <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Users size={14} />{a.responsable}</div> },
            { titulo: 'Estatus', render: a => <Etiqueta tono={a.estatus === 'Completada' ? 'ok' : 'pend'}>{a.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // preparación (por defecto) — también permite mover de estado
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Preparación — mover de estado" flush>
          <DataTable keyOf={p => p.id} filas={pedidosEnEstado(o, 'En preparación').concat(pedidosEnEstado(o, 'Pendiente de inventario'))} columnas={[
            { titulo: 'Pedido', render: p => <b>{p.id}</b> },
            { titulo: 'Cliente', render: p => p.cliente },
            { titulo: 'Estado', render: p => (
              <div className="chips">
                {ESTADOS.map(e => (
                  <button key={e} className={`chip ${p.estado === e ? 'is-on' : ''}`} onClick={() => avanzarEstadoPedido(p.id, e)}>{e}</button>
                ))}
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
