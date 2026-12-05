import { AlertTriangle, Repeat, Star, Users } from 'lucide-react';
import { clientesConPedidosEnRiesgo, cumplimientoPorCuenta, historialYFrecuenciaCompra, incidenciasRecurrentesPorCliente, pedidosPorCliente, proyectosEspeciales, recurrencia } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { listaVersiones, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

export function ComercialVista({ subId }: VistaProps) {
  const o = useOverrides();
  const porCliente = pedidosPorCliente(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Clientes con pedidos', valor: fmt(porCliente.filter(c => c.pedidos > 0).length), icono: <Users size={20} /> },
      { etiqueta: 'Clientes con pedidos en riesgo', valor: fmt(clientesConPedidosEnRiesgo(o).length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Incidencias recurrentes', valor: fmt(incidenciasRecurrentesPorCliente().length) },
      { etiqueta: 'Proyectos especiales', valor: fmt(proyectosEspeciales(o).length), icono: <Star size={20} /> },
    ]} />
  );

  if (subId === 'cumplimiento-cuenta') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Cumplimiento por cuenta" flush>
          <DataTable keyOf={c => c.cliente} filas={cumplimientoPorCuenta(o)} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Pedidos', derecha: true, render: c => fmt(c.pedidos) },
            { titulo: 'Cerrados', derecha: true, render: c => fmt(c.cerrados) },
            { titulo: 'Con incidencia', derecha: true, render: c => fmt(c.conIncidencia) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'incidencias-recurrentes') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Incidencias recurrentes" flush>
          <DataTable keyOf={c => c.cliente} vacio="Sin clientes con incidencias recurrentes." filas={incidenciasRecurrentesPorCliente()} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Incidencias', derecha: true, render: c => fmt(c.incidencias) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'clientes-riesgo') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Clientes con pedidos en riesgo" flush>
          <DataTable keyOf={c => c.cliente} vacio="Sin clientes con pedidos en riesgo." filas={clientesConPedidosEnRiesgo(o)} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Pedidos en riesgo', derecha: true, render: c => fmt(c.pedidos) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'historial-frecuencia') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Historial y frecuencia de compra" flush>
          <DataTable keyOf={c => c.cliente} filas={historialYFrecuenciaCompra()} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Pedidos', derecha: true, render: c => fmt(c.pedidos) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'recurrencia') {
    const clientes = recurrencia();
    return (
      <>
        <Kpis items={[{ etiqueta: 'Clientes recurrentes', valor: fmt(clientes.filter(c => c.recurrente).length), icono: <Repeat size={20} /> }]} />
        <BentoItem size="full">
          <Card titulo="Recurrencia" flush>
            <DataTable keyOf={c => c.cliente} filas={clientes.filter(c => c.pedidos > 0)} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
              { titulo: 'Pedidos', derecha: true, render: c => fmt(c.pedidos) },
              { titulo: 'Recurrente', render: c => <Etiqueta tono={c.recurrente ? 'ok' : 'pend'}>{c.recurrente ? 'Sí' : 'No'}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'compromisos') {
    const versiones = listaVersiones(o);
    return (
      <>
        {cabecera}
        <BentoItem size="strip"><Aviso tipo="alerta">Los cambios a compromisos contractuales con el cliente requieren autorización humana y quedan documentados en el historial.</Aviso></BentoItem>
        <BentoItem size="full"><Card titulo="Compromisos"><LineaTiempo versiones={versiones} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'proyectos-especiales') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">Los proyectos especiales tienen condiciones distintas a un pedido convencional y no recorren necesariamente las mismas etapas.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Proyectos especiales" flush>
          <DataTable keyOf={p => p.id} vacio="Sin proyectos especiales activos." filas={proyectosEspeciales(o)} columnas={[
            { titulo: 'Pedido', render: p => <b>{p.id}</b> },
            { titulo: 'Cliente', render: p => p.cliente },
            { titulo: 'Estado', render: p => p.estado },
            { titulo: 'Fecha prometida', render: p => p.fechaPrometida },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // pedidos por cliente (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Pedidos por cliente" flush>
          <DataTable keyOf={c => c.cliente} filas={porCliente} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Pedidos', derecha: true, render: c => fmt(c.pedidos) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
