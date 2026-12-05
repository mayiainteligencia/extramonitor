import { AlertTriangle, BadgeDollarSign, TrendingDown, Wallet } from 'lucide-react';
import { comisionesConDetalle, conciliacionPagos, finanzasResumen, ingresosPorRamo, vencimientosCobranza } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart } from '../../ui/charts/charts';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function FinanzasVista({ subId }: VistaProps) {
  const { cobradas, pendientes, previstas } = finanzasResumen();
  const vencimientos = vencimientosCobranza();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Comisiones cobradas', valor: fmtMXNCorto(cobradas), icono: <BadgeDollarSign size={20} /> },
      { etiqueta: 'Comisiones pendientes', valor: fmtMXNCorto(pendientes), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Comisiones previstas', valor: fmtMXNCorto(previstas), icono: <Wallet size={20} /> },
      { etiqueta: 'Capital de trabajo', valor: fmtMXNCorto(26000), icono: <TrendingDown size={20} /> },
    ]} />
  );

  if (subId === 'conciliacion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Conciliación de pagos" flush>
          <DataTable keyOf={p => p.id} filas={conciliacionPagos()} columnas={[
            { titulo: 'Póliza', render: p => <b>{p.comision}</b> },
            { titulo: 'Fecha de pago', render: p => p.fecha },
            { titulo: 'Monto', derecha: true, render: p => fmtMXNCorto(p.monto) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'vencimientos-cobranza') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Vencimientos y cobranza por aseguradora y ramo" flush>
          <DataTable keyOf={c => c.id} filas={vencimientos} columnas={[
            { titulo: 'Aseguradora', render: c => <b>{c.aseguradora}</b> },
            { titulo: 'Ramo', render: c => c.ramo },
            { titulo: 'Monto', derecha: true, render: c => fmtMXNCorto(c.monto) },
            { titulo: 'Días vencido', derecha: true, render: c => fmt(c.diasVencido) },
            { titulo: 'Semáforo', render: c => <Etiqueta tono={tonoNivel(c.semaforo)}>{c.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="strip"><Aviso tipo="info">Cobranza de comisiones declarada a ~30 días por Dirección (<Etiqueta tono="pend">declarado</Etiqueta>), no verificada contra el sistema de cartera.</Aviso></BentoItem>
    </>
  );

  if (subId === 'ingresos-ramo') {
    const porRamo = ingresosPorRamo();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Ingresos por ramo"><BarChart data={porRamo.map(r => ({ label: r.ramo, valores: [r.monto] }))} formato={fmtMXNCorto} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'gastos-operativos') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="info">Gastos operativos y obligaciones mensuales: pend. No hay registro detallado disponible todavía para esta demo.</Aviso>
      </BentoItem>
    </>
  );

  if (subId === 'capital-trabajo') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="info">Capital de trabajo mensual declarado por Dirección (~$26,000 MXN, <Etiqueta tono="pend">declarado</Etiqueta>), no auditado. El ciclo de conversión de efectivo queda "pend" sin base validada.</Aviso>
      </BentoItem>
    </>
  );

  if (subId === 'flujo-proyectado') return (
    <>
      <Kpis items={[{ etiqueta: 'Flujo proyectado', valor: 'pend', icono: <TrendingDown size={20} /> }]} />
      <BentoItem size="strip"><Aviso tipo="info">Sin modelo de flujo proyectado validado todavía — requiere costeo y conciliación aprobados por Dirección.</Aviso></BentoItem>
    </>
  );

  // comisiones previstas, cobradas y pendientes (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Comisiones previstas, cobradas y pendientes" flush>
          <DataTable keyOf={c => c.id} filas={comisionesConDetalle()} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Póliza', render: c => c.poliza },
            { titulo: 'Tipo', render: c => <Etiqueta tono={c.tipo === 'Cobrada' ? 'ok' : c.tipo === 'Pendiente' ? 'pend' : 'pend'}>{c.tipo}</Etiqueta> },
            { titulo: 'Monto', derecha: true, render: c => fmtMXNCorto(c.monto) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
