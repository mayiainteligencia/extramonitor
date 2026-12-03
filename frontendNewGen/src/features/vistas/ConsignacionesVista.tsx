import { Boxes, PackageCheck, Repeat, Truck } from 'lucide-react';
import type { EstatusConsignacion } from '../../domain/planeacion/types';
import { consignacionesConDetalle, consignacionesPorEstatus } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { avanzarEstatusConsignacion, mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { DonutChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const ESTATUS: EstatusConsignacion[] = ['Entregado', 'Confirmado', 'Conciliado', 'Facturado', 'Devuelto'];

export function ConsignacionesVista({ subId }: VistaProps) {
  const o = useOverrides();
  const consignaciones = consignacionesConDetalle(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Consignaciones activas', valor: fmt(consignaciones.filter(c => c.cantidadDisponible > 0).length), icono: <Boxes size={20} /> },
      { etiqueta: 'Unidades disponibles con cliente', valor: fmt(consignaciones.reduce((s, c) => s + c.cantidadDisponible, 0)) },
      { etiqueta: 'Conciliadas', valor: fmt(consignaciones.filter(c => c.estatus === 'Conciliado' || c.estatus === 'Facturado').length), icono: <PackageCheck size={20} /> },
      { etiqueta: 'Devueltas', valor: fmt(consignaciones.filter(c => c.estatus === 'Devuelto').length), icono: <Repeat size={20} /> },
    ]} />
  );

  if (subId === 'registro-entregas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Registro de entregas" flush>
          <DataTable keyOf={c => c.id} filas={consignaciones} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Producto', render: c => c.producto },
            { titulo: 'Cantidad entregada', derecha: true, render: c => fmt(c.cantidadEntregada) },
            { titulo: 'Fecha de entrega', render: c => c.fechaEntrega },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'reporte-consumo') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Reporte de consumo" flush>
          <DataTable keyOf={c => c.id} filas={consignaciones} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Producto', render: c => c.producto },
            { titulo: 'Entregado', derecha: true, render: c => fmt(c.cantidadEntregada) },
            { titulo: 'Consumido', derecha: true, render: c => fmt(c.cantidadConsumida) },
            { titulo: 'Disponible', derecha: true, render: c => fmt(c.cantidadDisponible) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'conciliacion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Conciliación — mover de estatus" flush>
          <DataTable keyOf={c => c.id} filas={consignaciones} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Producto', render: c => c.producto },
            { titulo: 'Estatus', render: c => (
              <div className="chips">
                {ESTATUS.map(e => (
                  <button key={e} className={`chip ${c.estatus === e ? 'is-on' : ''}`} onClick={() => avanzarEstatusConsignacion(c.id, e)}>{e}</button>
                ))}
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'facturacion-condiciones') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="info">La facturación de material consignado sigue las condiciones contractuales acordadas con cada cliente — no se factura por consumo estimado.</Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Facturación según condiciones" flush>
          <DataTable keyOf={c => c.id} vacio="Sin consignaciones listas para facturar." filas={consignaciones.filter(c => c.estatus === 'Conciliado' || c.estatus === 'Facturado')} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Producto', render: c => c.producto },
            { titulo: 'Consumido', derecha: true, render: c => fmt(c.cantidadConsumida) },
            { titulo: 'Valor estimado', derecha: true, render: c => fmtMXNCorto(c.cantidadConsumida * (mock.productos.find(p => p.id === c.productoId)?.precioLista ?? 0)) },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Facturado' ? 'ok' : 'pend'}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'reposicion-devolucion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Reposición o devolución" flush>
          <DataTable keyOf={c => c.id} filas={consignaciones.filter(c => c.cantidadDisponible > 0 || c.estatus === 'Devuelto')} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Producto', render: c => c.producto },
            { titulo: 'Disponible con cliente', derecha: true, render: c => fmt(c.cantidadDisponible) },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Devuelto' ? 'alerta' : 'pend'}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // material por cliente (por defecto)
  const porEstatus = consignacionesPorEstatus(o);
  return (
    <>
      {cabecera}
      <BentoItem size="lg"><Card titulo="Consignaciones por estatus"><DonutChart datos={porEstatus.map(e => ({ nombre: e.estatus, valor: e.cantidad }))} formato={v => `${v}`} /></Card></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Material por cliente" flush>
          <DataTable keyOf={c => c.id} filas={consignaciones} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Producto', render: c => c.producto },
            { titulo: 'Disponible', derecha: true, render: c => fmt(c.cantidadDisponible) },
            { titulo: 'Estatus', render: c => <Etiqueta tono="pend">{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
