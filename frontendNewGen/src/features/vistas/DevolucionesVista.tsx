import { AlertTriangle, ClipboardCheck, PackageCheck } from 'lucide-react';
import { devolucionesConSemaforo, diferenciasYFaltantes, incidenciasConDetalle, inspeccionesConDetalle } from '../../application/planeacion/consultas';
import { listaVersiones, useOverrides } from '../../infrastructure/planeacion/store';
import { fmt } from '../../domain/comun/formato';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');
const tonoResultado = (r: string) => (r === 'Conforme' ? 'ok' : r === 'Con daño' ? 'alerta' : 'pend');

export function DevolucionesVista({ subId }: VistaProps) {
  const o = useOverrides();
  const devoluciones = devolucionesConSemaforo(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Esperadas', valor: fmt(devoluciones.filter(d => d.estatus === 'Esperada').length), icono: <PackageCheck size={20} /> },
      { etiqueta: 'Con diferencia', valor: fmt(diferenciasYFaltantes(o).length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Conciliadas', valor: fmt(devoluciones.filter(d => d.estatus === 'Conciliada').length), icono: <ClipboardCheck size={20} /> },
      { etiqueta: 'Incidencias abiertas', valor: fmt(incidenciasConDetalle().filter(i => i.estatus !== 'Resuelta').length) },
    ]} />
  );

  if (subId === 'equipos-recibidos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Equipos recibidos" flush>
          <DataTable keyOf={d => d.id} vacio="Sin equipos recibidos todavía." filas={devoluciones.filter(d => d.fechaRecibida)} columnas={[
            { titulo: 'Cliente', render: d => <b>{d.cliente}</b> },
            { titulo: 'Activo', render: d => d.activo },
            { titulo: 'Fecha recibida', render: d => d.fechaRecibida },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'diferencias-faltantes') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Diferencias y faltantes" flush>
          <DataTable keyOf={d => d.id} vacio="Sin diferencias registradas." filas={diferenciasYFaltantes(o)} columnas={[
            { titulo: 'Cliente', render: d => <b>{d.cliente}</b> },
            { titulo: 'Activo', render: d => d.activo },
            { titulo: 'Estatus', render: d => <Etiqueta tono="alerta">{d.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'inspeccion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Inspección" flush>
          <DataTable keyOf={i => i.id} filas={inspeccionesConDetalle()} columnas={[
            { titulo: 'Activo', render: i => <b>{i.activo}</b> },
            { titulo: 'Fecha', render: i => i.fecha },
            { titulo: 'Responsable', render: i => i.responsable },
            { titulo: 'Resultado', render: i => <Etiqueta tono={tonoResultado(i.resultado)}>{i.resultado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'incidencias') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Incidencias" flush>
          <DataTable keyOf={i => i.id} filas={incidenciasConDetalle()} columnas={[
            { titulo: 'Tipo', render: i => i.tipo },
            { titulo: 'Descripción', render: i => i.descripcion },
            { titulo: 'Días abierta', derecha: true, render: i => fmt(i.diasAbierta) },
            { titulo: 'Semáforo', render: i => <Etiqueta tono={tonoNivel(i.semaforo)}>{i.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'aprobaciones') {
    const versiones = listaVersiones(o);
    return (
      <>
        {cabecera}
        <BentoItem size="strip"><Aviso tipo="alerta">La IA detecta inconsistencias y emite alertas, pero no cierra diferencias físicas sin autorización humana.</Aviso></BentoItem>
        <BentoItem size="full"><Card titulo="Aprobaciones"><LineaTiempo versiones={versiones} /></Card></BentoItem>
      </>
    );
  }

  // equipos esperados (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Equipos esperados" flush>
          <DataTable keyOf={d => d.id} filas={devoluciones.filter(d => d.estatus === 'Esperada')} columnas={[
            { titulo: 'Cliente', render: d => <b>{d.cliente}</b> },
            { titulo: 'Activo', render: d => d.activo },
            { titulo: 'Fecha esperada', render: d => d.fechaEsperada },
            { titulo: 'Semáforo', render: d => <Etiqueta tono={tonoNivel(d.semaforo)}>{d.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
