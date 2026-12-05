import { AlertTriangle, CalendarClock, TrendingDown, Wallet } from 'lucide-react';
import { brechaLiquidez, calendarioVencimientos, cuentasPorCobrar, cuentasPorPagar, escenariosCobranza, flujoOperativoProyectado, monedaYTipoCambioResumen } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function FinanzasVista({ subId }: VistaProps) {
  const o = useOverrides();
  const cxc = cuentasPorCobrar(o);
  const cxp = cuentasPorPagar();
  const { flujo } = flujoOperativoProyectado();
  const { brecha, enRiesgo } = brechaLiquidez();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Cuentas por cobrar', valor: fmtMXNCorto(cxc), icono: <Wallet size={20} /> },
      { etiqueta: 'Cuentas por pagar', valor: fmtMXNCorto(cxp) },
      { etiqueta: 'Flujo operativo proyectado', valor: fmtMXNCorto(flujo), icono: flujo >= 0 ? undefined : <TrendingDown size={20} /> },
      { etiqueta: 'Brecha de liquidez', valor: enRiesgo ? 'En riesgo' : 'Sin brecha', icono: <AlertTriangle size={20} /> },
    ]} />
  );

  if (subId === 'cuentas-cobrar') return (
    <>
      {cabecera}
      <BentoItem size="full"><Card titulo="Cuentas por cobrar"><p className="insights"><span>Total pendiente de cobro: <strong>{fmtMXNCorto(cxc)}</strong>. Ver detalle en Cobranza y cartera.</span></p></Card></BentoItem>
    </>
  );

  if (subId === 'cuentas-pagar') return (
    <>
      {cabecera}
      <BentoItem size="full"><Card titulo="Cuentas por pagar y obligaciones con proveedores"><p className="insights"><span>Total pendiente de pago a proveedores: <strong>{fmtMXNCorto(cxp)}</strong>.</span></p></Card></BentoItem>
    </>
  );

  if (subId === 'calendario-vencimientos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Calendario de vencimientos" flush>
          <DataTable keyOf={v => `${v.fecha}-${v.i}`} filas={calendarioVencimientos().map((v, i) => ({ ...v, i }))} columnas={[
            { titulo: 'Fecha', render: v => v.fecha },
            { titulo: 'Tipo', render: v => v.tipo },
            { titulo: 'Monto', derecha: true, render: v => fmtMXNCorto(v.monto) },
            { titulo: 'Estatus', render: v => <Etiqueta tono={v.estatus === 'Cumplido' || v.estatus === 'Pagado' ? 'ok' : v.estatus === 'Incumplido' || v.estatus === 'Vencido' ? 'alerta' : 'pend'}>{v.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'flujo-operativo-proyectado') {
    const { cobrosEsperados, pagosEsperados } = flujoOperativoProyectado();
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Cobros esperados', valor: fmtMXNCorto(cobrosEsperados), icono: <CalendarClock size={20} /> },
          { etiqueta: 'Pagos esperados', valor: fmtMXNCorto(pagosEsperados) },
          { etiqueta: 'Flujo proyectado', valor: fmtMXNCorto(flujo) },
        ]} />
        <BentoItem size="strip"><Aviso tipo="info">Flujo operativo proyectado = cobros esperados − pagos operativos esperados. Es una proyección operativa, no un flujo de caja contable.</Aviso></BentoItem>
      </>
    );
  }

  if (subId === 'brecha-liquidez') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo={enRiesgo ? 'alerta' : 'ok'}>{enRiesgo ? `Brecha de liquidez proyectada: ${fmtMXNCorto(Math.abs(brecha))} por debajo de lo necesario.` : 'Sin brecha de liquidez proyectada con los compromisos actuales.'}</Aviso>
      </BentoItem>
    </>
  );

  if (subId === 'escenarios-cobranza') {
    const nivel = NIVEL_AUTORIZACION.escenario_tarifa;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="info">Simulación, no predicción confiable. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Escenarios de cobranza" flush>
            <DataTable keyOf={e => e.escenario} filas={escenariosCobranza()} columnas={[
              { titulo: 'Escenario', render: e => <b>{e.escenario}</b> },
              { titulo: 'Monto', derecha: true, render: e => fmtMXNCorto(e.monto) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // moneda y tipo de cambio (por defecto)
  const nivelTc = NIVEL_AUTORIZACION.tipo_cambio;
  return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="alerta">Los tipos de cambio nunca se determinan sin fuente verificable. Nivel: <Etiqueta tono={tonoNivel(nivelTc)}>{LABEL_AUTORIZACION[nivelTc]}</Etiqueta></Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Moneda y tipo de cambio" flush>
          <DataTable keyOf={m => `${m.moneda}-${m.fechaReferencia}`} filas={monedaYTipoCambioResumen()} columnas={[
            { titulo: 'Moneda original', render: m => <b>{m.moneda}</b> },
            { titulo: 'Tipo de cambio', derecha: true, render: m => m.tipoCambio.toFixed(2) },
            { titulo: 'Fecha de referencia', render: m => m.fechaReferencia },
            { titulo: 'Registros', derecha: true, render: m => fmt(m.registros) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
