import { AlertTriangle, Boxes, MapPin } from 'lucide-react';
import type { EstadoActivo } from '../../domain/planeacion/types';
import { alertasDeInconsistencias, catalogoActivos, conciliacionMovimientos, estadosActivoResumen, movimientosConDetalle, ubicacionesResumen } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { avanzarEstadoActivo, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const ESTADOS: EstadoActivo[] = ['Disponible', 'Reservado', 'En preparación', 'En tránsito', 'En evento', 'Pendiente de devolución', 'En inspección', 'En mantenimiento', 'Fuera de servicio', 'Baja'];

export function InventariosVista({ subId }: VistaProps) {
  const o = useOverrides();
  const activos = catalogoActivos(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Activos totales', valor: fmt(activos.length), icono: <Boxes size={20} /> },
      { etiqueta: 'Disponibles', valor: fmt(activos.filter(a => a.estado === 'Disponible').length) },
      { etiqueta: 'Fuera de servicio / baja', valor: fmt(activos.filter(a => a.estado === 'Fuera de servicio' || a.estado === 'Baja').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Movimientos con diferencia', valor: fmt(conciliacionMovimientos().length) },
    ]} />
  );

  if (subId === 'activos-individuales') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Activos individuales" flush>
          <DataTable keyOf={a => a.id} filas={activos} columnas={[
            { titulo: 'Activo', render: a => <b>{a.nombre}</b> },
            { titulo: 'Número de serie', render: a => a.numeroSerie },
            { titulo: 'Categoría', render: a => a.categoria },
            { titulo: 'Estado', render: a => <Etiqueta tono="pend">{a.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'ubicaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Ubicaciones" flush>
          <DataTable keyOf={u => u.ubicacion} filas={ubicacionesResumen(o)} columnas={[
            { titulo: 'Ubicación', render: u => <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><MapPin size={14} />{u.ubicacion}</div> },
            { titulo: 'Activos', derecha: true, render: u => fmt(u.cantidad) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'movimientos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Movimientos (entradas y salidas)" flush>
          <DataTable keyOf={m => m.id} filas={movimientosConDetalle()} columnas={[
            { titulo: 'Activo', render: m => <b>{m.activo}</b> },
            { titulo: 'Tipo', render: m => m.tipo },
            { titulo: 'Fecha y hora', render: m => m.fechaHora },
            { titulo: 'Responsable', render: m => m.responsable },
            { titulo: 'Estatus', render: m => <Etiqueta tono={m.estatus === 'Completo' ? 'ok' : m.estatus === 'Con diferencia' ? 'alerta' : 'pend'}>{m.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'estados-activo') {
    const porEstado = estadosActivoResumen(o);
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Estados del activo" flush>
            <DataTable keyOf={e => e.estado} filas={porEstado} columnas={[
              { titulo: 'Estado', render: e => <b>{e.estado}</b> },
              { titulo: 'Activos', derecha: true, render: e => fmt(e.cantidad) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'conciliacion') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="alerta">Un equipo devuelto no pasa a Disponible automáticamente: siempre requiere inspección antes de reintegrarse.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Conciliación de movimientos" flush>
          <DataTable keyOf={m => m.id} vacio="Sin movimientos pendientes de conciliar." filas={conciliacionMovimientos()} columnas={[
            { titulo: 'Activo', render: m => <b>{m.activo}</b> },
            { titulo: 'Tipo', render: m => m.tipo },
            { titulo: 'Observaciones', render: m => m.observaciones ?? '—' },
            { titulo: 'Estatus', render: m => <Etiqueta tono="alerta">{m.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alertas-inconsistencias') {
    const { sinEvidencia, sinAutorizar } = alertasDeInconsistencias(o);
    return (
      <>
        {cabecera}
        <BentoItem size="lg">
          <Card titulo="Movimientos sin evidencia" flush>
            <DataTable keyOf={m => m.id} vacio="Todos los movimientos tienen evidencia." filas={sinEvidencia} columnas={[
              { titulo: 'Activo', render: m => <b>{m.activoId}</b> },
              { titulo: 'Tipo', render: m => m.tipo },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Movimientos sin autorización" flush>
            <DataTable keyOf={m => m.id} vacio="Todos los movimientos están autorizados." filas={sinAutorizar} columnas={[
              { titulo: 'Activo', render: m => <b>{m.activoId}</b> },
              { titulo: 'Tipo', render: m => m.tipo },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // catálogo (por defecto) — también permite mover de estado
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Catálogo — mover de estado" flush>
          <DataTable keyOf={a => a.id} filas={activos} columnas={[
            { titulo: 'Activo', render: a => <b>{a.nombre}</b> },
            { titulo: 'Tipo', render: a => a.tipo },
            { titulo: 'Valor de referencia', derecha: true, render: a => fmtMXNCorto(a.valorReferencia) },
            { titulo: 'Estado', render: a => (
              <div className="chips">
                {ESTADOS.map(e => (
                  <button key={e} className={`chip ${a.estado === e ? 'is-on' : ''}`} onClick={() => avanzarEstadoActivo(a.id, e)}>{e}</button>
                ))}
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
