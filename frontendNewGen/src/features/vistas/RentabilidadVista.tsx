import { BadgeDollarSign, Boxes, RotateCcw, Wallet } from 'lucide-react';
import { capitalDeTrabajo, costosPorTipo, margenPorCliente, margenPorLinea, margenPorProducto, retrabajosYDevoluciones } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { mock } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

export function RentabilidadVista({ subId }: VistaProps) {
  const costos = costosPorTipo();
  const { noConformidadesAbiertas, devolucionesConsignacion } = retrabajosYDevoluciones();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Ventas totales', valor: fmtMXNCorto(mock.ventas.reduce((s, v) => s + v.importe, 0)), icono: <BadgeDollarSign size={20} /> },
      { etiqueta: 'Costos directos', valor: fmtMXNCorto(costos.find(c => c.tipo === 'Directo')?.monto ?? 0) },
      { etiqueta: 'Costos indirectos', valor: fmtMXNCorto(costos.find(c => c.tipo === 'Indirecto')?.monto ?? 0) },
      { etiqueta: 'Margen por proyecto', valor: 'pend', icono: <Wallet size={20} /> },
    ]} />
  );

  const avisoPend = (
    <BentoItem size="strip">
      <Aviso tipo="info">Margen: pend. No hay línea base ni costeo aprobado por Dirección para publicarlo como cifra de negocio. No se estima con datos sin autorizar.</Aviso>
    </BentoItem>
  );

  if (subId === 'margen-linea') {
    const margenes = margenPorLinea();
    return (
      <>
        {cabecera}
        {avisoPend}
        <BentoItem size="full">
          <Card titulo="Margen por línea" flush>
            <DataTable keyOf={m => m.linea} filas={margenes} columnas={[
              { titulo: 'Línea de negocio', render: m => <b>{m.linea}</b> },
              { titulo: 'Margen', render: () => <Etiqueta tono="pend">pend</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'margen-cliente') {
    const margenes = margenPorCliente();
    return (
      <>
        {cabecera}
        {avisoPend}
        <BentoItem size="full">
          <Card titulo="Margen por cliente" flush>
            <DataTable keyOf={m => m.cliente} filas={margenes} columnas={[
              { titulo: 'Cliente', render: m => <b>{m.cliente}</b> },
              { titulo: 'Margen', render: () => <Etiqueta tono="pend">pend</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'costos-directos-indirectos') return (
    <>
      {cabecera}
      <BentoItem size="full"><Card titulo="Costos directos e indirectos"><BarChart data={costos.map(c => ({ label: c.tipo, valores: [c.monto] }))} formato={fmtMXNCorto} /></Card></BentoItem>
    </>
  );

  if (subId === 'desviaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Desviaciones de costo por venta" flush>
          <DataTable keyOf={c => c.id} filas={mock.costos} columnas={[
            { titulo: 'Venta', render: c => c.ventaId },
            { titulo: 'Tipo', render: c => c.tipo },
            { titulo: 'Monto', derecha: true, render: c => fmtMXNCorto(c.monto) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'retrabajos-devoluciones') return (
    <>
      <Kpis items={[
        { etiqueta: 'No conformidades abiertas', valor: fmt(noConformidadesAbiertas), icono: <RotateCcw size={20} /> },
        { etiqueta: 'Devoluciones de consignación', valor: fmt(devolucionesConsignacion), icono: <Boxes size={20} /> },
      ]} />
      <BentoItem size="full">
        <Card titulo="No conformidades y devoluciones" flush>
          <DataTable keyOf={n => n.id} filas={mock.noConformidades} columnas={[
            { titulo: 'Descripción', render: n => n.descripcion },
            { titulo: 'Fecha', render: n => n.fecha },
            { titulo: 'Estatus', render: n => <Etiqueta tono={n.estatus === 'Cerrada' ? 'ok' : 'pend'}>{n.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'capital-trabajo') {
    capitalDeTrabajo();
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="info">Capital de trabajo: pend. Requiere integrar cuentas por cobrar y por pagar desde facturación electrónica antes de publicarse como cifra de negocio.</Aviso>
        </BentoItem>
      </>
    );
  }

  // margen por producto (por defecto)
  const margenes = margenPorProducto();
  return (
    <>
      {cabecera}
      {avisoPend}
      <BentoItem size="full">
        <Card titulo="Margen por producto" flush>
          <DataTable keyOf={m => m.producto} filas={margenes} columnas={[
            { titulo: 'Producto', render: m => <b>{m.producto}</b> },
            { titulo: 'Margen', render: () => <Etiqueta tono="pend">pend</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
