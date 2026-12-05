import { AlertTriangle, Boxes, CalendarClock, Wallet } from 'lucide-react';
import { alertasEjecutivo, devolucionesResumen, disponibilidadResumen, equiposReservadosYFueraDeAlmacen, eventosConDetalle, incidenciasConDetalle, indicadorPrincipal, rentabilidadResumenEjecutivo, utilizacionResumen } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function EjecutivaVista({ subId }: VistaProps) {
  const o = useOverrides();
  const { disponibles, reservados, enEvento } = disponibilidadResumen(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Disponibles', valor: fmt(disponibles), icono: <Boxes size={20} /> },
      { etiqueta: 'Reservados', valor: fmt(reservados) },
      { etiqueta: 'En evento', valor: fmt(enEvento), icono: <CalendarClock size={20} /> },
      { etiqueta: 'Devoluciones con diferencia', valor: fmt(devolucionesResumen().conDiferencia), icono: <AlertTriangle size={20} /> },
    ]} />
  );

  if (subId === 'indicadores-rectores') {
    const { pct, comprometidos, verificados } = indicadorPrincipal(o);
    return (
      <>
        <Kpis items={[
          { etiqueta: '% activos comprometidos verificados', valor: `${pct.toFixed(0)}%`, sub: `${fmt(verificados)} de ${fmt(comprometidos)} activos` },
        ]} />
        <BentoItem size="strip"><Aviso tipo="info">Este indicador siempre se acompaña de la conciliación de devoluciones y de los resultados económicos del evento — no se presenta solo.</Aviso></BentoItem>
      </>
    );
  }

  if (subId === 'disponibilidad') return (
    <Kpis items={[
      { etiqueta: 'Disponibles', valor: fmt(disponibles) },
      { etiqueta: 'Reservados', valor: fmt(reservados) },
      { etiqueta: 'En evento', valor: fmt(enEvento) },
    ]} />
  );

  if (subId === 'equipos-reservados-fuera') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Equipos reservados y fuera de almacén" flush>
          <DataTable keyOf={a => a.id} filas={equiposReservadosYFueraDeAlmacen(o)} columnas={[
            { titulo: 'Activo', render: a => <b>{a.nombre}</b> },
            { titulo: 'Categoría', render: a => a.categoria },
            { titulo: 'Estado', render: a => <Etiqueta tono="pend">{a.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'devoluciones') {
    const { esperadas, conDiferencia, conciliadas } = devolucionesResumen();
    return (
      <Kpis items={[
        { etiqueta: 'Esperadas', valor: fmt(esperadas) },
        { etiqueta: 'Con diferencia', valor: fmt(conDiferencia), icono: <AlertTriangle size={20} /> },
        { etiqueta: 'Conciliadas', valor: fmt(conciliadas) },
      ]} />
    );
  }

  if (subId === 'incidencias') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Incidencias" flush>
          <DataTable keyOf={i => i.id} filas={incidenciasConDetalle().filter(i => i.estatus !== 'Resuelta')} columnas={[
            { titulo: 'Tipo', render: i => i.tipo },
            { titulo: 'Descripción', render: i => i.descripcion },
            { titulo: 'Días abierta', derecha: true, render: i => fmt(i.diasAbierta) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'eventos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Eventos" flush>
          <DataTable keyOf={e => e.id} filas={eventosConDetalle(o)} columnas={[
            { titulo: 'Cliente', render: e => <b>{e.cliente}</b> },
            { titulo: 'Tipo de evento', render: e => e.tipoEvento },
            { titulo: 'Estatus', render: e => <Etiqueta tono="pend">{e.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'utilizacion') {
    const { total, enUso, pctUtilizacion } = utilizacionResumen();
    return (
      <Kpis items={[
        { etiqueta: 'Activos rentables', valor: fmt(total) },
        { etiqueta: 'En uso', valor: fmt(enUso) },
        { etiqueta: '% utilización', valor: `${pctUtilizacion.toFixed(0)}%` },
      ]} />
    );
  }

  if (subId === 'rentabilidad') {
    const { margenTotal, eventosConIngreso } = rentabilidadResumenEjecutivo();
    return (
      <Kpis items={[
        { etiqueta: 'Margen total (eventos con ingreso)', valor: fmtMXNCorto(margenTotal), icono: <Wallet size={20} /> },
        { etiqueta: 'Eventos con ingreso registrado', valor: fmt(eventosConIngreso) },
      ]} />
    );
  }

  if (subId === 'alertas') {
    const { devolucionesRiesgo, incidenciasAbiertas } = alertasEjecutivo(o);
    return (
      <>
        {cabecera}
        <BentoItem size="lg">
          <Card titulo="Devoluciones en riesgo" flush>
            <DataTable keyOf={d => d.id} vacio="Sin devoluciones en riesgo." filas={devolucionesRiesgo} columnas={[
              { titulo: 'Cliente', render: d => <b>{d.cliente}</b> },
              { titulo: 'Activo', render: d => d.activo },
              { titulo: 'Semáforo', render: d => <Etiqueta tono={tonoNivel(d.semaforo)}>{d.semaforo}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Incidencias abiertas" flush>
            <DataTable keyOf={i => i.id} vacio="Sin incidencias abiertas." filas={incidenciasAbiertas} columnas={[
              { titulo: 'Tipo', render: i => i.tipo },
              { titulo: 'Días abierta', derecha: true, render: i => fmt(i.diasAbierta) },
              { titulo: 'Semáforo', render: i => <Etiqueta tono={tonoNivel(i.semaforo)}>{i.semaforo}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // resumen (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">El personal valida y autoriza los movimientos de equipo — la IA detecta inconsistencias y emite alertas, pero no cierra diferencias físicas sin autorización.</Aviso></BentoItem>
    </>
  );
}
