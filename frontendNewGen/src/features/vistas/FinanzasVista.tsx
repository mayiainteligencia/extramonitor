import { BadgeDollarSign, CalendarClock, HandCoins, Landmark } from 'lucide-react';
import { cuentasPorPagarConSemaforo, facturasConSemaforo, flujoProyectadoPorMes, kpisFinancieros, rentabilidadPorProyecto } from '../../application/planeacion/consultas';
import { fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import { mock } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function FinanzasVista({ subId }: VistaProps) {
  const fin = kpisFinancieros();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Por cobrar', valor: fmtMXNCorto(fin.facturasPorCobrar), icono: <BadgeDollarSign size={20} /> },
      { etiqueta: 'Saldos vencidos', valor: fmtMXNCorto(fin.saldosVencidos), icono: <CalendarClock size={20} /> },
      { etiqueta: 'Cobrado', valor: fmtMXNCorto(fin.cobrosRecibidos), icono: <HandCoins size={20} /> },
      { etiqueta: 'Por pagar', valor: fmtMXNCorto(fin.cuentasPorPagar), icono: <Landmark size={20} /> },
    ]} />
  );

  if (subId === 'cuentas-cobrar') {
    const facturas = facturasConSemaforo();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Cuentas por cobrar y vencimientos" flush>
            <DataTable keyOf={f => f.id} filas={facturas} columnas={[
              { titulo: 'Folio', render: f => <b>{f.folio}</b> },
              { titulo: 'Cliente', render: f => mock.clientes.find(c => c.id === f.clienteId)?.nombre ?? f.clienteId },
              { titulo: 'Monto', derecha: true, render: f => fmtMXNCorto(f.monto) },
              { titulo: 'Vencimiento', render: f => f.fechaVencimiento },
              { titulo: 'Semáforo', render: f => <Etiqueta tono={tonoNivel(f.semaforo)}>{LABEL_SEMAFORO[f.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'cobranza') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Cobranza realizada" flush>
          <DataTable keyOf={c => c.id} filas={mock.cobros} columnas={[
            { titulo: 'Factura', render: c => c.facturaId },
            { titulo: 'Fecha', render: c => c.fecha },
            { titulo: 'Monto', derecha: true, render: c => fmtMXNCorto(c.monto) },
            { titulo: 'Método', render: c => c.metodo },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'cuentas-pagar') {
    const cuentas = cuentasPorPagarConSemaforo();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Obligaciones y cuentas por pagar" flush>
            <DataTable keyOf={cp => cp.id} filas={cuentas} columnas={[
              { titulo: 'Proveedor', render: cp => <b>{cp.proveedor}</b> },
              { titulo: 'Concepto', render: cp => cp.concepto },
              { titulo: 'Monto', derecha: true, render: cp => fmtMXNCorto(cp.monto) },
              { titulo: 'Vencimiento', render: cp => cp.fechaVencimiento },
              { titulo: 'Semáforo', render: cp => <Etiqueta tono={tonoNivel(cp.semaforo)}>{LABEL_SEMAFORO[cp.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'flujo-proyectado') {
    const flujo = flujoProyectadoPorMes();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Flujo operativo proyectado por mes"><BarChart data={flujo.map(f => ({ label: f.mes, valores: [f.total] }))} formato={fmtMXNCorto} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'margen-proyecto') {
    const rentabilidad = rentabilidadPorProyecto();
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="info">Margen por proyecto: pend. Aún no hay registros de costeo suficientes ni honorarios/ingresos netos autorizados para calcularlo. No se estima con datos inventados.</Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Margen por proyecto" flush>
            <DataTable keyOf={r => r.pedido} filas={rentabilidad} columnas={[
              { titulo: 'Pedido', render: r => <b>{r.pedido}</b> },
              { titulo: 'Cliente', render: r => r.cliente },
              { titulo: 'Margen', render: () => <Etiqueta tono="pend">pend</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // facturación (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Facturación" flush>
          <DataTable keyOf={f => f.id} filas={mock.facturas} columnas={[
            { titulo: 'Folio', render: f => <b>{f.folio}</b> },
            { titulo: 'Cliente', render: f => mock.clientes.find(c => c.id === f.clienteId)?.nombre ?? f.clienteId },
            { titulo: 'Pedido', render: f => f.pedidoId },
            { titulo: 'Monto', derecha: true, render: f => fmtMXNCorto(f.monto) },
            { titulo: 'Estatus', render: f => <Etiqueta tono={f.estatus === 'Pagada' ? 'ok' : f.estatus === 'Vencida' ? 'alerta' : 'pend'}>{f.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
