import { Database, History, ShieldAlert } from 'lucide-react';
import { fuentesClientesDuplicados } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { getBitacora, mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const FUENTES = [
  { nombre: 'ERP interno', estado: 'Conectada' as const },
  { nombre: 'CONTPAQ', estado: 'Conectada' as const },
  { nombre: 'Excel (seguimiento comercial)', estado: 'Conciliando' as const },
];

export function DatosIntegracionVista({ subId }: VistaProps) {
  const o = useOverrides();
  const duplicados = fuentesClientesDuplicados();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Fuentes activas', valor: fmt(FUENTES.length), icono: <Database size={20} /> },
      { etiqueta: 'Clientes', valor: fmt(mock.clientes.length) },
      { etiqueta: 'Discrepancias detectadas', valor: fmt(duplicados.length), icono: <ShieldAlert size={20} /> },
      { etiqueta: 'Movimientos en bitácora', valor: fmt(getBitacora(o, 1000).length), icono: <History size={20} /> },
    ]} />
  );

  if (subId === 'consolidacion-clientes') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Consolidación de clientes" flush>
          <DataTable keyOf={c => c.id} filas={mock.clientes} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.nombre}</b> },
            { titulo: 'Sector', render: c => c.sector },
            { titulo: 'Origen', render: c => <Etiqueta tono="pend">{c.origen}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'cotizaciones-duplicadas') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="alerta">Las discrepancias entre fuentes se muestran como alertas, sin resolverlas automáticamente.</Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Clientes duplicados entre fuentes" flush>
          <DataTable keyOf={d => d.nombre} vacio="Sin duplicados detectados por el momento." filas={duplicados} columnas={[
            { titulo: 'Cliente', render: d => <b>{d.nombre}</b> },
            { titulo: 'Veces encontrado', derecha: true, render: d => fmt(d.veces) },
            { titulo: 'Alerta', render: () => <Etiqueta tono="alerta">Revisar manualmente</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'validacion-registros') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Validación de registros" flush>
          <DataTable keyOf={s => s.id} filas={mock.solicitudes} columnas={[
            { titulo: 'Solicitud', render: s => <b>{s.id}</b> },
            { titulo: 'Cliente', render: s => mock.clientes.find(c => c.id === s.clienteId)?.nombre ?? s.clienteId },
            { titulo: 'Origen', render: s => <Etiqueta tono="pend">{s.origen}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'auditoria-cambios') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Auditoría de cambios" flush>
          <DataTable keyOf={b => b.id} vacio="Sin movimientos registrados." filas={getBitacora(o, 100)} columnas={[
            { titulo: 'Fecha', render: b => b.fecha },
            { titulo: 'Autor', render: b => b.autor },
            { titulo: 'Rol', render: b => b.rol },
            { titulo: 'Movimiento', render: b => b.mensaje },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // fuentes (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Fuentes" flush>
          <DataTable keyOf={f => f.nombre} filas={FUENTES} columnas={[
            { titulo: 'Fuente', render: f => <b>{f.nombre}</b> },
            { titulo: 'Estado', render: f => <Etiqueta tono={f.estado === 'Conectada' ? 'ok' : 'pend'}>{f.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
