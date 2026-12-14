import { AlertTriangle, BadgeDollarSign, FileCheck, FileClock } from 'lucide-react';
import { cobranza, comparativos, facturasConDetalle, importesCostosPorOrden, margenesPorServicioLinea, pedidosSeguimientoConDetalle, pendientesFacturacion, validacionDocumental } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function FacturacionRentabilidadVista({ subId }: VistaProps) {
  const o = useOverrides();
  const { sinFactura, pendientes } = pendientesFacturacion(o);
  const cartera = cobranza();
  const pedidosSaldo = pedidosSeguimientoConDetalle(o).filter(p => p.saldo > 0 && p.estatus !== 'Cancelado');

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Pendientes de facturación', valor: fmt(sinFactura.length + pendientes.length), icono: <FileClock size={20} /> },
      { etiqueta: 'Cartera vencida', valor: fmt(cartera.filter(c => c.semaforo === 'rojo').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Facturas pagadas', valor: fmt(facturasConDetalle().filter(f => f.estatus === 'Pagada').length), icono: <FileCheck size={20} /> },
      { etiqueta: 'Cartera pendiente', valor: fmtMXNCorto(cartera.reduce((s, f) => s + f.importe, 0)), icono: <BadgeDollarSign size={20} /> },
    ]} />
  );

  if (subId === 'validacion-documental') {
    const nivel = NIVEL_AUTORIZACION.facturacion_definitiva;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">La facturación definitiva requiere autorización humana; la emisión de CFDI permanece en el sistema fiscal autorizado. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Validación documental" flush>
            <DataTable keyOf={f => f.id} filas={validacionDocumental()} columnas={[
              { titulo: 'Cliente', render: f => <b>{f.cliente}</b> },
              { titulo: 'Importe', derecha: true, render: f => fmtMXNCorto(f.importe) },
              { titulo: 'Costos de la orden', derecha: true, render: f => fmtMXNCorto(f.costosTotales) },
              { titulo: 'Consistente', render: f => <Etiqueta tono={f.consistente ? 'ok' : 'alerta'}>{f.consistente ? 'Sí' : 'No'}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'importes-costos-orden') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Importes y costos por orden" flush>
          <DataTable keyOf={i => i.orden} filas={importesCostosPorOrden()} columnas={[
            { titulo: 'Orden', render: i => <b>{i.orden}</b> },
            { titulo: 'Cliente', render: i => i.cliente },
            { titulo: 'Ingreso', derecha: true, render: i => fmtMXNCorto(i.ingreso) },
            { titulo: 'Costos', derecha: true, render: i => fmtMXNCorto(i.costos) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'cobranza') return (
    <>
      {cabecera}
      <BentoItem size="lg">
        <Card titulo="Cobranza de facturas" flush>
          <DataTable keyOf={f => f.id} filas={cartera} columnas={[
            { titulo: 'Cliente', render: f => <b>{f.cliente}</b> },
            { titulo: 'Vence', render: f => f.fechaVencimiento },
            { titulo: 'Días vencido', derecha: true, render: f => fmt(f.diasVencido) },
            { titulo: 'Importe', derecha: true, render: f => fmtMXNCorto(f.importe) },
            { titulo: 'Semáforo', render: f => <Etiqueta tono={tonoNivel(f.semaforo)}>{f.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Anticipos y saldos por cobrar en pedidos" flush>
          <DataTable keyOf={p => p.id} filas={pedidosSaldo} columnas={[
            { titulo: 'Pedido', render: p => <b>{p.folio}</b> },
            { titulo: 'Cliente', render: p => p.cliente },
            { titulo: 'Anticipo', derecha: true, render: p => fmtMXNCorto(p.anticipo) },
            { titulo: 'Saldo', derecha: true, render: p => <b>{fmtMXNCorto(p.saldo)}</b> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'margenes-servicio-linea') {
    const margenes = margenesPorServicioLinea();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Márgenes por servicio / línea de negocio" flush>
            <DataTable keyOf={m => m.tipoOperacion} filas={margenes} columnas={[
              { titulo: 'Línea de negocio', render: m => <b>{m.tipoOperacion}</b> },
              { titulo: 'Margen', derecha: true, render: m => fmtMXNCorto(m.margen) },
              { titulo: 'Margen %', derecha: true, render: m => `${m.margenPct.toFixed(1)}%` },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'comparativos') {
    const datos = comparativos();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Comparativo de márgenes por línea de negocio"><BarChart data={datos.map(d => ({ label: d.tipoOperacion, valores: [d.margen] }))} formato={fmtMXNCorto} /></Card></BentoItem>
      </>
    );
  }

  // pendientes de facturación (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Órdenes concluidas sin factura" flush>
          <DataTable keyOf={s => `${s.orden}-${s.i}`} vacio="Sin órdenes concluidas pendientes de facturar." filas={sinFactura.map((s, i) => ({ ...s, i }))} columnas={[
            { titulo: 'Orden', render: s => <b>{s.orden}</b> },
            { titulo: 'Cliente', render: s => s.cliente },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Facturas pendientes" flush>
          <DataTable keyOf={f => f.id} vacio="Sin facturas pendientes." filas={pendientes} columnas={[
            { titulo: 'Cliente', render: f => <b>{f.cliente}</b> },
            { titulo: 'Importe', derecha: true, render: f => fmtMXNCorto(f.importe) },
            { titulo: 'Estatus', render: f => <Etiqueta tono="pend">{f.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
