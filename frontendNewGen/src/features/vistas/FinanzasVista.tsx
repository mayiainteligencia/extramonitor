import { AlertTriangle, BadgeDollarSign, TrendingDown, Wallet } from 'lucide-react';
import { cobrosConSemaforo, fechasPagoYSaldos, gastosPorProyecto, honorariosConDetalle, margenPorServicio, proyectosPendientesFacturacion } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function FinanzasVista({ subId }: VistaProps) {
  const o = useOverrides();
  const cobros = cobrosConSemaforo();
  const honorarios = honorariosConDetalle();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Honorarios contratados', valor: fmtMXNCorto(honorarios.reduce((s, h) => s + h.monto, 0)), icono: <Wallet size={20} /> },
      { etiqueta: 'Cobrado', valor: fmtMXNCorto(cobros.filter(c => c.estatus === 'Pagado').reduce((s, c) => s + c.monto, 0)), icono: <BadgeDollarSign size={20} /> },
      { etiqueta: 'Cobranza vencida', valor: fmt(cobros.filter(c => c.semaforo === 'rojo').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Pendientes de facturación', valor: fmt(proyectosPendientesFacturacion(o).length) },
    ]} />
  );

  const avisoValidacion = <BentoItem size="strip"><Aviso tipo="info">Cifras sujetas a validación de la contadora externa — la Dirección y la contadora conservan la revisión final de cualquier cifra financiera.</Aviso></BentoItem>;

  if (subId === 'ingresos-cobranza') return (
    <>
      {cabecera}
      {avisoValidacion}
      <BentoItem size="full">
        <Card titulo="Ingresos facturados y cobranza" flush>
          <DataTable keyOf={c => c.id} filas={cobros} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Monto', derecha: true, render: c => fmtMXNCorto(c.monto) },
            { titulo: 'Fecha', render: c => c.fecha },
            { titulo: 'Estatus', render: c => <Etiqueta tono={tonoNivel(c.semaforo)}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'gastos-costos') {
    const gastos = gastosPorProyecto();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Gastos y costos por proyecto"><BarChart data={gastos.map(g => ({ label: g.servicio, valores: [g.costos] }))} formato={fmtMXNCorto} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'margen-servicio') return (
    <>
      {cabecera}
      {avisoValidacion}
      <BentoItem size="full">
        <Card titulo="Margen de contribución por servicio" flush>
          <DataTable keyOf={m => m.servicio} filas={margenPorServicio()} columnas={[
            { titulo: 'Cliente', render: m => <b>{m.cliente}</b> },
            { titulo: 'Área', render: m => m.area },
            { titulo: 'Ingreso', derecha: true, render: m => fmtMXNCorto(m.ingreso) },
            { titulo: 'Costos', derecha: true, render: m => fmtMXNCorto(m.costos) },
            { titulo: 'Margen', derecha: true, render: m => fmtMXNCorto(m.margen) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'fechas-pago-saldos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Fechas de pago y saldos" flush>
          <DataTable keyOf={c => c.id} filas={fechasPagoYSaldos()} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Fecha', render: c => c.fecha },
            { titulo: 'Monto', derecha: true, render: c => fmtMXNCorto(c.monto) },
            { titulo: 'Días vencido', derecha: true, render: c => fmt(c.diasVencido) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'flujo-proyectado') return (
    <>
      <Kpis items={[{ etiqueta: 'Flujo proyectado', valor: 'pend', icono: <TrendingDown size={20} /> }]} />
      <BentoItem size="strip"><Aviso tipo="info">La empresa no proporcionó ingresos, número de proyectos ni capacidad mensual — sin base para proyectar flujo todavía.</Aviso></BentoItem>
    </>
  );

  if (subId === 'pendientes-facturacion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Proyectos pendientes de facturación" flush>
          <DataTable keyOf={s => s.id} vacio="Sin proyectos pendientes de facturación." filas={proyectosPendientesFacturacion(o)} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Área', render: s => s.area },
            { titulo: 'Estado', render: s => <Etiqueta tono="pend">{s.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // honorarios contratados (por defecto)
  return (
    <>
      {cabecera}
      {avisoValidacion}
      <BentoItem size="full">
        <Card titulo="Honorarios contratados" flush>
          <DataTable keyOf={h => h.id} filas={honorarios} columnas={[
            { titulo: 'Cliente', render: h => <b>{h.cliente}</b> },
            { titulo: 'Monto', derecha: true, render: h => fmtMXNCorto(h.monto) },
            { titulo: 'Fecha pactada', render: h => h.fechaPactada },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
