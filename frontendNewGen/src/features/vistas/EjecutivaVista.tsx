import { AlertTriangle, BadgeDollarSign, ClipboardList, ShieldAlert } from 'lucide-react';
import { alertasEjecutivo, crecimientoComercialResumen, finanzasResumen, indicadoresRectores, renovacionesConSemaforo, siniestrosConDetalle } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function EjecutivaVista({ subId }: VistaProps) {
  const o = useOverrides();
  const renovaciones = renovacionesConSemaforo();
  const siniestros = siniestrosConDetalle(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Pólizas activas', valor: fmt(renovaciones.filter(r => r.estatus === 'Activa' || r.estatus === 'Por vencer').length), icono: <ClipboardList size={20} /> },
      { etiqueta: 'Renovaciones en riesgo', valor: fmt(renovaciones.filter(r => r.semaforo !== 'verde').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Siniestros abiertos', valor: fmt(siniestros.filter(s => s.estado !== 'Cerrado').length), icono: <ShieldAlert size={20} /> },
      { etiqueta: 'Comisiones cobradas', valor: fmtMXNCorto(finanzasResumen().cobradas), icono: <BadgeDollarSign size={20} /> },
    ]} />
  );

  if (subId === 'indicadores-rectores') {
    const { promedioDias, pctMenos24h, tasaCierre } = indicadoresRectores();
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Tiempo de entrega de cotización', valor: `${promedioDias.toFixed(1)} días` },
          { etiqueta: '% entregadas en menos de 24 h', valor: `${pctMenos24h.toFixed(0)}%` },
          { etiqueta: 'Tasa de cierre de ventas nuevas', valor: `${tasaCierre.toFixed(0)}%` },
          { etiqueta: 'Exactitud de extracción documental', valor: 'pend' },
        ]} />
        <BentoItem size="strip"><Aviso tipo="info">El tiempo de armado actual es de 3–4 días (cifra <Etiqueta tono="pend">declarado</Etiqueta>, reportada por Dirección). La meta de cotizar en menos de 24 horas es una aspiración, no un pronóstico.</Aviso></BentoItem>
      </>
    );
  }

  if (subId === 'crecimiento-comercial') {
    const { prospectosRecibidos, polizasNuevas } = crecimientoComercialResumen();
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Prospectos recibidos', valor: fmt(prospectosRecibidos) },
          { etiqueta: 'Pólizas nuevas', valor: fmt(polizasNuevas) },
          { etiqueta: 'Facturación mensual', valor: fmtMXNCorto(70000) },
        ]} />
        <BentoItem size="strip"><Aviso tipo="info">Facturación mensual aproximada: <Etiqueta tono="pend">declarado</Etiqueta> por Dirección (~$70,000 MXN), no verificada contra el sistema de cartera.</Aviso></BentoItem>
      </>
    );
  }

  if (subId === 'renovaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Renovaciones" flush>
          <DataTable keyOf={p => p.id} filas={renovaciones} columnas={[
            { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
            { titulo: 'Póliza', render: p => p.numero },
            { titulo: 'Vence', render: p => p.vigenciaFin },
            { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{p.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'siniestros') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Siniestros" flush>
          <DataTable keyOf={s => s.id} filas={siniestros} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Tipo', render: s => s.tipoReclamacion },
            { titulo: 'Estado', render: s => s.estado },
            { titulo: 'Semáforo', render: s => <Etiqueta tono={tonoNivel(s.semaforo)}>{s.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'finanzas') {
    const { cobradas, pendientes, previstas } = finanzasResumen();
    return (
      <Kpis items={[
        { etiqueta: 'Comisiones cobradas', valor: fmtMXNCorto(cobradas) },
        { etiqueta: 'Comisiones pendientes', valor: fmtMXNCorto(pendientes) },
        { etiqueta: 'Comisiones previstas', valor: fmtMXNCorto(previstas) },
      ]} />
    );
  }

  if (subId === 'productividad') return (
    <>
      <Kpis items={[
        { etiqueta: 'Horas administrativas liberadas', valor: 'pend' },
        { etiqueta: 'Reducción de tiempo de armado', valor: 'pend' },
      ]} />
      <BentoItem size="strip"><Aviso tipo="info">Meta declarada: reducir al menos 60% el tiempo de armado de cotizaciones. Se muestra como aspiración, no como resultado medido.</Aviso></BentoItem>
    </>
  );

  if (subId === 'alertas') {
    const { renovacionesRiesgo, siniestrosAbiertos } = alertasEjecutivo(o);
    return (
      <>
        {cabecera}
        <BentoItem size="lg">
          <Card titulo="Renovaciones en riesgo" flush>
            <DataTable keyOf={p => p.id} vacio="Sin renovaciones en riesgo." filas={renovacionesRiesgo} columnas={[
              { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
              { titulo: 'Vence', render: p => p.vigenciaFin },
              { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{p.semaforo}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Siniestros que requieren atención" flush>
            <DataTable keyOf={s => s.id} vacio="Sin siniestros en riesgo." filas={siniestrosAbiertos} columnas={[
              { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
              { titulo: 'Días abierto', derecha: true, render: s => fmt(s.diasAbierta) },
              { titulo: 'Semáforo', render: s => <Etiqueta tono={tonoNivel(s.semaforo)}>{s.semaforo}</Etiqueta> },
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
      <BentoItem size="full">
        <Card titulo="Pólizas por ramo" flush>
          <DataTable keyOf={p => p.id} filas={renovaciones} columnas={[
            { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
            { titulo: 'Ramo', render: p => p.ramo },
            { titulo: 'Aseguradora', render: p => p.aseguradora },
            { titulo: 'Estatus', render: p => <Etiqueta tono={p.estatus === 'Activa' ? 'ok' : p.estatus === 'Por vencer' ? 'pend' : 'alerta'}>{p.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
