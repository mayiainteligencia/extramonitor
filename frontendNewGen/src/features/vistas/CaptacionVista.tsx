import { Megaphone, Target, TrendingDown, Users } from 'lucide-react';
import { kpisComerciales, motivosPerdida, ventasPorCanal } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import type { Segmento } from '../../domain/planeacion/types';
import { mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart, DonutChart } from '../../ui/charts/charts';
import { Card, DataTable } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

export function CaptacionVista({ subId }: VistaProps) {
  const o = useOverrides();
  const com = kpisComerciales(o);
  const canales = ventasPorCanal();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Prospectos nuevos', valor: fmt(com.prospectosNuevos), icono: <Users size={20} /> },
      { etiqueta: 'Calificados', valor: fmt(com.prospectosCalificados), icono: <Target size={20} /> },
      { etiqueta: 'Canales activos', valor: fmt(canales.length), icono: <Megaphone size={20} /> },
      { etiqueta: 'Costo de adquisición', valor: fmtMXNCorto(com.costoAdquisicion) },
    ]} />
  );

  if (subId === 'canales') return (
    <>
      {cabecera}
      <BentoItem size="lg"><Card titulo="Costo por prospecto, por canal"><BarChart data={canales.map(c => ({ label: c.canal, valores: [c.costoPorProspecto] }))} formato={fmtMXNCorto} /></Card></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Canales" flush>
          <DataTable keyOf={c => c.canal} filas={canales} columnas={[
            { titulo: 'Canal', render: c => <b>{c.canal}</b> },
            { titulo: 'Prospectos', derecha: true, render: c => fmt(c.prospectos) },
            { titulo: 'Inversión', derecha: true, render: c => fmtMXNCorto(c.costo) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'campanas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Campañas" flush>
          <DataTable keyOf={c => c.id} filas={mock.campanas} columnas={[
            { titulo: 'Campaña', render: c => <b>{c.nombre}</b> },
            { titulo: 'Canal', render: c => c.canal },
            { titulo: 'Vigencia', render: c => `${c.fechaInicio} → ${c.fechaFin}` },
            { titulo: 'Inversión', derecha: true, render: c => fmtMXNCorto(c.inversion) },
            { titulo: 'Prospectos', derecha: true, render: c => fmt(c.prospectosGenerados) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'segmentos') {
    const segmentos = Array.from(new Set(mock.prospectos.map(p => p.segmento))) as Segmento[];
    const porSegmento = segmentos.map(s => ({ segmento: s, cantidad: mock.prospectos.filter(p => p.segmento === s).length }));
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Prospectos por segmento"><DonutChart datos={porSegmento.map(s => ({ nombre: s.segmento, valor: s.cantidad }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Segmentos" flush>
            <DataTable keyOf={s => s.segmento} filas={porSegmento} columnas={[
              { titulo: 'Segmento', render: s => <b>{s.segmento}</b> },
              { titulo: 'Prospectos', derecha: true, render: s => fmt(s.cantidad) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'calidad-prospectos') {
    const motivos = motivosPerdida();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Motivos de pérdida"><BarChart data={motivos.map(m => ({ label: m.motivo, valores: [m.cantidad] }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Detalle" flush>
            <DataTable keyOf={m => m.motivo} filas={motivos} columnas={[
              { titulo: 'Motivo', render: m => <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><TrendingDown size={14} /><b>{m.motivo}</b></div> },
              { titulo: 'Casos', derecha: true, render: m => fmt(m.cantidad) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // origen de prospectos (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Origen de prospectos" flush>
          <DataTable keyOf={p => p.id} filas={mock.prospectos} columnas={[
            { titulo: 'Prospecto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Segmento', render: p => p.segmento },
            { titulo: 'Canal', render: p => p.canal },
            { titulo: 'Campaña', render: p => mock.campanas.find(c => c.id === p.campanaId)?.nombre ?? '—' },
            { titulo: 'Alta', render: p => p.fechaAlta },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
