import { BadgeDollarSign, Package, ShoppingBag, Users } from 'lucide-react';
import { kpisComerciales, ventasPorCanal, ventasPorModelo } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { mock } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart, DonutChart } from '../../ui/charts/charts';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

export function InteligenciaComercialVista({ subId }: VistaProps) {
  const com = kpisComerciales();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Unidades vendidas', valor: fmt(com.unidadesVendidas), icono: <Package size={20} /> },
      { etiqueta: 'Ingresos netos', valor: fmtMXNCorto(com.ingresosNetos), icono: <BadgeDollarSign size={20} /> },
      { etiqueta: 'Pedido promedio', valor: fmtMXNCorto(com.pedidoPromedio), icono: <ShoppingBag size={20} /> },
      { etiqueta: 'Clientes recurrentes', valor: fmt(com.clientesRecurrentes), icono: <Users size={20} /> },
    ]} />
  );

  if (subId === 'segmentacion') {
    const canales = ventasPorCanal();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Unidades por canal"><DonutChart datos={canales.map(c => ({ nombre: c.canal, valor: c.unidades }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Segmentación por canal" flush>
            <DataTable keyOf={c => c.canal} filas={canales} columnas={[
              { titulo: 'Canal', render: c => <b>{c.canal}</b> },
              { titulo: 'Unidades', derecha: true, render: c => fmt(c.unidades) },
              { titulo: 'Ingreso', derecha: true, render: c => fmtMXNCorto(c.ingreso) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'desempeno-modelo') {
    const modelos = ventasPorModelo();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Ingreso por modelo"><BarChart data={modelos.map(m => ({ label: m.modelo, valores: [m.ingreso] }))} formato={fmtMXNCorto} /></Card></BentoItem>
        <BentoItem size="full">
          <Card titulo="Detalle por modelo" flush>
            <DataTable keyOf={m => m.modelo} filas={modelos} columnas={[
              { titulo: 'Modelo', render: m => <b>{m.modelo}</b> },
              { titulo: 'Unidades', derecha: true, render: m => fmt(m.unidades) },
              { titulo: 'Ingreso', derecha: true, render: m => fmtMXNCorto(m.ingreso) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'desempeno-canal') {
    const canales = ventasPorCanal();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Ingreso por canal"><BarChart data={canales.map(c => ({ label: c.canal, valores: [c.ingreso] }))} formato={fmtMXNCorto} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'clientes-distribuidores') return (
    <>
      {cabecera}
      <BentoItem size="lg">
        <Card titulo="Clientes" flush>
          <DataTable keyOf={c => c.id} filas={mock.clientes} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.nombre}</b> },
            { titulo: 'Canal', render: c => c.canal },
            { titulo: 'Ciudad', render: c => c.ciudad },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Activo' ? 'ok' : 'pend'}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Distribuidores" flush>
          <DataTable keyOf={d => d.id} filas={mock.distribuidores} columnas={[
            { titulo: 'Distribuidor', render: d => <b>{d.nombre}</b> },
            { titulo: 'Zona', render: d => d.zona },
            { titulo: 'Estatus', render: d => <Etiqueta tono={d.estatus === 'Activo' ? 'ok' : 'pend'}>{d.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'resultados-periodo') {
    const porMes: Record<string, number> = {};
    mock.ventas.forEach(v => { const mes = v.fecha.slice(0, 7); porMes[mes] = (porMes[mes] ?? 0) + v.ingresoNeto; });
    const datos = Object.entries(porMes).sort(([a], [b]) => a.localeCompare(b)).map(([mes, total]) => ({ mes, total }));
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Ingreso por periodo"><BarChart data={datos.map(d => ({ label: d.mes, valores: [d.total] }))} formato={fmtMXNCorto} /></Card></BentoItem>
      </>
    );
  }

  // historial de ventas (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Historial de ventas" flush>
          <DataTable keyOf={v => v.id} filas={[...mock.ventas].sort((a, b) => b.fecha.localeCompare(a.fecha))} columnas={[
            { titulo: 'Fecha', render: v => v.fecha },
            { titulo: 'Modelo', render: v => <b>{mock.modelos.find(m => m.id === v.modeloId)?.nombre ?? v.modeloId}</b> },
            { titulo: 'Canal', render: v => v.canal },
            { titulo: 'Unidades', derecha: true, render: v => fmt(v.unidades) },
            { titulo: 'Ingreso neto', derecha: true, render: v => fmtMXNCorto(v.ingresoNeto) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
