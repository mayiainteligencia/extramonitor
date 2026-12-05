import { AlertTriangle, BadgeDollarSign, TrendingDown, Wallet } from 'lucide-react';
import { controlDocumentosEstados, costosLogisticosPorTipo, entregasExtraordinariasYReprogramaciones, facturacionYCobranza, margenPorPedido, pedidosEIngresos } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function FinanzasVista({ subId }: VistaProps) {
  const o = useOverrides();
  const cartera = facturacionYCobranza();
  const margenes = margenPorPedido();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Pedidos facturados', valor: fmt(pedidosEIngresos().length), icono: <Wallet size={20} /> },
      { etiqueta: 'Cartera vencida', valor: fmt(cartera.filter(f => f.semaforo === 'rojo').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Costos logísticos', valor: fmtMXNCorto(costosLogisticosPorTipo().reduce((s, c) => s + c.monto, 0)), icono: <BadgeDollarSign size={20} /> },
      { etiqueta: 'Capital de trabajo', valor: 'pend', icono: <TrendingDown size={20} /> },
    ]} />
  );

  if (subId === 'costos-logisticos') return (
    <>
      {cabecera}
      <BentoItem size="full"><Card titulo="Costos logísticos por tipo"><BarChart data={costosLogisticosPorTipo().map(c => ({ label: c.tipo, valores: [c.monto] }))} formato={fmtMXNCorto} /></Card></BentoItem>
    </>
  );

  if (subId === 'entregas-extraordinarias') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Entregas extraordinarias y reprogramaciones" flush>
          <DataTable keyOf={c => c.id} vacio="Sin entregas extraordinarias registradas." filas={entregasExtraordinariasYReprogramaciones()} columnas={[
            { titulo: 'Pedido', render: c => <b>{c.pedido}</b> },
            { titulo: 'Tipo', render: c => c.tipo },
            { titulo: 'Monto', derecha: true, render: c => fmtMXNCorto(c.monto) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'margen-pedido') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Margen de contribución por pedido" flush>
          <DataTable keyOf={m => m.pedido} filas={margenes} columnas={[
            { titulo: 'Pedido', render: m => <b>{m.pedido}</b> },
            { titulo: 'Cliente', render: m => m.cliente },
            { titulo: 'Ingreso', derecha: true, render: m => fmtMXNCorto(m.ingreso) },
            { titulo: 'Costos', derecha: true, render: m => fmtMXNCorto(m.costos) },
            { titulo: 'Margen', derecha: true, render: m => fmtMXNCorto(m.margen) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'capital-comprometido') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="info">Capital comprometido y capital de trabajo: pend. No hay ciclo de conversión de efectivo validado ni costeo aprobado para publicarlos como cifra de negocio.</Aviso>
      </BentoItem>
    </>
  );

  if (subId === 'facturacion-cobranza') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Facturación y cobranza" flush>
          <DataTable keyOf={f => f.id} filas={cartera} columnas={[
            { titulo: 'Cliente', render: f => <b>{f.cliente}</b> },
            { titulo: 'Importe', derecha: true, render: f => fmtMXNCorto(f.importe) },
            { titulo: 'Vence', render: f => f.fechaVencimiento },
            { titulo: 'Estatus', render: f => <Etiqueta tono={tonoNivel(f.semaforo)}>{f.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'control-documentos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Control de documentos y estados del pedido" flush>
          <DataTable keyOf={p => p.id} filas={controlDocumentosEstados(o)} columnas={[
            { titulo: 'Pedido', render: p => <b>{p.id}</b> },
            { titulo: 'Cliente', render: p => p.cliente },
            { titulo: 'Estado', render: p => p.estado },
            { titulo: 'Factura', render: p => <Etiqueta tono={p.factura === 'Pagada' ? 'ok' : p.factura === 'Sin factura' ? 'pend' : 'alerta'}>{p.factura}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // pedidos e ingresos (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Pedidos e ingresos" flush>
          <DataTable keyOf={p => p.pedido} filas={pedidosEIngresos()} columnas={[
            { titulo: 'Pedido', render: p => <b>{p.pedido}</b> },
            { titulo: 'Cliente', render: p => p.cliente },
            { titulo: 'Ingreso', derecha: true, render: p => fmtMXNCorto(p.ingreso) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
