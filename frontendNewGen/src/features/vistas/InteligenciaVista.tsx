import { AlertTriangle, ListOrdered, ShieldAlert, Target } from 'lucide-react';
import { alertasYCausas, historialAccionesConDetalle, priorizacionAcciones, semaforoPedidos } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { LABEL_RIESGO } from '../../domain/planeacion/metricas';
import { listaVersiones, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const tonoRiesgo = (n: 'verde' | 'amarillo' | 'rojo' | 'vencido') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

const REGLAS_RIESGO = [
  'Inventario insuficiente para alguna partida del pedido.',
  'Producto comprometido en otros pedidos sin cubrir la cantidad solicitada.',
  'Recepción pendiente de proveedor que afecta la fecha comprometida.',
  'Preparación incompleta a menos de 2 días de la fecha comprometida.',
  'Fecha comprometida próxima sin confirmación de disponibilidad.',
  'Destino incompleto o datos de entrega sin validar.',
  'Incidencia logística abierta asociada al pedido.',
  'Entregas parciales previas en el mismo pedido.',
  'Restricciones de transporte para la ruta o el destino.',
];

export function InteligenciaVista({ subId }: VistaProps) {
  const o = useOverrides();
  const pedidos = semaforoPedidos(o);
  const alertas = alertasYCausas(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'En riesgo', valor: fmt(pedidos.filter(p => p.riesgo === 'rojo').length), icono: <ShieldAlert size={20} /> },
      { etiqueta: 'En observación', valor: fmt(pedidos.filter(p => p.riesgo === 'amarillo').length) },
      { etiqueta: 'Vencidos', valor: fmt(pedidos.filter(p => p.riesgo === 'vencido').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'En tiempo', valor: fmt(pedidos.filter(p => p.riesgo === 'verde').length) },
    ]} />
  );

  if (subId === 'reglas-riesgo') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">El semáforo se calcula con fechas y estados verificables (reglas); no se muestra probabilidad estadística porque no hay modelo de riesgo predictivo validado.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Reglas de riesgo" flush>
          <DataTable keyOf={r => r} filas={REGLAS_RIESGO} columnas={[{ titulo: 'Factor de riesgo modelable', render: r => r }]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alertas-causas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Alertas y causas" flush>
          <DataTable keyOf={p => p.id} vacio="Sin alertas activas." filas={alertas} columnas={[
            { titulo: 'Pedido', render: p => <b>{p.id}</b> },
            { titulo: 'Cliente', render: p => p.cliente },
            { titulo: 'Causa', render: p => p.causa },
            { titulo: 'Riesgo', render: p => <Etiqueta tono={tonoRiesgo(p.riesgo)}>{LABEL_RIESGO[p.riesgo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'priorizacion-acciones') {
    const priorizados = priorizacionAcciones(o);
    return (
      <>
        {cabecera}
        <BentoItem size="strip"><Aviso tipo="alerta">Logística valida cada alerta y prioriza las acciones: revisa el motivo, consulta evidencia y registra la decisión antes de actuar.</Aviso></BentoItem>
        <BentoItem size="full">
          <Card titulo="Priorización de acciones" flush>
            <DataTable keyOf={p => p.id} filas={priorizados} columnas={[
              { titulo: 'Pedido', render: p => <b>{p.id}</b> },
              { titulo: 'Cliente', render: p => p.cliente },
              { titulo: 'Causa', render: p => p.causa },
              { titulo: 'Riesgo', render: p => <Etiqueta tono={tonoRiesgo(p.riesgo)}>{LABEL_RIESGO[p.riesgo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'decision-responsables') {
    const versiones = listaVersiones(o);
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Decisión humana y responsables"><LineaTiempo versiones={versiones} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'historial-acciones') return (
    <>
      <Kpis items={[{ etiqueta: 'Acciones registradas', valor: fmt(historialAccionesConDetalle().length), icono: <ListOrdered size={20} /> }]} />
      <BentoItem size="full">
        <Card titulo="Historial de acciones" flush>
          <DataTable keyOf={a => a.id} filas={historialAccionesConDetalle()} columnas={[
            { titulo: 'Pedido', render: a => a.pedido },
            { titulo: 'Acción', render: a => a.descripcion },
            { titulo: 'Responsable', render: a => a.responsable },
            { titulo: 'Estatus', render: a => <Etiqueta tono={a.estatus === 'Completada' ? 'ok' : 'pend'}>{a.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'precision-anticipacion') return (
    <>
      <Kpis items={[
        { etiqueta: 'Días de anticipación promedio', valor: 'pend', icono: <Target size={20} /> },
        { etiqueta: 'Precisión de alertas', valor: 'pend' },
      ]} />
      <BentoItem size="strip"><Aviso tipo="info">La predicción de riesgo de retraso (SSAC 3) y las recomendaciones (SSAC 4) quedan como etapa posterior. Esta primera fase es visibilidad y alertas por reglas (SSAC 1–2).</Aviso></BentoItem>
    </>
  );

  // semáforo de riesgo (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Semáforo de riesgo" flush>
          <DataTable keyOf={p => p.id} filas={pedidos} columnas={[
            { titulo: 'Pedido', render: p => <b>{p.id}</b> },
            { titulo: 'Cliente', render: p => p.cliente },
            { titulo: 'Estado', render: p => p.estado },
            { titulo: 'Días para fecha', derecha: true, render: p => fmt(p.diasParaFecha) },
            { titulo: 'Riesgo', render: p => <Etiqueta tono={tonoRiesgo(p.riesgo)}>{LABEL_RIESGO[p.riesgo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
