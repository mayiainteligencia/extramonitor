import { CheckCircle2, ClipboardCheck, ShieldAlert, Wrench } from 'lucide-react';
import { calibracionYControles, entregaEInstalacionConDetalle, evidenciasDeCalidad, servicioYMantenimientoConDetalle } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoResultado = (r: string) => (r === 'Conforme' ? 'ok' : r === 'No conforme' ? 'alerta' : 'pend');

export function CalidadVista({ subId }: VistaProps) {
  const evidencias = evidenciasDeCalidad();
  const calibraciones = calibracionYControles();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Evidencias de calidad', valor: fmt(evidencias.length), icono: <ClipboardCheck size={20} /> },
      { etiqueta: 'Calibraciones conformes', valor: fmt(calibraciones.filter(c => c.resultado === 'Conforme').length), icono: <CheckCircle2 size={20} /> },
      { etiqueta: 'Pendientes de resultado', valor: fmt([...evidencias, ...calibraciones].filter(c => c.resultado === 'Pendiente').length), icono: <ShieldAlert size={20} /> },
      { etiqueta: 'Servicios de mantenimiento', valor: fmt(servicioYMantenimientoConDetalle().length), icono: <Wrench size={20} /> },
    ]} />
  );

  const avisoMetrologico = (
    <BentoItem size="strip">
      <Aviso tipo="alerta">Los instrumentos de pesaje pueden estar sujetos a requisitos técnicos y metrológicos (referencia NOM-010-SCFI-1994). La IA prepara y consulta información, pero no aprueba por sí sola diseños, capacidades, conformidad metrológica ni resultados de calibración.</Aviso>
    </BentoItem>
  );

  if (subId === 'calibracion-controles') return (
    <>
      {cabecera}
      {avisoMetrologico}
      <BentoItem size="full">
        <Card titulo="Calibración y controles" flush>
          <DataTable keyOf={c => c.id} filas={calibraciones} columnas={[
            { titulo: 'Proyecto', render: c => c.proyectoId },
            { titulo: 'Fecha', render: c => c.fecha },
            { titulo: 'Responsable', render: c => c.responsable },
            { titulo: 'Resultado', render: c => <Etiqueta tono={tonoResultado(c.resultado)}>{c.resultado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'entrega-instalacion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Entrega e instalación" flush>
          <DataTable keyOf={e => e.id} filas={entregaEInstalacionConDetalle()} columnas={[
            { titulo: 'Cliente', render: e => <b>{e.cliente}</b> },
            { titulo: 'Fecha', render: e => e.fecha },
            { titulo: 'Estatus', render: e => <Etiqueta tono={e.estatus === 'Puesta en marcha' ? 'ok' : 'pend'}>{e.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'puesta-marcha') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Puesta en marcha" flush>
          <DataTable keyOf={e => e.id} vacio="Sin puestas en marcha registradas." filas={entregaEInstalacionConDetalle().filter(e => e.estatus === 'Puesta en marcha')} columnas={[
            { titulo: 'Cliente', render: e => <b>{e.cliente}</b> },
            { titulo: 'Fecha', render: e => e.fecha },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'seguimiento-satisfaccion') return (
    <>
      <Kpis items={[{ etiqueta: 'Seguimiento posterior y satisfacción', valor: 'pend', icono: <ShieldAlert size={20} /> }]} />
      <BentoItem size="strip"><Aviso tipo="info">Etapa posterior: no hay línea base de satisfacción del cliente ni seguimiento post-servicio todavía en esta demo.</Aviso></BentoItem>
    </>
  );

  if (subId === 'servicio-mantenimiento') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Servicio y mantenimiento" flush>
          <DataTable keyOf={s => s.id} filas={servicioYMantenimientoConDetalle()} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Tipo', render: s => s.tipo },
            { titulo: 'Fecha programada', render: s => s.fechaProgramada },
            { titulo: 'Estatus', render: s => <Etiqueta tono={s.estatus === 'Realizado' ? 'ok' : s.estatus === 'Vencido' ? 'alerta' : 'pend'}>{s.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // evidencias de calidad (por defecto)
  return (
    <>
      {cabecera}
      {avisoMetrologico}
      <BentoItem size="full">
        <Card titulo="Evidencias de calidad" flush>
          <DataTable keyOf={e => e.id} filas={evidencias} columnas={[
            { titulo: 'Proyecto', render: e => e.proyectoId },
            { titulo: 'Fecha', render: e => e.fecha },
            { titulo: 'Responsable', render: e => e.responsable },
            { titulo: 'Resultado', render: e => <Etiqueta tono={tonoResultado(e.resultado)}>{e.resultado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
