import { AlertTriangle, FileText, Users } from 'lucide-react';
import type { EstadoCotizacion } from '../../domain/planeacion/types';
import { concentracionDeClientes, cotizacionesConDetalle, dashboardPorCliente, pedidosYCumplimiento, seguimientoComercial } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { avanzarEstadoCotizacion, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { DonutChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const ESTADOS: EstadoCotizacion[] = ['Borrador', 'En revisión', 'Autorizada', 'Enviada', 'Ganada', 'Perdida'];
const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function ClientesVista({ subId }: VistaProps) {
  const o = useOverrides();
  const cotizaciones = cotizacionesConDetalle(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Cotizaciones activas', valor: fmt(cotizaciones.filter(c => c.estado !== 'Ganada' && c.estado !== 'Perdida').length), icono: <FileText size={20} /> },
      { etiqueta: 'Ganadas', valor: fmt(cotizaciones.filter(c => c.estado === 'Ganada').length) },
      { etiqueta: 'Clientes activos', valor: fmt(dashboardPorCliente().length), icono: <Users size={20} /> },
      { etiqueta: 'Requieren seguimiento', valor: fmt(seguimientoComercial(o).filter(c => c.diasDesdeEmision > 10).length), icono: <AlertTriangle size={20} /> },
    ]} />
  );

  if (subId === 'pedidos-cumplimiento') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Pedidos y cumplimiento" flush>
          <DataTable keyOf={x => x.id} filas={pedidosYCumplimiento(o)} columnas={[
            { titulo: 'Cliente', render: x => <b>{x.cliente}</b> },
            { titulo: 'Entrega estimada', render: x => x.fechaEntregaEstimada },
            { titulo: 'Semáforo', render: x => <Etiqueta tono={tonoNivel(x.semaforo)}>{x.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'dashboard-cliente') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Dashboard por cliente" flush>
          <DataTable keyOf={c => c.cliente} filas={dashboardPorCliente()} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Ventas (cotizaciones ganadas)', derecha: true, render: c => fmtMXNCorto(c.ventas) },
            { titulo: 'Cotizaciones ganadas', derecha: true, render: c => fmt(c.pedidos) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'concentracion-clientes') {
    const concentracion = concentracionDeClientes();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Concentración de clientes"><DonutChart datos={concentracion.map(c => ({ nombre: c.cliente, valor: c.ventas }))} formato={fmtMXNCorto} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Detalle" flush>
            <DataTable keyOf={c => c.cliente} filas={concentracion} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
              { titulo: '% del total', derecha: true, render: c => `${c.pctDelTotal.toFixed(1)}%` },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'seguimiento-comercial') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Seguimiento comercial" flush>
          <DataTable keyOf={c => c.id} filas={seguimientoComercial(o)} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Pieza', render: c => c.pieza },
            { titulo: 'Días desde emisión', derecha: true, render: c => fmt(c.diasDesdeEmision) },
            { titulo: 'Estado', render: c => <Etiqueta tono="pend">{c.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // cotizador industrial inteligente (por defecto) — también permite mover de estado
  return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="alerta">Los borradores de cotización están sujetos a revisión comercial y técnica. Precios y compromisos definitivos requieren autorización humana — la IA no los envía al cliente.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Cotizador industrial inteligente — mover de estado" flush>
          <DataTable keyOf={c => c.id} filas={cotizaciones} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Pieza', render: c => c.pieza },
            { titulo: 'Monto', derecha: true, render: c => fmtMXNCorto(c.monto) },
            { titulo: 'Estado', render: c => (
              <div className="chips">
                {ESTADOS.map(e => (
                  <button key={e} className={`chip ${c.estado === e ? 'is-on' : ''}`} onClick={() => avanzarEstadoCotizacion(c.id, e)}>{e}</button>
                ))}
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
