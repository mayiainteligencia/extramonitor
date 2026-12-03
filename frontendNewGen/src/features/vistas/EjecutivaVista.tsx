import { AlertTriangle, BadgeDollarSign, CheckSquare, Percent } from 'lucide-react';
import { cotizacionesConSemaforo, kpisComerciales, pedidosConSemaforo } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, LABEL_SEMAFORO, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { listaVersiones, mock, setEstadoVersion, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { DonutChart } from '../../ui/charts/charts';
import { Aviso, Boton, Card, DataTable, Etiqueta, KpiCard, useToast } from '../../ui/widgets';
import { InsightsCard } from './compartido/InsightsCard';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function EjecutivaVista({ subId, rol }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const com = kpisComerciales(o);
  const pendientes = listaVersiones(o).filter(v => v.estado === 'pendiente');

  if (subId === 'kpis-semanales') return (
    <>
      <Kpis items={[
        { etiqueta: 'Cotizaciones emitidas', valor: fmt(com.cotizacionesEmitidas) },
        { etiqueta: 'Aceptadas', valor: fmt(com.cotizacionesAceptadas) },
        { etiqueta: 'Pendientes', valor: fmt(com.cotizacionesPendientes) },
        { etiqueta: 'Tasa de conversión', valor: `${com.tasaConversion.toFixed(1)}%`, icono: <Percent size={20} /> },
      ]} />
      <BentoItem size="full">
        <Card titulo="Cotizaciones de la semana" flush>
          <DataTable keyOf={c => c.id} filas={mock.cotizaciones} columnas={[
            { titulo: 'Cliente', render: c => mock.clientes.find(x => x.id === c.clienteId)?.nombre ?? c.clienteId },
            { titulo: 'Producto/servicio', render: c => <b>{c.productoServicio}</b> },
            { titulo: 'Importe', derecha: true, render: c => fmtMXNCorto(c.importe) },
            { titulo: 'Etapa', render: c => <Etiqueta tono="pend">{c.etapa}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alertas-desviaciones') {
    const riesgo = cotizacionesConSemaforo(o).filter(c => c.semaforo !== 'verde' && c.etapa !== 'Aceptada' && c.etapa !== 'Rechazada');
    const pedidosRiesgo = pedidosConSemaforo().filter(p => p.semaforo !== 'verde');
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Cotizaciones en riesgo', valor: fmt(riesgo.length), icono: <AlertTriangle size={20} /> },
          { etiqueta: 'Pedidos en riesgo', valor: fmt(pedidosRiesgo.length) },
          { etiqueta: 'Oportunidades activas', valor: fmt(com.oportunidadesActivas) },
          { etiqueta: 'Aprobaciones pendientes', valor: fmt(pendientes.length) },
        ]} />
        <BentoItem size="lg">
          <Card titulo="Cotizaciones sin contacto reciente" flush>
            <DataTable keyOf={c => c.id} vacio="Sin cotizaciones en riesgo." filas={riesgo} columnas={[
              { titulo: 'Cliente', render: c => mock.clientes.find(x => x.id === c.clienteId)?.nombre ?? c.clienteId },
              { titulo: 'Días sin contacto', derecha: true, render: c => fmt(c.diasSinContacto) },
              { titulo: 'Semáforo', render: c => <Etiqueta tono={tonoNivel(c.semaforo)}>{LABEL_SEMAFORO[c.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Pedidos con fecha en riesgo" flush>
            <DataTable keyOf={p => p.id} vacio="Sin pedidos en riesgo." filas={pedidosRiesgo} columnas={[
              { titulo: 'Pedido', render: p => <b>{p.id}</b> },
              { titulo: 'Cliente', render: p => mock.clientes.find(x => x.id === p.clienteId)?.nombre ?? p.clienteId },
              { titulo: 'Compromiso', render: p => p.fechaCompromiso },
              { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{LABEL_SEMAFORO[p.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'aprobaciones-pendientes') {
    const nivel = NIVEL_AUTORIZACION.validacion_tecnica_cotizacion;
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Pendientes', valor: fmt(pendientes.length), icono: <CheckSquare size={20} /> },
          { etiqueta: 'Impacto económico', valor: fmtMXNCorto(pendientes.reduce((s, v) => s + Math.abs(v.delta_inversion ?? 0), 0)) },
          { etiqueta: 'Autores', valor: fmt(new Set(pendientes.map(v => v.autor)).size) },
          { etiqueta: 'Nivel de autorización', valor: LABEL_AUTORIZACION[nivel] },
        ]} />
        <BentoItem size="strip">
          <Aviso tipo="info">La IA no inventa cantidades, tolerancias ni costos. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Aprobaciones pendientes" flush>
            <DataTable keyOf={v => v.id} vacio="No hay aprobaciones pendientes." filas={pendientes} columnas={[
              { titulo: 'Versión', render: v => <b>{v.etiqueta}</b> },
              { titulo: 'Motivo', render: v => v.motivo },
              { titulo: 'Autor', render: v => v.autor },
              { titulo: 'Fecha', render: v => v.fecha },
              { titulo: 'Acciones', render: v => (
                <div style={{ display: 'flex', gap: 6 }}>
                  <Boton onClick={() => { setEstadoVersion(v.id, 'aprobada'); toast({ titulo: 'Versión aprobada', msg: v.etiqueta }); }}>Aprobar</Boton>
                  <Boton variante="peligro" onClick={() => { setEstadoVersion(v.id, 'rechazada'); toast({ titulo: 'Versión rechazada', msg: v.etiqueta }); }}>Rechazar</Boton>
                </div>
              ) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // resumen
  return (
    <>
      <BentoItem size="kpi"><KpiCard etiqueta="Valor cotizado" valor={fmtMXNCorto(com.valorCotizaciones)} icono={<BadgeDollarSign size={20} />} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Ventas confirmadas" valor={fmtMXNCorto(com.valorVentasConfirmadas)} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Tasa de conversión" valor={`${com.tasaConversion.toFixed(1)}%`} icono={<Percent size={20} />} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Aprobaciones pendientes" valor={fmt(pendientes.length)} icono={<CheckSquare size={20} />} /></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Cotizaciones por etapa"><DonutChart datos={Object.entries(mock.cotizaciones.reduce<Record<string, number>>((acc, c) => { acc[c.etapa] = (acc[c.etapa] ?? 0) + 1; return acc; }, {})).map(([nombre, valor]) => ({ nombre, valor }))} formato={v => `${v}`} /></Card>
      </BentoItem>
      <BentoItem size="lg"><InsightsCard rol={rol} /></BentoItem>
    </>
  );
}
