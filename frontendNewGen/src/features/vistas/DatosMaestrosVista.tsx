import { Database, ShieldAlert, Users } from 'lucide-react';
import { clientesDuplicados, fuentesDatos } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { mock } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

export function DatosMaestrosVista({ subId }: VistaProps) {
  const fuentes = fuentesDatos();
  const duplicados = clientesDuplicados();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Fuentes activas', valor: fmt(fuentes.length), icono: <Database size={20} /> },
      { etiqueta: 'Clientes', valor: fmt(mock.clientes.length), icono: <Users size={20} /> },
      { etiqueta: 'Productos', valor: fmt(mock.productos.length) },
      { etiqueta: 'Discrepancias detectadas', valor: fmt(duplicados.length), icono: <ShieldAlert size={20} /> },
    ]} />
  );

  if (subId === 'productos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Productos" flush>
          <DataTable keyOf={p => p.id} filas={mock.productos} columnas={[
            { titulo: 'Producto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Línea', render: p => p.linea },
            { titulo: 'Unidad', render: p => p.unidad },
            { titulo: 'Origen', render: p => <Etiqueta tono="pend">{p.origen}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'materiales') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Materiales" flush>
          <DataTable keyOf={m => m.id} filas={mock.materiales} columnas={[
            { titulo: 'Material', render: m => <b>{m.nombre}</b> },
            { titulo: 'Unidad', render: m => m.unidad },
            { titulo: 'Crítico', render: m => m.critico ? <Etiqueta tono="alerta">Sí</Etiqueta> : <Etiqueta tono="pend">No</Etiqueta> },
            { titulo: 'Origen', render: m => <Etiqueta tono="pend">{m.origen}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'proveedores') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Proveedores" flush>
          <DataTable keyOf={p => p.id} filas={mock.proveedores} columnas={[
            { titulo: 'Proveedor', render: p => <b>{p.nombre}</b> },
            { titulo: 'Tiempo de entrega', derecha: true, render: p => `${fmt(p.tiempoEntregaDias)} días` },
            { titulo: 'Origen', render: p => <Etiqueta tono="pend">{p.origen}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'fuentes') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Fuentes" flush>
          <DataTable keyOf={f => f.nombre} filas={fuentes} columnas={[
            { titulo: 'Fuente', render: f => <b>{f.nombre}</b> },
            { titulo: 'Estado', render: f => <Etiqueta tono={f.estado === 'Conectada' ? 'ok' : 'pend'}>{f.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="strip"><Aviso tipo="info">No hay ERP integrado: Microsoft 365, facturación electrónica y Excel se concilian manualmente mientras tanto.</Aviso></BentoItem>
    </>
  );

  if (subId === 'reglas-responsables') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Reglas y responsables de actualización" flush>
          <DataTable keyOf={f => f.nombre} filas={fuentes} columnas={[
            { titulo: 'Fuente', render: f => <b>{f.nombre}</b> },
            { titulo: 'Responsable de actualización', render: () => 'Administración' },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="strip">
        <Aviso tipo="alerta">Las discrepancias entre fuentes se muestran como alertas, sin resolverlas automáticamente.</Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Clientes duplicados entre fuentes" flush>
          <DataTable keyOf={d => d.nombre} vacio="Sin duplicados detectados por el momento." filas={duplicados} columnas={[
            { titulo: 'Cliente', render: d => <b>{d.nombre}</b> },
            { titulo: 'Veces encontrado', derecha: true, render: d => fmt(d.veces) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // clientes (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Clientes" flush>
          <DataTable keyOf={c => c.id} filas={mock.clientes} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.nombre}</b> },
            { titulo: 'Sector', render: c => c.sector },
            { titulo: 'Ciudad', render: c => c.ciudad },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Activo' ? 'ok' : 'pend'}>{c.estatus}</Etiqueta> },
            { titulo: 'Origen', render: c => <Etiqueta tono="pend">{c.origen}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
