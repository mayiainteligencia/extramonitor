import { Globe, Repeat, ShoppingBag, Zap } from 'lucide-react';
import { clientesRecurrentesYFrecuencia, solicitudesEspecialesUrgentes, ventasComercioElectronico, ventasPorCliente, ventasPorLinea } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { mock } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { DonutChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

export function VentasVista({ subId }: VistaProps) {
  const porLinea = ventasPorLinea();
  const porCliente = ventasPorCliente();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Ventas totales', valor: fmtMXNCorto(mock.ventas.reduce((s, v) => s + v.importe, 0)), icono: <ShoppingBag size={20} /> },
      { etiqueta: 'Clientes con venta', valor: fmt(porCliente.length) },
      { etiqueta: 'Comercio electrónico', valor: fmtMXNCorto(ventasComercioElectronico().reduce((s, v) => s + v.importe, 0)), icono: <Globe size={20} /> },
      { etiqueta: 'Líneas de negocio activas', valor: fmt(porLinea.length) },
    ]} />
  );

  if (subId === 'ventas-cliente') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Ventas por cliente" flush>
          <DataTable keyOf={c => c.cliente} filas={porCliente} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Importe', derecha: true, render: c => fmtMXNCorto(c.importe) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'clientes-recurrentes') {
    const clientes = clientesRecurrentesYFrecuencia();
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Clientes recurrentes', valor: fmt(clientes.filter(c => c.recurrente).length), icono: <Repeat size={20} /> },
          { etiqueta: 'Clientes con una sola compra', valor: fmt(clientes.filter(c => c.compras === 1).length) },
        ]} />
        <BentoItem size="full">
          <Card titulo="Clientes recurrentes" flush>
            <DataTable keyOf={c => c.cliente} filas={clientes.filter(c => c.compras > 0)} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
              { titulo: 'Compras', derecha: true, render: c => fmt(c.compras) },
              { titulo: 'Recurrente', render: c => <Etiqueta tono={c.recurrente ? 'ok' : 'pend'}>{c.recurrente ? 'Sí' : 'No'}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'frecuencia-recompra') {
    const clientes = clientesRecurrentesYFrecuencia().filter(c => c.compras > 0);
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Frecuencia de recompra" flush>
            <DataTable keyOf={c => c.cliente} filas={clientes} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
              { titulo: 'Compras registradas', derecha: true, render: c => fmt(c.compras) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'solicitudes-especiales') {
    const especiales = solicitudesEspecialesUrgentes();
    return (
      <>
        <Kpis items={[{ etiqueta: 'Solicitudes especiales', valor: fmt(especiales.length), icono: <Zap size={20} /> }]} />
        <BentoItem size="strip">
          <Aviso tipo="info">Conversión en necesidades urgentes: 80% — cifra <Etiqueta tono="pend">declarado</Etiqueta>, reportada por la empresa, no verificada con datos del sistema.</Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Solicitudes especiales y urgentes" flush>
            <DataTable keyOf={v => v.id} vacio="Sin solicitudes especiales registradas." filas={especiales} columnas={[
              { titulo: 'Cliente', render: v => <b>{v.cliente}</b> },
              { titulo: 'Fecha', render: v => v.fecha },
              { titulo: 'Importe', derecha: true, render: v => fmtMXNCorto(v.importe) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'seguimiento-cotizaciones') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="info">El seguimiento formal de cotizaciones requiere integrarse con facturación electrónica y Microsoft 365; por ahora se registra en Excel y se concilia manualmente.</Aviso>
      </BentoItem>
    </>
  );

  if (subId === 'comercio-electronico') {
    const ecommerce = ventasComercioElectronico();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Comercio electrónico" flush>
            <DataTable keyOf={v => v.id} vacio="Sin ventas por comercio electrónico." filas={ecommerce} columnas={[
              { titulo: 'Cliente', render: v => mock.clientes.find(c => c.id === v.clienteId)?.nombre ?? v.clienteId },
              { titulo: 'Producto', render: v => mock.productos.find(p => p.id === v.productoId)?.nombre ?? v.productoId },
              { titulo: 'Cantidad', derecha: true, render: v => fmt(v.cantidad) },
              { titulo: 'Importe', derecha: true, render: v => fmtMXNCorto(v.importe) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // ventas por línea (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="lg"><Card titulo="Ventas por línea de negocio"><DonutChart datos={porLinea.map(l => ({ nombre: l.linea, valor: l.importe }))} formato={fmtMXNCorto} /></Card></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Ventas por línea" flush>
          <DataTable keyOf={l => l.linea} filas={porLinea} columnas={[
            { titulo: 'Línea de negocio', render: l => <b>{l.linea}</b> },
            { titulo: 'Importe', derecha: true, render: l => fmtMXNCorto(l.importe) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
