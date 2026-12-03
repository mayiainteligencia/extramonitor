import { Building2, Repeat, Target } from 'lucide-react';
import { clientesNuevosYRecurrentes, cotizacionesConSemaforo } from '../../application/planeacion/consultas';
import { diasEntre, LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function ClientesVista({ subId }: VistaProps) {
  const o = useOverrides();
  const nr = clientesNuevosYRecurrentes();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Clientes', valor: fmt(mock.clientes.length), icono: <Building2 size={20} /> },
      { etiqueta: 'Nuevos (90 días)', valor: fmt(nr.nuevos) },
      { etiqueta: 'Recurrentes', valor: fmt(nr.recurrentes), icono: <Repeat size={20} /> },
      { etiqueta: 'Proyectos contratados', valor: fmt(mock.pedidos.length), icono: <Target size={20} /> },
    ]} />
  );

  if (subId === 'historial-cotizaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Historial de cotizaciones" flush>
          <DataTable keyOf={c => c.id} filas={mock.cotizaciones} columnas={[
            { titulo: 'Cliente', render: c => <b>{mock.clientes.find(x => x.id === c.clienteId)?.nombre ?? c.clienteId}</b> },
            { titulo: 'Producto/servicio', render: c => c.productoServicio },
            { titulo: 'Importe', derecha: true, render: c => fmtMXNCorto(c.importe) },
            { titulo: 'Etapa', render: c => <Etiqueta tono="pend">{c.etapa}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'proyectos-contratados') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Proyectos contratados" flush>
          <DataTable keyOf={p => p.id} filas={mock.pedidos} columnas={[
            { titulo: 'Cliente', render: p => <b>{mock.clientes.find(c => c.id === p.clienteId)?.nombre ?? p.clienteId}</b> },
            { titulo: 'Descripción', render: p => p.descripcion },
            { titulo: 'Importe', derecha: true, render: p => fmtMXNCorto(p.importe) },
            { titulo: 'Estatus', render: p => <Etiqueta tono={p.estatus === 'Entregado' ? 'ok' : p.estatus === 'Cancelado' ? 'alerta' : 'pend'}>{p.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'frecuencia-compra') {
    const frecuencia = mock.clientes.map(c => ({ cliente: c.nombre, pedidos: mock.pedidos.filter(p => p.clienteId === c.id).length })).filter(f => f.pedidos > 0);
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Frecuencia de compra" flush>
            <DataTable keyOf={f => f.cliente} vacio="Sin pedidos registrados." filas={frecuencia} columnas={[
              { titulo: 'Cliente', render: f => <b>{f.cliente}</b> },
              { titulo: 'Pedidos', derecha: true, render: f => fmt(f.pedidos) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'oportunidades-pendientes') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Oportunidades pendientes" flush>
          <DataTable keyOf={op => op.id} filas={mock.oportunidades.filter(op => op.etapa !== 'Ganada' && op.etapa !== 'Perdida')} columnas={[
            { titulo: 'Cliente', render: op => <b>{mock.clientes.find(c => c.id === op.clienteId)?.nombre ?? op.clienteId}</b> },
            { titulo: 'Oportunidad', render: op => op.nombre },
            { titulo: 'Valor estimado', derecha: true, render: op => fmtMXNCorto(op.valorEstimado) },
            { titulo: 'Etapa', render: op => <Etiqueta tono="pend">{op.etapa}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alertas-inactividad') {
    const inactivos = mock.clientes.filter(c => {
      const ultimoPedido = mock.pedidos.filter(p => p.clienteId === c.id).sort((a, b) => b.fechaConfirmacion.localeCompare(a.fechaConfirmacion))[0];
      const ultimaCotizacion = mock.cotizaciones.filter(cz => cz.clienteId === c.id).sort((a, b) => b.fechaSolicitud.localeCompare(a.fechaSolicitud))[0];
      const ultimaFecha = [ultimoPedido?.fechaConfirmacion, ultimaCotizacion?.fechaSolicitud].filter(Boolean).sort().pop();
      return c.estatus === 'Activo' && (!ultimaFecha || diasEntre(ultimaFecha) > 60);
    });
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Clientes activos sin actividad reciente" flush>
            <DataTable keyOf={c => c.id} vacio="Sin alertas de inactividad." filas={inactivos} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.nombre}</b> },
              { titulo: 'Sector', render: c => c.sector },
              { titulo: 'Alerta', render: () => <Etiqueta tono={tonoNivel('rojo')}>{LABEL_SEMAFORO.rojo}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // base de clientes (por defecto)
  const cotizaciones = cotizacionesConSemaforo(o);
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Base de clientes" flush>
          <DataTable keyOf={c => c.id} filas={mock.clientes} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.nombre}</b> },
            { titulo: 'Sector', render: c => c.sector },
            { titulo: 'Ciudad', render: c => c.ciudad },
            { titulo: 'Cotizaciones', derecha: true, render: c => fmt(cotizaciones.filter(cz => cz.clienteId === c.id).length) },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Activo' ? 'ok' : 'pend'}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
