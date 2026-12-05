import { AlertTriangle, ClipboardList, PackageSearch, Truck } from 'lucide-react';
import { alertasCalendario, cobranza, faltantes, margenContribucionPorOperacion, pendientesFacturacion } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { listaVersiones, mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function EjecutivaVista({ subId }: VistaProps) {
  const o = useOverrides();
  const { sinFactura, pendientes } = pendientesFacturacion();
  const cartera = cobranza();
  const vencimientosRenta = alertasCalendario();
  const faltanteProductos = faltantes();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Leads recibidos', valor: fmt(mock.leads.length), icono: <ClipboardList size={20} /> },
      { etiqueta: 'Órdenes abiertas', valor: fmt(mock.ordenes.filter(or => or.estatus !== 'Facturada').length), icono: <Truck size={20} /> },
      { etiqueta: 'Pendientes de facturación', valor: fmt(sinFactura.length + pendientes.length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Faltantes de inventario', valor: fmt(faltanteProductos.length), icono: <PackageSearch size={20} /> },
    ]} />
  );

  if (subId === 'indicadores-rectores') {
    const margenes = margenContribucionPorOperacion();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Margen de contribución por operación" flush>
            <DataTable keyOf={m => m.ordenId} filas={margenes} columnas={[
              { titulo: 'Orden', render: m => <b>{m.ordenId}</b> },
              { titulo: 'Cliente', render: m => m.cliente },
              { titulo: 'Tipo', render: m => m.tipoOperacion },
              { titulo: 'Margen', derecha: true, render: m => fmtMXNCorto(m.margen) },
              { titulo: 'Margen %', derecha: true, render: m => `${m.margenPct.toFixed(1)}%` },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'alertas') return (
    <>
      {cabecera}
      <BentoItem size="lg">
        <Card titulo="Cartera en riesgo" flush>
          <DataTable keyOf={f => f.id} vacio="Sin facturas vencidas." filas={cartera.filter(f => f.semaforo !== 'verde')} columnas={[
            { titulo: 'Cliente', render: f => <b>{f.cliente}</b> },
            { titulo: 'Vence', render: f => f.fechaVencimiento },
            { titulo: 'Importe', derecha: true, render: f => fmtMXNCorto(f.importe) },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Mantenimiento y contratos por vencer" flush>
          <DataTable keyOf={m => m.id} vacio="Sin alertas de calendario." filas={vencimientosRenta.filter(m => m.semaforo !== 'verde')} columnas={[
            { titulo: 'Tipo', render: m => m.tipo },
            { titulo: 'Fecha programada', render: m => m.fechaProgramada },
            { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{m.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'pendientes-autorizacion') {
    const versiones = listaVersiones(o).filter(v => v.estado === 'pendiente');
    const nivel = NIVEL_AUTORIZACION.trabajo_adicional;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Ningún trabajo adicional, precio definitivo u orden se considera autorizado solo por recomendación de IA. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full"><Card titulo="Pendientes de autorización"><LineaTiempo versiones={versiones} /></Card></BentoItem>
      </>
    );
  }

  // resumen (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Faltantes de inventario" flush>
          <DataTable keyOf={p => p.id} vacio="Sin faltantes." filas={faltanteProductos} columnas={[
            { titulo: 'Producto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Categoría', render: p => p.categoria },
            { titulo: 'Stock', derecha: true, render: p => fmt(p.stock) },
            { titulo: 'Mínimo', derecha: true, render: p => fmt(p.stockMinimo) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
