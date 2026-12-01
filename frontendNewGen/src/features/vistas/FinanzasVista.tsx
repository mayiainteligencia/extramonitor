import { AlertTriangle, BadgeDollarSign, CheckCircle2 } from 'lucide-react';
import {
  compromisosConProveedores, flujoEsperado, kpisFinancieros, rentabilidadPorProveedor, rentabilidadPorSegmento, saldosPendientesPorCliente,
} from '../../application/planeacion/consultas';
import { fmtMXN, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, LABEL_SEMAFORO, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { marcarPagoRealizado, mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart, DonutChart } from '../../ui/charts/charts';
import { Aviso, Boton, Card, DataTable, Etiqueta, useToast } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function FinanzasVista({ subId }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const fin = kpisFinancieros();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Ingreso neto', valor: fmtMXNCorto(fin.ingresoNetoTotal), icono: <BadgeDollarSign size={20} /> },
      { etiqueta: 'Valor total vendido', valor: fmtMXNCorto(fin.valorTotalVendido) },
      { etiqueta: 'Anticipos recibidos', valor: fmtMXNCorto(fin.anticipos), icono: <CheckCircle2 size={20} /> },
      { etiqueta: 'Saldos pendientes', valor: fmtMXNCorto(fin.saldosPendientes), icono: <AlertTriangle size={20} /> },
    ]} />
  );

  if (subId === 'comisiones-honorarios') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Comisiones y honorarios por reserva" flush>
          <DataTable keyOf={r => r.id} filas={mock.reservas} columnas={[
            { titulo: 'Cliente', render: r => <b>{mock.clientes.find(c => c.id === r.clienteId)?.nombre ?? r.clienteId}</b> },
            { titulo: 'Valor total', derecha: true, render: r => fmtMXN(r.valorTotal) },
            { titulo: 'Ingreso neto (agencia)', derecha: true, render: r => fmtMXN(r.ingresoNeto) },
            { titulo: '% de comisión', derecha: true, render: r => `${((r.ingresoNeto / r.valorTotal) * 100).toFixed(1)}%` },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'costos') {
    const costos = rentabilidadPorProveedor();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Costo de servicios por proveedor"><BarChart data={costos.map(c => ({ label: c.proveedor, valores: [c.costoTotal] }))} formato={fmtMXNCorto} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Detalle" flush>
            <DataTable keyOf={c => c.proveedor} filas={costos} columnas={[
              { titulo: 'Proveedor', render: c => <b>{c.proveedor}</b> },
              { titulo: 'Servicios', derecha: true, render: c => String(c.servicios) },
              { titulo: 'Costo total', derecha: true, render: c => fmtMXNCorto(c.costoTotal) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'rentabilidad') {
    const segmentos = rentabilidadPorSegmento();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Ingreso neto por segmento"><DonutChart datos={segmentos.map(s => ({ nombre: s.segmento, valor: s.ingresoNeto }))} formato={fmtMXNCorto} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Rentabilidad por segmento" flush>
            <DataTable keyOf={s => s.segmento} filas={segmentos} columnas={[
              { titulo: 'Segmento', render: s => <b>{s.segmento}</b> },
              { titulo: 'Reservas', derecha: true, render: s => String(s.reservas) },
              { titulo: 'Valor vendido', derecha: true, render: s => fmtMXNCorto(s.valorTotal) },
              { titulo: 'Ingreso neto', derecha: true, render: s => fmtMXNCorto(s.ingresoNeto) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'cobros-pagos') {
    const saldos = saldosPendientesPorCliente();
    const compromisos = compromisosConProveedores(o);
    const nivel = NIVEL_AUTORIZACION.pago;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Marcar un pago como realizado es una acción vinculante. Nivel de autorización: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Saldos pendientes de clientes" flush>
            <DataTable keyOf={s => s.reservaId} vacio="Sin saldos pendientes." filas={saldos} columnas={[
              { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
              { titulo: 'Saldo', derecha: true, render: s => fmtMXN(s.saldo) },
              { titulo: 'Semáforo', render: s => <Etiqueta tono={s.semaforo === 'rojo' ? 'alerta' : s.semaforo === 'amarillo' ? 'pend' : 'ok'}>{LABEL_SEMAFORO[s.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Compromisos con proveedores" flush>
            <DataTable keyOf={p => p.id} vacio="Sin pagos pendientes." filas={compromisos} columnas={[
              { titulo: 'Proveedor', render: p => mock.proveedores.find(x => x.id === p.proveedorId)?.nombre ?? p.proveedorId },
              { titulo: 'Monto', derecha: true, render: p => fmtMXN(p.monto) },
              { titulo: 'Fecha', render: p => p.fecha },
              { titulo: 'Acción', render: p => <Boton onClick={() => { marcarPagoRealizado(p.id); toast({ titulo: 'Pago registrado', msg: p.id }); }}>Marcar pagado</Boton> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'flujo-esperado') {
    const flujo = flujoEsperado();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Flujo esperado por mes (saldos pendientes de cobro)">
            <BarChart data={flujo.map(f => ({ label: f.mes, valores: [f.total] }))} formato={fmtMXNCorto} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // ingresos netos (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="lg"><Card titulo="Ingreso neto vs. costo de proveedores"><BarChart series={['Ingreso neto', 'Costo proveedores']} data={[{ label: 'Total', valores: [fin.ingresoNetoTotal, fin.costoProveedores] }]} formato={fmtMXNCorto} /></Card></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Reservas" flush>
          <DataTable keyOf={r => r.id} filas={mock.reservas} columnas={[
            { titulo: 'Cliente', render: r => <b>{mock.clientes.find(c => c.id === r.clienteId)?.nombre ?? r.clienteId}</b> },
            { titulo: 'Valor total', derecha: true, render: r => fmtMXNCorto(r.valorTotal) },
            { titulo: 'Ingreso neto', derecha: true, render: r => fmtMXNCorto(r.ingresoNeto) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
