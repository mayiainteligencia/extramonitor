import { CheckCircle2, Repeat, TrendingUp, Users } from 'lucide-react';
import { continuidadComercial, cotizacionesSolicitadasEntregadas, historialPorRamo, indicadoresComerciales, oportunidadesComerciales, prospectosConDetalle } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { DonutChart } from '../../ui/charts/charts';
import { Kpis, type VistaProps } from './compartido/util';

const tonoProspecto = (e: string) => (e === 'Convertido' ? 'ok' : e === 'Perdido' ? 'alerta' : 'pend');

export function ComercialVista({ subId }: VistaProps) {
  const prospectos = prospectosConDetalle();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Prospectos activos', valor: fmt(oportunidadesComerciales().length), icono: <Users size={20} /> },
      { etiqueta: 'Convertidos', valor: fmt(prospectos.filter(p => p.estatus === 'Convertido').length), icono: <CheckCircle2 size={20} /> },
      { etiqueta: 'Clientes con continuidad', valor: fmt(continuidadComercial().filter(c => c.polizas > 1).length), icono: <Repeat size={20} /> },
      { etiqueta: 'Tasa de cierre', valor: `${indicadoresComerciales().tasaCierre.toFixed(0)}%`, icono: <TrendingUp size={20} /> },
    ]} />
  );

  if (subId === 'cotizaciones-solicitadas-entregadas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Cotizaciones solicitadas y entregadas" flush>
          <DataTable keyOf={s => s.id} filas={cotizacionesSolicitadasEntregadas()} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Ramo', render: s => s.ramo },
            { titulo: 'Fecha', render: s => s.fecha },
            { titulo: 'Estatus', render: s => <Etiqueta tono={s.estatus === 'Cerrada' ? 'ok' : 'pend'}>{s.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'seguimiento') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Seguimiento" flush>
          <DataTable keyOf={p => p.id} filas={prospectos} columnas={[
            { titulo: 'Prospecto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Canal', render: p => p.canal },
            { titulo: 'Fecha', render: p => p.fecha },
            { titulo: 'Estatus', render: p => <Etiqueta tono={tonoProspecto(p.estatus)}>{p.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'oportunidades') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Oportunidades" flush>
          <DataTable keyOf={p => p.id} vacio="Sin oportunidades abiertas." filas={oportunidadesComerciales()} columnas={[
            { titulo: 'Prospecto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Ramo', render: p => p.ramo },
            { titulo: 'Canal', render: p => p.canal },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'historial-ramo') {
    const porRamo = historialPorRamo();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Pólizas por ramo"><DonutChart datos={porRamo.map(r => ({ nombre: r.ramo, valor: r.cantidad }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Detalle por ramo" flush>
            <DataTable keyOf={r => r.ramo} filas={porRamo} columnas={[
              { titulo: 'Ramo', render: r => <b>{r.ramo}</b> },
              { titulo: 'Pólizas', derecha: true, render: r => fmt(r.cantidad) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'continuidad-comercial') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Continuidad comercial" flush>
          <DataTable keyOf={c => c.cliente} filas={continuidadComercial()} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Pólizas', derecha: true, render: c => fmt(c.polizas) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'indicadores-comerciales') {
    const { tasaCierre, prospectosActivos } = indicadoresComerciales();
    return (
      <Kpis items={[
        { etiqueta: 'Tasa de cierre', valor: `${tasaCierre.toFixed(0)}%` },
        { etiqueta: 'Prospectos activos', valor: fmt(prospectosActivos) },
      ]} />
    );
  }

  // prospectos (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Prospectos" flush>
          <DataTable keyOf={p => p.id} filas={prospectos} columnas={[
            { titulo: 'Prospecto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Ramo', render: p => p.ramo },
            { titulo: 'Canal', render: p => p.canal },
            { titulo: 'Fecha', render: p => p.fecha },
            { titulo: 'Estatus', render: p => <Etiqueta tono={tonoProspecto(p.estatus)}>{p.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
