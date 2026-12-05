import { AlertTriangle, BadgeDollarSign, TrendingDown, Wallet } from 'lucide-react';
import { cuentasPorCobrarConSemaforo, programacionPagos, recursosComprometidosEnProyectos, vencimientosPorPlazo } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function FinanzasVista({ subId }: VistaProps) {
  const o = useOverrides();
  const cxc = cuentasPorCobrarConSemaforo();
  const pagos = programacionPagos();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Cuentas por cobrar', valor: fmtMXNCorto(cxc.filter(c => c.estatus !== 'Pagada').reduce((s, c) => s + c.monto, 0)), icono: <Wallet size={20} /> },
      { etiqueta: 'Cuentas vencidas', valor: fmt(cxc.filter(c => c.semaforo === 'rojo').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Pagos programados', valor: fmtMXNCorto(pagos.filter(p => p.estatus !== 'Pagado').reduce((s, p) => s + p.monto, 0)), icono: <BadgeDollarSign size={20} /> },
      { etiqueta: 'Capital de trabajo', valor: 'pend', icono: <TrendingDown size={20} /> },
    ]} />
  );

  if (subId === 'vencimientos') {
    const porPlazo = vencimientosPorPlazo();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Vencimientos por plazo de cliente" flush>
            <DataTable keyOf={p => String(p.plazoDias)} filas={porPlazo} columnas={[
              { titulo: 'Plazo', render: p => <b>{p.plazoDias} días</b> },
              { titulo: 'Cuentas', derecha: true, render: p => fmt(p.cantidad) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'programacion-pagos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Programación de pagos y compromisos de compra" flush>
          <DataTable keyOf={p => p.id} filas={pagos} columnas={[
            { titulo: 'Proveedor', render: p => <b>{p.proveedor}</b> },
            { titulo: 'Monto', derecha: true, render: p => fmtMXNCorto(p.monto) },
            { titulo: 'Compromiso', render: p => p.fechaCompromiso },
            { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{p.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'recursos-comprometidos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Recursos comprometidos en proyectos" flush>
          <DataTable keyOf={r => r.proyecto} filas={recursosComprometidosEnProyectos(o)} columnas={[
            { titulo: 'Cliente', render: r => <b>{r.cliente}</b> },
            { titulo: 'Costos comprometidos', derecha: true, render: r => fmtMXNCorto(r.costosComprometidos) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'proyeccion-escenarios') return (
    <>
      <Kpis items={[{ etiqueta: 'Proyección por escenarios', valor: 'pend', icono: <TrendingDown size={20} /> }]} />
      <BentoItem size="strip"><Aviso tipo="info">Sin modelo validado de escenarios predictivos — incluir retraso de clientes requiere una base histórica que todavía no existe.</Aviso></BentoItem>
    </>
  );

  if (subId === 'capital-trabajo') return (
    <>
      <Kpis items={[{ etiqueta: 'Capital de trabajo', valor: 'pend', icono: <Wallet size={20} /> }]} />
      <BentoItem size="strip"><Aviso tipo="info">La empresa no proporcionó ingresos, número de proyectos ni margen con línea base — sin datos para calcular capital de trabajo.</Aviso></BentoItem>
    </>
  );

  if (subId === 'evaluacion-inversion') return (
    <>
      <Kpis items={[{ etiqueta: 'Evaluación de alternativas de inversión', valor: 'pend', icono: <TrendingDown size={20} /> }]} />
      <BentoItem size="strip"><Aviso tipo="alerta">ROI, VPN y periodo de recuperación van marcados "pend": la Dirección decide inversiones y los indicadores financieros no sustituyen esa decisión.</Aviso></BentoItem>
    </>
  );

  // cuentas por cobrar (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Cuentas por cobrar" flush>
          <DataTable keyOf={c => c.id} filas={cxc} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Monto', derecha: true, render: c => fmtMXNCorto(c.monto) },
            { titulo: 'Plazo', derecha: true, render: c => `${c.plazoDias} días` },
            { titulo: 'Estatus', render: c => <Etiqueta tono={tonoNivel(c.semaforo)}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
