import { AlertTriangle, Search, TrendingDown, Users } from 'lucide-react';
import { captacionPorCanal, causasDePerdida, gestionCotizaciones, historialComunicaciones, oportunidadesConDetalle, seguimientoYAlertasComerciales, tasaConversionComercial } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { DonutChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoEstado = (e: string) => (e === 'Ganada' ? 'ok' : e === 'Perdida' ? 'alerta' : 'pend');
const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function ComercialVista({ subId }: VistaProps) {
  const o = useOverrides();
  const oportunidades = oportunidadesConDetalle();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Clientes activos', valor: fmt(mock.clientes.filter(c => c.estatus === 'Activo').length), icono: <Users size={20} /> },
      { etiqueta: 'Oportunidades activas', valor: fmt(oportunidades.filter(op => op.estado !== 'Ganada' && op.estado !== 'Perdida').length) },
      { etiqueta: 'Tasa de conversión', valor: `${tasaConversionComercial().toFixed(0)}%` },
      { etiqueta: 'En riesgo de seguimiento', valor: fmt(seguimientoYAlertasComerciales().filter(s => s.semaforo !== 'verde').length), icono: <AlertTriangle size={20} /> },
    ]} />
  );

  if (subId === 'registro-oportunidades') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Registro unificado de oportunidades" flush>
          <DataTable keyOf={op => op.id} filas={oportunidades} columnas={[
            { titulo: 'Oportunidad', render: op => <b>{op.id}</b> },
            { titulo: 'Cliente', render: op => op.cliente },
            { titulo: 'Línea', render: op => op.lineaNegocio },
            { titulo: 'Estado', render: op => <Etiqueta tono={tonoEstado(op.estado)}>{op.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'clientes-contactos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Clientes y contactos" flush>
          <DataTable keyOf={c => c.id} filas={mock.clientes} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.nombre}</b> },
            { titulo: 'Tipo', render: c => c.tipo },
            { titulo: 'Ciudad', render: c => c.ciudad },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Activo' ? 'ok' : 'pend'}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'seguimiento-alertas') {
    const seguimiento = seguimientoYAlertasComerciales();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Seguimiento y alertas" flush>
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

  if (subId === 'gestion-cotizaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Gestión de cotizaciones" flush>
          <DataTable keyOf={c => c.id} filas={gestionCotizaciones(o)} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Precio', derecha: true, render: c => fmtMXNCorto(c.precio) },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Aceptada' ? 'ok' : c.estatus === 'Rechazada' || c.estatus === 'Vencida' ? 'alerta' : 'pend'}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'historial-comunicaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Historial de comunicaciones" flush>
          <DataTable keyOf={op => op.id} filas={historialComunicaciones()} columnas={[
            { titulo: 'Cliente', render: op => <b>{op.cliente}</b> },
            { titulo: 'Fecha', render: op => op.fecha },
            { titulo: 'Estado', render: op => <Etiqueta tono={tonoEstado(op.estado)}>{op.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'conversion') return (
    <Kpis items={[{ etiqueta: 'Tasa de conversión comercial', valor: `${tasaConversionComercial().toFixed(0)}%` }]} />
  );

  if (subId === 'causas-perdida') {
    const causas = causasDePerdida();
    return (
      <>
        <Kpis items={[{ etiqueta: 'Oportunidades perdidas', valor: fmt(mock.oportunidades.filter(op => op.estado === 'Perdida').length), icono: <TrendingDown size={20} /> }]} />
        <BentoItem size="lg"><Card titulo="Causas de pérdida"><DonutChart datos={causas.map(c => ({ nombre: c.causa, valor: c.cantidad }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Detalle" flush>
            <DataTable keyOf={c => c.causa} filas={causas} columnas={[
              { titulo: 'Causa', render: c => <b>{c.causa}</b> },
              { titulo: 'Oportunidades', derecha: true, render: c => fmt(c.cantidad) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'prospeccion-industrial') return (
    <>
      <Kpis items={[{ etiqueta: 'Prospección industrial', valor: 'pend', icono: <Search size={20} /> }]} />
      <BentoItem size="strip"><Aviso tipo="info">Etapa posterior: la prospección industrial solo usará información pública legítima, sin promesas de resultados.</Aviso></BentoItem>
    </>
  );

  // captación multicanal (por defecto)
  const porCanal = captacionPorCanal();
  return (
    <>
      {cabecera}
      <BentoItem size="lg"><Card titulo="Captación por canal"><DonutChart datos={porCanal.map(c => ({ nombre: c.canal, valor: c.cantidad }))} formato={v => `${v}`} /></Card></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Solicitudes recibidas" flush>
          <DataTable keyOf={c => c.canal} filas={porCanal} columnas={[
            { titulo: 'Canal', render: c => <b>{c.canal}</b> },
            { titulo: 'Solicitudes', derecha: true, render: c => fmt(c.cantidad) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
