import { AlertTriangle, Clock, FileCheck, FileX } from 'lucide-react';
import type { EstatusFactura } from '../../domain/planeacion/types';
import { facturasConDetalle, facturasPendientesPorOperacion, incidenciasFacturacion, tiempoProcesoFacturacion, validacionImportes } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { avanzarEstatusFactura, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const ESTATUS: EstatusFactura[] = ['Pendiente', 'Validada', 'Enviada', 'Refacturada', 'Rechazada', 'Pagada'];
const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function FacturacionVista({ subId }: VistaProps) {
  const o = useOverrides();
  const facturas = facturasConDetalle(o);
  const pendientes = facturasPendientesPorOperacion(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Pendientes por operación', valor: fmt(pendientes.length), icono: <Clock size={20} /> },
      { etiqueta: 'Refacturaciones', valor: fmt(facturas.filter(f => f.estatus === 'Refacturada').length) },
      { etiqueta: 'Facturas rechazadas', valor: fmt(facturas.filter(f => f.estatus === 'Rechazada').length), icono: <FileX size={20} /> },
      { etiqueta: 'Facturas pagadas', valor: fmt(facturas.filter(f => f.estatus === 'Pagada').length), icono: <FileCheck size={20} /> },
    ]} />
  );

  if (subId === 'validacion-importes') {
    const validaciones = validacionImportes(o);
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Validación de importes y documentos" flush>
            <DataTable keyOf={f => f.id} filas={validaciones} columnas={[
              { titulo: 'Cliente', render: f => <b>{f.cliente}</b> },
              { titulo: 'Importe facturado', derecha: true, render: f => fmtMXNCorto(f.importe.importeReporte) },
              { titulo: 'Importe esperado', derecha: true, render: f => fmtMXNCorto(f.esperado) },
              { titulo: 'Consistente', render: f => <Etiqueta tono={f.consistente ? 'ok' : 'alerta'}>{f.consistente ? 'Sí' : `Difiere ${f.diferenciaPct.toFixed(1)}%`}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'incidencias-facturacion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Incidencias de facturación" flush>
          <DataTable keyOf={f => f.id} vacio="Sin incidencias de facturación." filas={incidenciasFacturacion(o)} columnas={[
            { titulo: 'Cliente', render: f => <b>{f.cliente}</b> },
            { titulo: 'Importe', derecha: true, render: f => fmtMXNCorto(f.importe.importeReporte) },
            { titulo: 'Estatus', render: f => <Etiqueta tono="alerta">{f.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'refacturaciones-rechazadas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Refacturaciones y rechazadas — mover de estatus" flush>
          <DataTable keyOf={f => f.id} filas={facturas.filter(f => f.estatus === 'Rechazada' || f.estatus === 'Refacturada')} columnas={[
            { titulo: 'Cliente', render: f => <b>{f.cliente}</b> },
            { titulo: 'Estatus', render: f => (
              <div className="chips">
                {ESTATUS.map(e => (
                  <button key={e} className={`chip ${f.estatus === e ? 'is-on' : ''}`} onClick={() => avanzarEstatusFactura(f.id, e)}>{e}</button>
                ))}
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'aprobacion-humana') {
    const nivel = NIVEL_AUTORIZACION.emision_factura;
    const nivelCfdi = NIVEL_AUTORIZACION.cancelacion_refacturacion_cfdi;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Emisión de factura: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta>. Cancelación/refacturación CFDI: <Etiqueta tono={tonoNivel(nivelCfdi)}>{LABEL_AUTORIZACION[nivelCfdi]}</Etiqueta>. El cálculo fiscal y la emisión/cancelación de CFDI se mantienen en sistemas autorizados, bajo revisión competente.</Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Facturas pendientes de aprobación" flush>
            <DataTable keyOf={f => f.id} vacio="Sin facturas pendientes de aprobación." filas={pendientes} columnas={[
              { titulo: 'Cliente', render: f => <b>{f.cliente}</b> },
              { titulo: 'Importe', derecha: true, render: f => fmtMXNCorto(f.importe.importeReporte) },
              { titulo: 'Estatus', render: f => <Etiqueta tono="pend">{f.estatus}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'tiempo-proceso') {
    const { promedioDias, muestras } = tiempoProcesoFacturacion();
    return (
      <>
        <Kpis items={[{ etiqueta: 'Tiempo promedio de facturación', valor: `${promedioDias.toFixed(1)} días`, icono: <AlertTriangle size={20} /> }, { etiqueta: 'Muestras', valor: fmt(muestras) }]} />
        <BentoItem size="strip"><Aviso tipo="info">Se mide desde la liberación real de la operación hasta la emisión de la factura.</Aviso></BentoItem>
      </>
    );
  }

  // pendientes por operación (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Pendientes por operación" flush>
          <DataTable keyOf={f => f.id} vacio="Sin pendientes por operación." filas={pendientes} columnas={[
            { titulo: 'Operación', render: f => f.operacionId },
            { titulo: 'Cliente', render: f => <b>{f.cliente}</b> },
            { titulo: 'Importe', derecha: true, render: f => fmtMXNCorto(f.importe.importeReporte) },
            { titulo: 'Estatus', render: f => <Etiqueta tono="pend">{f.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
