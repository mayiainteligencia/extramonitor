import { AlertTriangle, Boxes, PackageSearch, Truck } from 'lucide-react';
import { abastecimientoPendiente, alertasInventario, disponibilidadPorPedidoProducto, existenciasConSemaforo, faltantes, inventarioComprometidoConDetalle, productosCriticos, reposicionYProveedores } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function InventariosVista({ subId }: VistaProps) {
  const o = useOverrides();
  const existencias = existenciasConSemaforo();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Productos', valor: fmt(existencias.length), icono: <Boxes size={20} /> },
      { etiqueta: 'Comprometidos', valor: fmt(inventarioComprometidoConDetalle().length) },
      { etiqueta: 'Faltantes', valor: fmt(faltantes().length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Productos críticos', valor: fmt(productosCriticos().length), icono: <PackageSearch size={20} /> },
    ]} />
  );

  if (subId === 'comprometido') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Inventario comprometido" flush>
          <DataTable keyOf={i => i.id} filas={inventarioComprometidoConDetalle()} columnas={[
            { titulo: 'Producto', render: i => <b>{i.producto}</b> },
            { titulo: 'Pedido', render: i => i.pedido },
            { titulo: 'Cantidad', derecha: true, render: i => fmt(i.cantidad) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'faltantes') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Faltantes" flush>
          <DataTable keyOf={p => p.id} vacio="Sin faltantes." filas={faltantes()} columnas={[
            { titulo: 'Producto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Stock', derecha: true, render: p => fmt(p.stock) },
            { titulo: 'Mínimo', derecha: true, render: p => fmt(p.stockMinimo) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'abastecimiento-pendiente') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Abastecimiento pendiente y órdenes de compra" flush>
          <DataTable keyOf={c => c.id} vacio="Sin órdenes de compra abiertas." filas={abastecimientoPendiente()} columnas={[
            { titulo: 'Producto', render: c => <b>{c.producto}</b> },
            { titulo: 'Proveedor', render: c => c.proveedor },
            { titulo: 'Entrega estimada', render: c => c.fechaEntregaEstimada },
            { titulo: 'Semáforo', render: c => <Etiqueta tono={tonoNivel(c.semaforo)}>{LABEL_SEMAFORO[c.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'productos-criticos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Productos críticos" flush>
          <DataTable keyOf={p => p.id} filas={productosCriticos()} columnas={[
            { titulo: 'Producto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Categoría', render: p => p.categoria },
            { titulo: 'Stock', derecha: true, render: p => fmt(p.stock) },
            { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{LABEL_SEMAFORO[p.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'disponibilidad-pedido-producto') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Disponibilidad por pedido y producto" flush>
          <DataTable keyOf={d => `${d.pedidoId}-${d.producto}`} filas={disponibilidadPorPedidoProducto(o)} columnas={[
            { titulo: 'Pedido', render: d => d.pedidoId },
            { titulo: 'Cliente', render: d => d.cliente },
            { titulo: 'Producto', render: d => d.producto },
            { titulo: 'Cantidad', derecha: true, render: d => fmt(d.cantidad) },
            { titulo: 'Disponible', render: d => <Etiqueta tono={d.disponible ? 'ok' : 'alerta'}>{d.disponible ? 'Sí' : 'No'}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alertas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Alertas de inventario" flush>
          <DataTable keyOf={p => p.id} vacio="Sin alertas de inventario." filas={alertasInventario()} columnas={[
            { titulo: 'Producto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Stock', derecha: true, render: p => fmt(p.stock) },
            { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{LABEL_SEMAFORO[p.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'reposicion-proveedores') {
    const recomendaciones = reposicionYProveedores();
    return (
      <>
        {cabecera}
        <BentoItem size="strip"><Aviso tipo="alerta">Las recomendaciones de reposición son un borrador: requieren validación de Almacén y compras antes de convertirse en una orden de compra.</Aviso></BentoItem>
        <BentoItem size="full">
          <Card titulo="Reposición y proveedores" flush>
            <DataTable keyOf={r => r.producto} filas={recomendaciones} columnas={[
              { titulo: 'Producto', render: r => <b>{r.producto}</b> },
              { titulo: 'Stock', derecha: true, render: r => fmt(r.stock) },
              { titulo: 'Mínimo', derecha: true, render: r => fmt(r.minimo) },
              { titulo: 'Proveedor', render: r => r.proveedor },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // existencias (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Existencias" flush>
          <DataTable keyOf={p => p.id} filas={existencias} columnas={[
            { titulo: 'Producto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Categoría', render: p => p.categoria },
            { titulo: 'Precio', derecha: true, render: p => fmtMXNCorto(p.precio) },
            { titulo: 'Stock', derecha: true, render: p => fmt(p.stock) },
            { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{LABEL_SEMAFORO[p.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="strip"><Aviso tipo="info"><Truck size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />No se afirma que los productos cumplen la NOM-017-STPS-2024 ni ninguna certificación.</Aviso></BentoItem>
    </>
  );
}
