import { AlertTriangle, Boxes, FileText, Repeat } from 'lucide-react';
import { clienteYTipoEvento, disponibilidadResumen, oportunidadesConDetalle, paquetesConDetalle, propuestasConDetalle, reservasConDetalle, seguimientoOportunidades } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoEstatus = (e: string) => (e === 'Ganada' ? 'ok' : e === 'Perdida' ? 'alerta' : 'pend');
const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function ComercialVista({ subId }: VistaProps) {
  const o = useOverrides();
  const oportunidades = oportunidadesConDetalle();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Oportunidades activas', valor: fmt(oportunidades.filter(op => op.estatus !== 'Ganada' && op.estatus !== 'Perdida').length), icono: <FileText size={20} /> },
      { etiqueta: 'Propuestas aceptadas', valor: fmt(propuestasConDetalle().filter(c => c.estatus === 'Aceptada').length) },
      { etiqueta: 'En riesgo de seguimiento', valor: fmt(seguimientoOportunidades().filter(s => s.semaforo !== 'verde').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Activos disponibles', valor: fmt(disponibilidadResumen(o).disponibles), icono: <Boxes size={20} /> },
    ]} />
  );

  if (subId === 'disponibilidad-fecha') {
    const { disponibles, reservados, enEvento } = disponibilidadResumen(o);
    return (
      <Kpis items={[
        { etiqueta: 'Disponibles', valor: fmt(disponibles) },
        { etiqueta: 'Reservados', valor: fmt(reservados) },
        { etiqueta: 'En evento', valor: fmt(enEvento) },
      ]} />
    );
  }

  if (subId === 'paquetes') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Paquetes" flush>
          <DataTable keyOf={p => p.id} filas={paquetesConDetalle()} columnas={[
            { titulo: 'Paquete', render: p => <b>{p.nombre}</b> },
            { titulo: 'Activos incluidos', render: p => p.activos.join(', ') },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'propuestas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Propuestas" flush>
          <DataTable keyOf={c => c.id} filas={propuestasConDetalle()} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Operación', render: c => c.tipoOperacion },
            { titulo: 'Precio', derecha: true, render: c => fmtMXNCorto(c.precio) },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Aceptada' ? 'ok' : c.estatus === 'Rechazada' || c.estatus === 'Vencida' ? 'alerta' : 'pend'}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'reservas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Reservas" flush>
          <DataTable keyOf={r => r.id} filas={reservasConDetalle(o)} columnas={[
            { titulo: 'Cliente', render: r => <b>{r.cliente}</b> },
            { titulo: 'Activo', render: r => r.activo },
            { titulo: 'Estatus', render: r => <Etiqueta tono="pend">{r.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'seguimiento') {
    const seguimiento = seguimientoOportunidades();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Seguimiento" flush>
            <DataTable keyOf={s => s.id} vacio="Sin oportunidades con seguimiento pendiente." filas={seguimiento} columnas={[
              { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
              { titulo: 'Días sin cierre', derecha: true, render: s => fmt(s.diasSinCierre) },
              { titulo: 'Semáforo', render: s => <Etiqueta tono={tonoNivel(s.semaforo)}>{s.semaforo}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'cliente-tipo-evento') {
    const historial = clienteYTipoEvento();
    return (
      <>
        <Kpis items={[{ etiqueta: 'Clientes recurrentes', valor: fmt(historial.filter(h => h.recurrente).length), icono: <Repeat size={20} /> }]} />
        <BentoItem size="full">
          <Card titulo="Cliente y tipo de evento" flush>
            <DataTable keyOf={h => h.cliente} filas={historial} columnas={[
              { titulo: 'Cliente', render: h => <b>{h.cliente}</b> },
              { titulo: 'Eventos', derecha: true, render: h => fmt(h.eventos) },
              { titulo: 'Recurrente', render: h => <Etiqueta tono={h.recurrente ? 'ok' : 'pend'}>{h.recurrente ? 'Sí' : 'No'}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // oportunidades (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Oportunidades" flush>
          <DataTable keyOf={op => op.id} filas={oportunidades} columnas={[
            { titulo: 'Cliente', render: op => <b>{op.cliente}</b> },
            { titulo: 'Tipo de evento', render: op => op.tipoEvento },
            { titulo: 'Estatus', render: op => <Etiqueta tono={tonoEstatus(op.estatus)}>{op.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
