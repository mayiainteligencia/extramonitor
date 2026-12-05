import { useState } from 'react';
import { AlertTriangle, BadgeDollarSign, CheckCircle2, Clock } from 'lucide-react';
import { carteraConsolidada, cobrosRealizados, concentracionCartera, diasPromedioCobranza, seguimientoCompromisos, vencimientosYAntiguedad } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Boton, Card, DataTable, Etiqueta, useToast } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function CobranzaVista({ subId }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const [borrador, setBorrador] = useState('');
  const cartera = carteraConsolidada(o);
  const vencimientos = vencimientosYAntiguedad(o);
  const diasPromedio = diasPromedioCobranza();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Días promedio de cobranza', valor: diasPromedio.toFixed(0), icono: <Clock size={20} /> },
      { etiqueta: 'Cartera vencida', valor: fmt(vencimientos.filter(v => v.semaforo === 'rojo').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Cartera total pendiente', valor: fmtMXNCorto(cartera.reduce((s, f) => s + f.importe.importeReporte, 0)), icono: <BadgeDollarSign size={20} /> },
      { etiqueta: 'Cobros realizados', valor: fmt(cobrosRealizados().length), icono: <CheckCircle2 size={20} /> },
    ]} />
  );

  if (subId === 'vencimientos-antiguedad') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Vencimientos y antigüedad" flush>
          <DataTable keyOf={f => f.id} filas={vencimientos} columnas={[
            { titulo: 'Cliente', render: f => <b>{f.cliente}</b> },
            { titulo: 'Vence', render: f => f.fechaVencimiento },
            { titulo: 'Días vencido', derecha: true, render: f => fmt(f.diasVencido) },
            { titulo: 'Importe', derecha: true, render: f => fmtMXNCorto(f.importe.importeReporte) },
            { titulo: 'Semáforo', render: f => <Etiqueta tono={tonoNivel(f.semaforo)}>{f.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'seguimiento-compromisos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Seguimiento y compromisos de pago" flush>
          <DataTable keyOf={c => c.id} filas={seguimientoCompromisos()} columnas={[
            { titulo: 'Factura', render: c => c.factura },
            { titulo: 'Fecha compromiso', render: c => c.fechaCompromiso },
            { titulo: 'Monto', derecha: true, render: c => fmtMXNCorto(c.monto.importeReporte) },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Cumplido' ? 'ok' : c.estatus === 'Incumplido' ? 'alerta' : 'pend'}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alertas') {
    const nivel = NIVEL_AUTORIZACION.alerta_cobranza;
    const nivelPrediccion = NIVEL_AUTORIZACION.prediccion_retraso_pago;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="info">Alertas de cobranza por reglas: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta>. Predicción de retrasos de pago: <Etiqueta tono="pend">pend</Etiqueta> — etapa posterior, {LABEL_AUTORIZACION[nivelPrediccion].toLowerCase()}.</Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Cartera en riesgo" flush>
            <DataTable keyOf={f => f.id} vacio="Sin cartera en riesgo." filas={vencimientos.filter(v => v.semaforo !== 'verde')} columnas={[
              { titulo: 'Cliente', render: f => <b>{f.cliente}</b> },
              { titulo: 'Días vencido', derecha: true, render: f => fmt(f.diasVencido) },
              { titulo: 'Importe', derecha: true, render: f => fmtMXNCorto(f.importe.importeReporte) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'cobros-realizados') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Cobros realizados" flush>
          <DataTable keyOf={c => c.id} filas={cobrosRealizados()} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Fecha', render: c => c.fecha },
            { titulo: 'Método', render: c => c.metodo },
            { titulo: 'Monto', derecha: true, render: c => fmtMXNCorto(c.monto.importeReporte) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'borradores-comunicacion') {
    const nivel = NIVEL_AUTORIZACION.comunicacion_cliente;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Las comunicaciones a clientes son borradores aprobados por Administración. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Borrador de comunicación de cobranza">
            <label className="fld">Mensaje<textarea value={borrador} onChange={e => setBorrador(e.target.value)} placeholder="Estimado cliente, le recordamos que la factura... (pendiente de aprobación de Administración)" /></label>
            <Boton disabled={!borrador.trim()} onClick={() => { toast({ titulo: 'Borrador guardado', msg: 'Pendiente de aprobación de Administración.' }); setBorrador(''); }}>Guardar borrador</Boton>
          </Card>
        </BentoItem>
      </>
    );
  }

  // cartera consolidada (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Cartera consolidada" flush>
          <DataTable keyOf={f => f.id} filas={cartera} columnas={[
            { titulo: 'Cliente', render: f => <b>{f.cliente}</b> },
            { titulo: 'Vence', render: f => f.fechaVencimiento },
            { titulo: 'Importe', derecha: true, render: f => fmtMXNCorto(f.importe.importeReporte) },
            { titulo: 'Estatus', render: f => <Etiqueta tono="pend">{f.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="strip">
        <Aviso tipo="info">Concentración de cartera en el cliente principal: {concentracionCartera(o)[0] ? `${concentracionCartera(o)[0].pct.toFixed(0)}%` : '0%'}.</Aviso>
      </BentoItem>
    </>
  );
}
