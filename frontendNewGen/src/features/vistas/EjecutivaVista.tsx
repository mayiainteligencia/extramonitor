import { AlertTriangle, Briefcase, Clock, TrendingUp } from 'lucide-react';
import { alertasEjecutivo, entregablesConSemaforo, indicadoresRectores, pilotoResumen, proyectosEntregablesResumen, prospectosYPropuestasResumen, seguimientosConSemaforo, ventasResumen } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function EjecutivaVista({ subId }: VistaProps) {
  const o = useOverrides();
  const { nuevas, enNegociacion } = prospectosYPropuestasResumen(o);
  const { activos, entregablesCompletados } = proyectosEntregablesResumen(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Oportunidades activas', valor: fmt(nuevas + enNegociacion), icono: <Briefcase size={20} /> },
      { etiqueta: 'Proyectos activos', valor: fmt(activos) },
      { etiqueta: 'Entregables completados', valor: fmt(entregablesCompletados) },
      { etiqueta: 'Ventas (propuestas aceptadas)', valor: fmtMXNCorto(ventasResumen().ventas), icono: <TrendingUp size={20} /> },
    ]} />
  );

  if (subId === 'indicadores-rectores') {
    const { pctOportunidadesRegistradas, pctSeguimientosCumplidos, pctEntregablesOportunos } = indicadoresRectores(o);
    return (
      <>
        <Kpis items={[
          { etiqueta: '% oportunidades registradas', valor: `${pctOportunidadesRegistradas.toFixed(0)}%` },
          { etiqueta: '% seguimientos cumplidos', valor: `${pctSeguimientosCumplidos.toFixed(0)}%` },
          { etiqueta: '% entregables oportunos', valor: `${pctEntregablesOportunos.toFixed(0)}%` },
          { etiqueta: 'Horas administrativas recuperadas', valor: 'pend', icono: <Clock size={20} /> },
        ]} />
        <BentoItem size="strip"><Aviso tipo="info">Ahorrar tiempo administrativo no equivale automáticamente a ingreso — este indicador siempre se acompaña de resultados comerciales.</Aviso></BentoItem>
      </>
    );
  }

  if (subId === 'prospectos-propuestas') {
    const { nuevas: n, enNegociacion: en, propuestasEmitidas, propuestasAceptadas } = prospectosYPropuestasResumen(o);
    return (
      <Kpis items={[
        { etiqueta: 'Oportunidades nuevas', valor: fmt(n) },
        { etiqueta: 'En negociación', valor: fmt(en) },
        { etiqueta: 'Propuestas emitidas', valor: fmt(propuestasEmitidas) },
        { etiqueta: 'Propuestas aceptadas', valor: fmt(propuestasAceptadas) },
      ]} />
    );
  }

  if (subId === 'seguimientos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Seguimientos" flush>
          <DataTable keyOf={s => s.id} filas={seguimientosConSemaforo()} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Fecha', render: s => s.fecha },
            { titulo: 'Estatus', render: s => <Etiqueta tono={tonoNivel(s.semaforo)}>{s.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'proyectos-entregables') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Entregables" flush>
          <DataTable keyOf={e => e.id} filas={entregablesConSemaforo()} columnas={[
            { titulo: 'Cliente', render: e => <b>{e.cliente}</b> },
            { titulo: 'Entregable', render: e => e.nombre },
            { titulo: 'Compromiso', render: e => e.fechaCompromiso },
            { titulo: 'Semáforo', render: e => <Etiqueta tono={tonoNivel(e.semaforo)}>{e.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'tiempo-administrativo') return (
    <>
      <Kpis items={[{ etiqueta: 'Horas administrativas liberadas', valor: 'pend', icono: <Clock size={20} /> }]} />
      <BentoItem size="strip"><Aviso tipo="info">Sin línea base de horas ahorradas ni % de ahorro — la empresa no proporcionó capacidad mensual ni conversión histórica.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Piloto de 30 días (sin CRM ni ERP)" flush>
          <DataTable keyOf={p => p.nombre} filas={[
            { nombre: 'Registro de solicitudes', cantidad: pilotoResumen().registroSolicitudes },
            { nombre: 'Fichas', cantidad: pilotoResumen().fichas },
            { nombre: 'Propuestas', cantidad: pilotoResumen().propuestas },
            { nombre: 'Seguimientos', cantidad: pilotoResumen().seguimientos },
            { nombre: 'Entregables', cantidad: pilotoResumen().entregables },
          ]} columnas={[
            { titulo: 'Capacidad mínima', render: p => <b>{p.nombre}</b> },
            { titulo: 'Registros', derecha: true, render: p => fmt(p.cantidad) },
            { titulo: 'Origen', render: () => <Etiqueta tono="pend">simulado</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'ventas') {
    const { ventas, propuestasAceptadas } = ventasResumen();
    return (
      <Kpis items={[
        { etiqueta: 'Ventas (honorarios de propuestas aceptadas)', valor: fmtMXNCorto(ventas), icono: <TrendingUp size={20} /> },
        { etiqueta: 'Propuestas aceptadas', valor: fmt(propuestasAceptadas) },
      ]} />
    );
  }

  if (subId === 'alertas') {
    const { seguimientosRiesgo, entregablesRiesgo } = alertasEjecutivo(o);
    return (
      <>
        {cabecera}
        <BentoItem size="lg">
          <Card titulo="Seguimientos en riesgo" flush>
            <DataTable keyOf={s => s.id} vacio="Sin seguimientos en riesgo." filas={seguimientosRiesgo} columnas={[
              { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
              { titulo: 'Días vencido', derecha: true, render: s => fmt(s.diasVencido) },
              { titulo: 'Semáforo', render: s => <Etiqueta tono={tonoNivel(s.semaforo)}>{s.semaforo}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Entregables en riesgo" flush>
            <DataTable keyOf={e => e.id} vacio="Sin entregables en riesgo." filas={entregablesRiesgo} columnas={[
              { titulo: 'Cliente', render: e => <b>{e.cliente}</b> },
              { titulo: 'Entregable', render: e => e.nombre },
              { titulo: 'Semáforo', render: e => <Etiqueta tono={tonoNivel(e.semaforo)}>{e.semaforo}</Etiqueta> },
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
      <BentoItem size="strip"><Aviso tipo="info"><AlertTriangle size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Piloto de 30 días con herramientas actuales, sin CRM ni ERP — todos los datos de esta demo son simulados.</Aviso></BentoItem>
    </>
  );
}
