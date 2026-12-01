import { AlertTriangle, BadgeDollarSign, CheckSquare, Package } from 'lucide-react';
import {
  alertasReposicion, incidenciasPorTipo, kpisComerciales, kpisRentabilidad, ordenesConSemaforo, ventasPorCanal, ventasPorModelo,
} from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, LABEL_SEMAFORO, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { listaVersiones, setEstadoVersion, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart, DonutChart } from '../../ui/charts/charts';
import { Aviso, Boton, Card, DataTable, Etiqueta, KpiCard, useToast } from '../../ui/widgets';
import { InsightsCard } from './compartido/InsightsCard';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function EjecutivaVista({ subId, rol }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const com = kpisComerciales();
  const rent = kpisRentabilidad();
  const pendientes = listaVersiones(o).filter(v => v.estado === 'pendiente');

  if (subId === 'indicadores-rectores') return (
    <>
      <Kpis items={[
        { etiqueta: 'Unidades vendidas', valor: fmt(com.unidadesVendidas), icono: <Package size={20} /> },
        { etiqueta: 'Ingresos netos', valor: fmtMXNCorto(com.ingresosNetos) },
        { etiqueta: 'Margen de contribución', valor: `${rent.margenPct.toFixed(1)}%` },
        { etiqueta: 'Costos variables', valor: fmtMXNCorto(rent.costosVariables) },
      ]} />
      <BentoItem size="full">
        <Card titulo="Ventas por modelo" flush>
          <BarChart data={ventasPorModelo().map(v => ({ label: v.modelo, valores: [v.ingreso] }))} formato={fmtMXNCorto} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alertas') {
    const alertas = alertasReposicion();
    const retrasadas = ordenesConSemaforo(o).filter(x => x.semaforo !== 'verde');
    const incidencias = incidenciasPorTipo();
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Alertas de inventario', valor: fmt(alertas.length), icono: <AlertTriangle size={20} /> },
          { etiqueta: 'Órdenes en riesgo', valor: fmt(retrasadas.length) },
          { etiqueta: 'Tipos de incidencia', valor: fmt(incidencias.length) },
          { etiqueta: 'Decisiones por autorizar', valor: fmt(pendientes.length) },
        ]} />
        <BentoItem size="lg">
          <Card titulo="Alertas de inventario" flush>
            <DataTable keyOf={a => a.item} vacio="Sin alertas de inventario." filas={alertas} columnas={[
              { titulo: 'Ítem', render: a => <b>{a.item}</b> },
              { titulo: 'Tipo', render: a => a.tipo },
              { titulo: 'Semáforo', render: a => <Etiqueta tono={tonoNivel(a.semaforo)}>{LABEL_SEMAFORO[a.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Órdenes en riesgo" flush>
            <DataTable keyOf={x => x.id} vacio="Sin órdenes en riesgo." filas={retrasadas} columnas={[
              { titulo: 'Orden', render: x => <b>{x.id}</b> },
              { titulo: 'Etapa', render: x => x.etapa },
              { titulo: 'Días de retraso', derecha: true, render: x => fmt(x.diasRetraso) },
              { titulo: 'Semáforo', render: x => <Etiqueta tono={tonoNivel(x.semaforo)}>{LABEL_SEMAFORO[x.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'decisiones') {
    const nivel = NIVEL_AUTORIZACION.aprobacion_diseno;
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Pendientes', valor: fmt(pendientes.length), icono: <CheckSquare size={20} /> },
          { etiqueta: 'Impacto económico', valor: fmtMXNCorto(pendientes.reduce((s, v) => s + Math.abs(v.delta_inversion ?? 0), 0)) },
          { etiqueta: 'Autores', valor: fmt(new Set(pendientes.map(v => v.autor)).size) },
          { etiqueta: 'Nivel de autorización', valor: LABEL_AUTORIZACION[nivel] },
        ]} />
        <BentoItem size="strip">
          <Aviso tipo="info">Toda decisión de diseño requiere autorización humana explícita. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Decisiones por autorizar" flush>
            <DataTable keyOf={v => v.id} vacio="No hay decisiones pendientes." filas={pendientes} columnas={[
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
  const canales = ventasPorCanal();
  return (
    <>
      <BentoItem size="kpi"><KpiCard etiqueta="Ingresos netos" valor={fmtMXNCorto(com.ingresosNetos)} icono={<BadgeDollarSign size={20} />} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Unidades vendidas" valor={fmt(com.unidadesVendidas)} icono={<Package size={20} />} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Margen de contribución" valor={`${rent.margenPct.toFixed(1)}%`} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Decisiones pendientes" valor={fmt(pendientes.length)} icono={<CheckSquare size={20} />} /></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Ventas por canal"><DonutChart datos={canales.map(c => ({ nombre: c.canal, valor: c.ingreso }))} formato={fmtMXNCorto} /></Card>
      </BentoItem>
      <BentoItem size="lg"><InsightsCard rol={rol} /></BentoItem>
    </>
  );
}
