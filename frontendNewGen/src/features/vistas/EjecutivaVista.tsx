import { AlertTriangle, Boxes, ClipboardList, Wallet } from 'lucide-react';
import { alertasEjecutivo, comprasResumenEjecutivo, indicadorRector, liquidezResumenEjecutivo, oportunidadesCotizacionesResumen, proyectosEnCursoResumen } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function EjecutivaVista({ subId }: VistaProps) {
  const o = useOverrides();
  const { oportunidadesActivas, cotizacionesEnProceso } = oportunidadesCotizacionesResumen(o);
  const proyectosCurso = proyectosEnCursoResumen(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Oportunidades activas', valor: fmt(oportunidadesActivas), icono: <ClipboardList size={20} /> },
      { etiqueta: 'Cotizaciones en proceso', valor: fmt(cotizacionesEnProceso) },
      { etiqueta: 'Proyectos en curso', valor: fmt(proyectosCurso.length), icono: <Boxes size={20} /> },
      { etiqueta: 'Cuentas por cobrar', valor: fmtMXNCorto(liquidezResumenEjecutivo().totalPorCobrar), icono: <Wallet size={20} /> },
    ]} />
  );

  if (subId === 'indicador-rector') {
    const { tiempoPromedio, tasaConversion, margenPromedioGanados } = indicadorRector();
    return (
      <>
        <Kpis items={[
          { etiqueta: 'Tiempo solicitud → cotización autorizada', valor: `${tiempoPromedio.toFixed(1)} días` },
          { etiqueta: 'Tasa de conversión comercial', valor: `${tasaConversion.toFixed(0)}%` },
          { etiqueta: 'Margen de contribución (ganados)', valor: `${margenPromedioGanados.toFixed(1)}%` },
        ]} />
        <BentoItem size="strip"><Aviso tipo="info">Cotizar más rápido sin controlar costos puede aumentar ventas sin mejorar rentabilidad — por eso velocidad, margen y autorización se muestran siempre juntos.</Aviso></BentoItem>
      </>
    );
  }

  if (subId === 'oportunidades-cotizaciones') return (
    <Kpis items={[
      { etiqueta: 'Oportunidades activas', valor: fmt(oportunidadesActivas) },
      { etiqueta: 'Cotizaciones en proceso', valor: fmt(cotizacionesEnProceso) },
    ]} />
  );

  if (subId === 'proyectos-curso') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Proyectos en curso" flush>
          <DataTable keyOf={p => p.id} filas={proyectosCurso} columnas={[
            { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
            { titulo: 'Línea', render: p => p.lineaNegocio },
            { titulo: 'Estado', render: p => <Etiqueta tono="pend">{p.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'costos-margenes') return (
    <>
      <Kpis items={[{ etiqueta: 'Proyectos con margen en riesgo', valor: fmt(alertasEjecutivo(o).margenRiesgo.length), icono: <AlertTriangle size={20} /> }]} />
    </>
  );

  if (subId === 'compras') {
    const { materialesCriticos, pagosVencidos } = comprasResumenEjecutivo();
    return (
      <Kpis items={[
        { etiqueta: 'Materiales críticos en riesgo', valor: fmt(materialesCriticos) },
        { etiqueta: 'Pagos vencidos', valor: fmt(pagosVencidos) },
      ]} />
    );
  }

  if (subId === 'liquidez') {
    const { cxcVencidas, totalPorCobrar } = liquidezResumenEjecutivo();
    return (
      <Kpis items={[
        { etiqueta: 'Cuentas por cobrar vencidas', valor: fmt(cxcVencidas), icono: <AlertTriangle size={20} /> },
        { etiqueta: 'Total por cobrar', valor: fmtMXNCorto(totalPorCobrar) },
      ]} />
    );
  }

  if (subId === 'alertas') {
    const { proyectosRiesgo, margenRiesgo } = alertasEjecutivo(o);
    return (
      <>
        {cabecera}
        <BentoItem size="lg">
          <Card titulo="Proyectos con fecha en riesgo" flush>
            <DataTable keyOf={p => p.id} vacio="Sin proyectos en riesgo." filas={proyectosRiesgo} columnas={[
              { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
              { titulo: 'Fecha comprometida', render: p => p.fechaComprometida },
              { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{p.semaforo}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Proyectos con margen en riesgo" flush>
            <DataTable keyOf={m => m.proyectoId} vacio="Sin alertas de margen." filas={margenRiesgo} columnas={[
              { titulo: 'Cliente', render: m => <b>{m.cliente}</b> },
              { titulo: 'Margen real', derecha: true, render: m => `${m.margenRealPct.toFixed(1)}%` },
              { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{m.semaforo}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // resumen (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">Toda acción con impacto económico, legal o técnico requiere permisos y aprobación humana — la plataforma permite reconstruir qué recomendó la IA y quién autorizó la decisión final.</Aviso></BentoItem>
    </>
  );
}
