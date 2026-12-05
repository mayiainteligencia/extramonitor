import { FileText, Repeat, Users, Wallet } from 'lucide-react';
import { clientesYSolicitudes, cotizacionesConDetalle, retencionYRecompra, rentabilidadPorClienteModalidadProveedor, tarifasVigentes } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { mock } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoCotizacion = (e: string) => (e === 'Aceptada' ? 'ok' : e === 'Rechazada' || e === 'Vencida' ? 'alerta' : 'pend');

export function ComercialVista({ subId }: VistaProps) {
  const cotizaciones = cotizacionesConDetalle();
  const clientes = clientesYSolicitudes();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Clientes activos', valor: fmt(mock.clientes.filter(c => c.estatus === 'Activo').length), icono: <Users size={20} /> },
      { etiqueta: 'Cotizaciones aceptadas', valor: fmt(cotizaciones.filter(c => c.estatus === 'Aceptada').length), icono: <FileText size={20} /> },
      { etiqueta: 'Solicitudes abiertas', valor: fmt(mock.solicitudes.filter(s => s.estatus !== 'Cerrada').length) },
      { etiqueta: 'Tarifas vigentes', valor: fmt(tarifasVigentes().filter(t => t.vigente).length), icono: <Wallet size={20} /> },
    ]} />
  );

  if (subId === 'cotizaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Cotizaciones" flush>
          <DataTable keyOf={c => c.id} filas={cotizaciones} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Modalidad', render: c => c.modalidad },
            { titulo: 'Importe', derecha: true, render: c => fmtMXNCorto(c.importe.importeReporte) },
            { titulo: 'Margen previsto', derecha: true, render: c => `${c.margenPrevistoPct}%` },
            { titulo: 'Estatus', render: c => <Etiqueta tono={tonoCotizacion(c.estatus)}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'tarifas-vigencias') {
    const tarifas = tarifasVigentes();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Tarifas y vigencias" flush>
            <DataTable keyOf={t => t.id} filas={tarifas} columnas={[
              { titulo: 'Proveedor', render: t => <b>{t.proveedor}</b> },
              { titulo: 'Modalidad', render: t => t.modalidad },
              { titulo: 'Ruta', render: t => `${t.origenCiudad} → ${t.destinoCiudad}` },
              { titulo: 'Vigencia', render: t => `${t.vigenciaInicio} a ${t.vigenciaFin}` },
              { titulo: 'Vigente', render: t => <Etiqueta tono={t.vigente ? 'ok' : 'alerta'}>{t.vigente ? 'Sí' : 'No'}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'costos-margen-previsto') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Costos y margen previsto por cotización" flush>
          <DataTable keyOf={c => c.id} filas={cotizaciones} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Importe cotizado', derecha: true, render: c => fmtMXNCorto(c.importe.importeReporte) },
            { titulo: 'Margen previsto', derecha: true, render: c => `${c.margenPrevistoPct}%` },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'retencion-recompra') {
    const clientesRec = retencionYRecompra();
    const retenidos = clientesRec.filter(c => c.recurrente).length;
    const tasa = clientesRec.length ? (retenidos / clientesRec.length) * 100 : 0;
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Tasa de retención', valor: `${tasa.toFixed(0)}%`, icono: <Repeat size={20} /> },
          { etiqueta: 'Clientes con 2+ operaciones', valor: fmt(retenidos) },
        ]} />
        <BentoItem size="full">
          <Card titulo="Retención y recompra" flush>
            <DataTable keyOf={c => c.cliente} filas={clientesRec.filter(c => c.operaciones > 0)} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
              { titulo: 'Operaciones', derecha: true, render: c => fmt(c.operaciones) },
              { titulo: 'Recurrente', render: c => <Etiqueta tono={c.recurrente ? 'ok' : 'pend'}>{c.recurrente ? 'Sí' : 'No'}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'rentabilidad-cliente') {
    const { porCliente } = rentabilidadPorClienteModalidadProveedor();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Rentabilidad por cliente" flush>
            <DataTable keyOf={c => c.nombre} filas={porCliente} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.nombre}</b> },
              { titulo: 'Margen acumulado', derecha: true, render: c => fmtMXNCorto(c.margen) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // clientes y solicitudes (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">Empresas y distribuidores — cada solicitud puede generar una o más cotizaciones antes de convertirse en operación.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Clientes y solicitudes" flush>
          <DataTable keyOf={c => c.id} filas={clientes} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.nombre}</b> },
            { titulo: 'Tipo', render: c => c.tipo },
            { titulo: 'Ciudad', render: c => c.ciudad },
            { titulo: 'Solicitudes', derecha: true, render: c => fmt(c.solicitudes) },
            { titulo: 'Abiertas', derecha: true, render: c => fmt(c.solicitudesAbiertas) },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Activo' ? 'ok' : 'pend'}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
