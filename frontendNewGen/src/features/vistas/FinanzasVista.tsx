import { BadgeDollarSign, TrendingDown, Wallet } from 'lucide-react';
import { costosPorEventoConDetalle, ingresosPorTipo, margenPorEvento, utilizacionDeActivos } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

export function FinanzasVista({ subId }: VistaProps) {
  const margenes = margenPorEvento();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Ingresos registrados', valor: fmtMXNCorto(ingresosPorTipo().reduce((s, i) => s + i.monto, 0)), icono: <Wallet size={20} /> },
      { etiqueta: 'Costos por evento', valor: fmtMXNCorto(costosPorEventoConDetalle().reduce((s, c) => s + c.costos, 0)), icono: <BadgeDollarSign size={20} /> },
      { etiqueta: 'Margen total', valor: fmtMXNCorto(margenes.reduce((s, m) => s + m.margen, 0)) },
      { etiqueta: 'Capital comprometido', valor: 'pend', icono: <TrendingDown size={20} /> },
    ]} />
  );

  if (subId === 'costos-evento') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Costos por evento" flush>
          <DataTable keyOf={c => c.eventoId} filas={costosPorEventoConDetalle()} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Costos', derecha: true, render: c => fmtMXNCorto(c.costos) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'margen-evento') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Margen de contribución por evento" flush>
          <DataTable keyOf={m => m.eventoId} filas={margenes} columnas={[
            { titulo: 'Cliente', render: m => <b>{m.cliente}</b> },
            { titulo: 'Ingreso', derecha: true, render: m => fmtMXNCorto(m.ingreso) },
            { titulo: 'Costos', derecha: true, render: m => fmtMXNCorto(m.costos) },
            { titulo: 'Margen', derecha: true, render: m => fmtMXNCorto(m.margen) },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="strip"><Aviso tipo="info">Margen de contribución (ingresos netos del evento − costos variables atribuibles) — no debe confundirse con la utilidad contable final.</Aviso></BentoItem>
    </>
  );

  if (subId === 'rentabilidad-activo') return (
    <>
      <Kpis items={[{ etiqueta: 'Rentabilidad por activo y categoría', valor: 'pend', icono: <TrendingDown size={20} /> }]} />
      <BentoItem size="strip"><Aviso tipo="info">Etapa posterior: sin línea base de capacidad instalada ni valor de inventario verificado todavía.</Aviso></BentoItem>
    </>
  );

  if (subId === 'utilizacion-activos') return (
    <>
      {cabecera}
      <BentoItem size="full"><Card titulo="Utilización de activos"><BarChart data={utilizacionDeActivos().map(u => ({ label: u.activo, valores: [u.movimientos] }))} formato={v => `${v}`} /></Card></BentoItem>
    </>
  );

  if (subId === 'inversion-capital') return (
    <>
      <Kpis items={[{ etiqueta: 'Inversión en equipos y capital comprometido', valor: 'pend', icono: <Wallet size={20} /> }]} />
      <BentoItem size="strip"><Aviso tipo="info">El diagnóstico no tiene valor de inventario ni capacidad instalada — sin base para calcular capital comprometido.</Aviso></BentoItem>
    </>
  );

  if (subId === 'alternativas-inversion') return (
    <>
      <Kpis items={[{ etiqueta: 'Alternativas de inversión', valor: 'pend', icono: <TrendingDown size={20} /> }]} />
      <BentoItem size="strip"><Aviso tipo="alerta">Comprar equipo nuevo, reparar, rentar temporalmente a un tercero o mantener la capacidad son escenarios de apoyo — la decisión permanece bajo autorización de Dirección.</Aviso></BentoItem>
    </>
  );

  // ingresos por renta y por venta (por defecto)
  const porTipo = ingresosPorTipo();
  return (
    <>
      {cabecera}
      <BentoItem size="full"><Card titulo="Ingresos por renta y por venta"><BarChart data={porTipo.map(t => ({ label: t.tipo, valores: [t.monto] }))} formato={fmtMXNCorto} /></Card></BentoItem>
      <BentoItem size="full">
        <Card titulo="Detalle" flush>
          <DataTable keyOf={t => t.tipo} filas={porTipo} columnas={[
            { titulo: 'Tipo', render: t => <b>{t.tipo}</b> },
            { titulo: 'Monto', derecha: true, render: t => fmtMXNCorto(t.monto) },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="strip"><Aviso tipo="info">Renta (el equipo regresa, utilización temporal) y venta (transferencia comercial, existencias y garantía) se administran de forma distinta — {fmt(porTipo.length)} tipos de ingreso registrados.</Aviso></BentoItem>
    </>
  );
}
