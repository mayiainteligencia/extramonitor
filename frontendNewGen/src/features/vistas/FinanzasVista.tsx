import { AlertTriangle, BadgeDollarSign, CheckCircle2 } from 'lucide-react';
import { carteraPorCliente, flujoPrevisto, kpisFinancieros, margenPorPrograma } from '../../application/planeacion/consultas';
import { fmtMXN, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import { getFacturas, marcarFacturaPagada, mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart, DonutChart, Gauge } from '../../ui/charts/charts';
import { Boton, Card, DataTable, Etiqueta, useToast } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

export function FinanzasVista({ subId }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const fin = kpisFinancieros(o);
  const facturas = getFacturas(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Contratado', valor: fmtMXNCorto(fin.ingresosContratados), icono: <BadgeDollarSign size={20} /> },
      { etiqueta: 'Facturado', valor: fmtMXNCorto(fin.facturado) },
      { etiqueta: 'Cobrado', valor: fmtMXNCorto(fin.cobranzaRealizada), icono: <CheckCircle2 size={20} /> },
      { etiqueta: 'Cartera vencida', valor: fmtMXNCorto(fin.carteraVencida), icono: <AlertTriangle size={20} /> },
    ]} />
  );

  if (subId === 'pagos') {
    const pendientes = facturas.filter(f => f.estatus !== 'Pagada');
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Facturas por cobrar" flush>
            <DataTable keyOf={f => f.id} vacio="No hay facturas pendientes." filas={pendientes} columnas={[
              { titulo: 'Folio', render: f => <b>{f.folio}</b> },
              { titulo: 'Cliente', render: f => mock.clientes.find(c => c.id === f.clienteId)?.nombre ?? '—' },
              { titulo: 'Vence', render: f => f.fechaVencimiento },
              { titulo: 'Monto', derecha: true, render: f => fmtMXN(f.monto) },
              { titulo: 'Estatus', render: f => <Etiqueta tono={f.estatus === 'Vencida' ? 'alerta' : 'pend'}>{f.estatus}</Etiqueta> },
              { titulo: 'Acción', render: f => <Boton onClick={() => { marcarFacturaPagada(f.id); toast({ titulo: 'Pago registrado', msg: f.folio }); }}>Marcar pagada</Boton> },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Pagos registrados" flush>
            <DataTable keyOf={p => p.id} filas={mock.pagos} columnas={[
              { titulo: 'Factura', render: p => mock.facturas.find(f => f.id === p.facturaId)?.folio ?? p.facturaId },
              { titulo: 'Fecha', render: p => p.fecha },
              { titulo: 'Monto', derecha: true, render: p => fmtMXN(p.monto) },
              { titulo: 'Método', render: p => p.metodo },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'cartera-vencida') {
    const cartera = carteraPorCliente(o);
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Cartera vencida por cliente" flush>
            <DataTable keyOf={c => c.cliente} vacio="Sin cartera vencida." filas={cartera} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
              { titulo: 'Monto', derecha: true, render: c => fmtMXN(c.monto) },
              { titulo: 'Días vencido', derecha: true, render: c => String(c.diasVencido) },
              { titulo: 'Semáforo', render: c => <Etiqueta tono={c.semaforo === 'rojo' ? 'alerta' : c.semaforo === 'ambar' ? 'pend' : 'ok'}>{LABEL_SEMAFORO[c.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'flujo-previsto') {
    const flujo = flujoPrevisto(o);
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Flujo previsto por mes (facturas por cobrar)">
            <BarChart data={flujo.map(f => ({ label: f.mes, valores: [f.total] }))} formato={fmtMXNCorto} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'rentabilidad') {
    const margen = margenPorPrograma();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Margen de contribución por programa"><BarChart series={['Ingreso', 'Costo']} data={margen.map(m => ({ label: m.programa, valores: [m.ingreso, m.costo] }))} formato={fmtMXNCorto} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Detalle" flush>
            <DataTable keyOf={m => m.programa} filas={margen} columnas={[
              { titulo: 'Programa', render: m => <b>{m.programa}</b> },
              { titulo: 'Ingreso', derecha: true, render: m => fmtMXNCorto(m.ingreso) },
              { titulo: 'Costo variable', derecha: true, render: m => fmtMXNCorto(m.costo) },
              { titulo: 'Margen', derecha: true, render: m => <b style={{ color: m.margen < 0 ? 'var(--accent)' : 'var(--text)' }}>{fmtMXNCorto(m.margen)}</b> },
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
      <BentoItem size="third"><Card titulo="Cobranza"><Gauge valor={fin.cobranzaRealizada} max={fin.cobranzaProgramada || 1} etiqueta="de lo facturado" /></Card></BentoItem>
      <BentoItem size="twothirds">
        <Card titulo="Facturas por estatus"><DonutChart datos={[
          { nombre: 'Pagada', valor: facturas.filter(f => f.estatus === 'Pagada').length },
          { nombre: 'Pendiente', valor: facturas.filter(f => f.estatus === 'Pendiente').length },
          { nombre: 'Vencida', valor: facturas.filter(f => f.estatus === 'Vencida').length },
        ]} formato={v => `${v}`} /></Card>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Facturación" flush>
          <DataTable keyOf={f => f.id} filas={facturas} columnas={[
            { titulo: 'Folio', render: f => <b>{f.folio}</b> },
            { titulo: 'Cliente', render: f => mock.clientes.find(c => c.id === f.clienteId)?.nombre ?? '—' },
            { titulo: 'Fecha', render: f => f.fecha },
            { titulo: 'Monto', derecha: true, render: f => fmtMXN(f.monto) },
            { titulo: 'Estatus', render: f => <Etiqueta tono={f.estatus === 'Pagada' ? 'ok' : f.estatus === 'Vencida' ? 'alerta' : 'pend'}>{f.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
