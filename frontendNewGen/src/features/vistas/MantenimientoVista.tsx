import { AlertTriangle, ClipboardList, Wrench } from 'lucide-react';
import { costosDeMantenimiento, historialTecnicoPorActivo, inspeccionesConDetalle, mantenimientoPreventivoProgramado, periodosFueraDeServicio, reparacionesEnProceso, reporteDeFallas } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function MantenimientoVista({ subId }: VistaProps) {
  const o = useOverrides();
  const fallas = reporteDeFallas();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Mantenimientos activos', valor: fmt(mantenimientoPreventivoProgramado().length + reparacionesEnProceso().length), icono: <Wrench size={20} /> },
      { etiqueta: 'Fallas reportadas', valor: fmt(fallas.length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Fuera de servicio / mantenimiento', valor: fmt(periodosFueraDeServicio(o).length) },
      { etiqueta: 'Costos registrados', valor: fmt(costosDeMantenimiento().length), icono: <ClipboardList size={20} /> },
    ]} />
  );

  if (subId === 'inspecciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Inspecciones" flush>
          <DataTable keyOf={i => i.id} filas={inspeccionesConDetalle()} columnas={[
            { titulo: 'Activo', render: i => <b>{i.activo}</b> },
            { titulo: 'Fecha', render: i => i.fecha },
            { titulo: 'Resultado', render: i => <Etiqueta tono={i.resultado === 'Conforme' ? 'ok' : i.resultado === 'Con daño' ? 'alerta' : 'pend'}>{i.resultado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'mantenimiento-preventivo') {
    const preventivo = mantenimientoPreventivoProgramado();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Mantenimiento preventivo" flush>
            <DataTable keyOf={m => m.id} vacio="Sin mantenimiento preventivo programado." filas={preventivo} columnas={[
              { titulo: 'Activo', render: m => <b>{m.activo}</b> },
              { titulo: 'Fecha programada', render: m => m.fechaProgramada },
              { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{m.semaforo}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'reporte-fallas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Reporte de fallas" flush>
          <DataTable keyOf={f => f.id} vacio="Sin fallas reportadas." filas={fallas} columnas={[
            { titulo: 'Activo', render: f => <b>{f.activo}</b> },
            { titulo: 'Descripción', render: f => f.descripcion },
            { titulo: 'Días abierta', derecha: true, render: f => fmt(f.diasAbierta) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'reparaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Reparaciones" flush>
          <DataTable keyOf={m => m.id} vacio="Sin reparaciones en proceso." filas={reparacionesEnProceso()} columnas={[
            { titulo: 'Activo', render: m => <b>{m.activo}</b> },
            { titulo: 'Fecha programada', render: m => m.fechaProgramada },
            { titulo: 'Estatus', render: m => <Etiqueta tono={m.estatus === 'Realizado' ? 'ok' : 'pend'}>{m.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'periodos-fuera-servicio') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Periodos fuera de servicio" flush>
          <DataTable keyOf={a => a.id} vacio="Sin activos fuera de servicio." filas={periodosFueraDeServicio(o)} columnas={[
            { titulo: 'Activo', render: a => <b>{a.nombre}</b> },
            { titulo: 'Categoría', render: a => a.categoria },
            { titulo: 'Estado', render: a => <Etiqueta tono="alerta">{a.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'costos-mantenimiento') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Costos de mantenimiento" flush>
          <DataTable keyOf={m => m.id} filas={costosDeMantenimiento()} columnas={[
            { titulo: 'Activo', render: m => <b>{m.activo}</b> },
            { titulo: 'Tipo', render: m => m.tipo },
            { titulo: 'Costo', derecha: true, render: m => fmtMXNCorto(m.costo ?? 0) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // historial técnico (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Historial técnico" flush>
          <DataTable keyOf={h => h.activo} filas={historialTecnicoPorActivo()} columnas={[
            { titulo: 'Activo', render: h => <b>{h.activo}</b> },
            { titulo: 'Mantenimientos', derecha: true, render: h => fmt(h.mantenimientos) },
            { titulo: 'Inspecciones', derecha: true, render: h => fmt(h.inspecciones) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
