import { AlertTriangle, Boxes, PackageSearch } from 'lucide-react';
import { alertasInventario, catalogoProductos, existenciasConSemaforo, faltantes, movimientosConDetalle, productosComprometidos, recomendacionesReposicion, rotacionYValorInventario } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function InventariosVista({ subId }: VistaProps) {
  const existencias = existenciasConSemaforo();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Productos activos', valor: fmt(catalogoProductos().filter(p => p.activo).length), icono: <Boxes size={20} /> },
      { etiqueta: 'Comprometidos', valor: fmt(productosComprometidos().length) },
      { etiqueta: 'Faltantes', valor: fmt(faltantes().length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Sin fotografía válida', valor: fmt(existencias.filter(p => !p.fotografiaValida).length), icono: <PackageSearch size={20} /> },
    ]} />
  );

  if (subId === 'existencias') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Existencias" flush>
          <DataTable keyOf={p => p.id} filas={existencias} columnas={[
            { titulo: 'Producto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Categoría', render: p => p.categoria },
            { titulo: 'Stock', derecha: true, render: p => fmt(p.stock) },
            { titulo: 'Mínimo', derecha: true, render: p => fmt(p.stockMinimo) },
            { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{LABEL_SEMAFORO[p.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'comprometidos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Productos comprometidos" flush>
          <DataTable keyOf={m => m.id} vacio="Sin productos comprometidos." filas={productosComprometidos()} columnas={[
            { titulo: 'Producto', render: m => <b>{m.producto}</b> },
            { titulo: 'Orden', render: m => m.ordenId },
            { titulo: 'Cantidad', derecha: true, render: m => fmt(m.cantidad) },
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

  if (subId === 'movimientos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Movimientos" flush>
          <DataTable keyOf={m => m.id} filas={movimientosConDetalle()} columnas={[
            { titulo: 'Producto', render: m => <b>{m.producto}</b> },
            { titulo: 'Tipo', render: m => m.tipoMovimiento },
            { titulo: 'Cantidad', derecha: true, render: m => fmt(m.cantidad) },
            { titulo: 'Fecha', render: m => m.fecha },
            { titulo: 'Responsable', render: m => m.responsable },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'reposicion') {
    const recomendaciones = recomendacionesReposicion();
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Las cantidades sugeridas son un borrador: requieren validación antes de convertirse en una orden de compra.</Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Reposición sugerida" flush>
            <DataTable keyOf={r => r.producto} vacio="Sin reposición sugerida por el momento." filas={recomendaciones} columnas={[
              { titulo: 'Producto', render: r => <b>{r.producto}</b> },
              { titulo: 'Stock', derecha: true, render: r => fmt(r.stock) },
              { titulo: 'Mínimo', derecha: true, render: r => fmt(r.minimo) },
              { titulo: 'Cantidad sugerida', derecha: true, render: r => fmt(r.cantidadSugerida) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'alertas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Alertas de inventario" flush>
          <DataTable keyOf={p => p.id} vacio="Sin alertas de inventario." filas={alertasInventario()} columnas={[
            { titulo: 'Producto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Stock', derecha: true, render: p => fmt(p.stock) },
            { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{LABEL_SEMAFORO[p.semaforo]}</Etiqueta> },
            { titulo: 'Fotografía válida', render: p => <Etiqueta tono={p.fotografiaValida ? 'ok' : 'alerta'}>{p.fotografiaValida ? 'Sí' : 'No'}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'rotacion-valor') {
    const { valorTotal, rotacion, diasInventario } = rotacionYValorInventario();
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Valor de inventario', valor: fmtMXNCorto(valorTotal), icono: <Boxes size={20} /> },
          { etiqueta: 'Rotación', valor: rotacion.toFixed(2) },
          { etiqueta: 'Días de inventario', valor: fmt(Math.round(diasInventario)) },
        ]} />
        <BentoItem size="full"><Card titulo="Existencias por categoría"><BarChart data={['Refacción', 'Llanta'].map(cat => ({ label: cat, valores: [existencias.filter(p => p.categoria === cat).reduce((s, p) => s + p.stock, 0)] }))} formato={v => `${v}`} /></Card></BentoItem>
      </>
    );
  }

  // catálogo de productos (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Catálogo de productos" flush>
          <DataTable keyOf={p => p.id} filas={catalogoProductos()} columnas={[
            { titulo: 'Código', render: p => <b>{p.codigo}</b> },
            { titulo: 'Producto', render: p => p.nombre },
            { titulo: 'Categoría', render: p => p.categoria },
            { titulo: 'Precio', derecha: true, render: p => fmtMXNCorto(p.precio) },
            { titulo: 'Activo', render: p => <Etiqueta tono={p.activo ? 'ok' : 'pend'}>{p.activo ? 'Sí' : 'No'}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
