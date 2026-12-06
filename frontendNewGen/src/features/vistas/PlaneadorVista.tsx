import { useState } from 'react';
import { AlertTriangle, ClipboardList, Factory, TrendingUp } from 'lucide-react';
import { aprobacionHumanaPlan, comparadorEconomico, generadorEscenarios, modeloCapacidad, moldesHerramentales, pedidosConRequerimientos, programaAutorizado, restriccionesActivas, seguimientoPlanEjecutado } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import type { EstadoOrdenProduccion } from '../../domain/planeacion/types';
import { avanzarEstadoOrden, setEstadoVersion, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart } from '../../ui/charts/charts';
import { Aviso, Boton, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const ESTADOS: EstadoOrdenProduccion[] = ['Planeada', 'En producción', 'En inspección de calidad', 'Entregada'];
const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function PlaneadorVista({ subId }: VistaProps) {
  const o = useOverrides();
  const [borrador, setBorrador] = useState('');
  const pedidos = pedidosConRequerimientos();
  const ordenes = seguimientoPlanEjecutado(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Pedidos activos', valor: fmt(pedidos.length), icono: <ClipboardList size={20} /> },
      { etiqueta: 'Órdenes en riesgo de fecha', valor: fmt(ordenes.filter(x => x.semaforo !== 'verde').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Escenarios comparables', valor: fmt(generadorEscenarios().length) },
      { etiqueta: 'Restricciones activas', valor: fmt(restriccionesActivas().length) },
    ]} />
  );

  if (subId === 'modelo-capacidad') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Modelo de capacidad" flush>
          <DataTable keyOf={m => m.id} filas={modeloCapacidad()} columnas={[
            { titulo: 'Máquina', render: m => <b>{m.nombre}</b> },
            { titulo: 'Capacidad por turno (h)', derecha: true, render: m => fmt(m.turnoCapacidadHoras) },
            { titulo: 'Utilización', derecha: true, render: m => `${m.utilizacionPct.toFixed(1)}%` },
            { titulo: 'Estatus', render: m => <Etiqueta tono={m.estatus === 'Operativa' ? 'ok' : m.estatus === 'En mantenimiento' ? 'pend' : 'alerta'}>{m.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'moldes-herramentales') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Moldes y herramentales" flush>
          <DataTable keyOf={m => m.id} filas={moldesHerramentales()} columnas={[
            { titulo: 'Molde', render: m => <b>{m.nombre}</b> },
            { titulo: 'Código', render: m => m.codigo },
            { titulo: 'Estatus', render: m => <Etiqueta tono={m.estatus === 'Operativo' ? 'ok' : m.estatus === 'En mantenimiento' ? 'pend' : 'alerta'}>{m.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'restricciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Restricciones" flush>
          <DataTable keyOf={r => r.id} filas={restriccionesActivas()} columnas={[
            { titulo: 'Restricción', render: r => r.descripcion },
            { titulo: 'Tipo', render: r => <Etiqueta tono="pend">{r.tipo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'generador-escenarios') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">Separar simulación de ejecución: un escenario simulado nunca cambia el programa; solo el programa autorizado por una persona se vuelve oficial.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Generador de escenarios" flush>
          <DataTable keyOf={e => e.id} filas={generadorEscenarios()} columnas={[
            { titulo: 'Escenario', render: e => <b>{e.nombre}</b> },
            { titulo: 'Cumplimiento', derecha: true, render: e => `${e.cumplimientoPct.toFixed(1)}%` },
            { titulo: 'Horas extra', derecha: true, render: e => fmt(e.horasExtra) },
            { titulo: 'Cambios no programados', derecha: true, render: e => fmt(e.cambiosNoProgramados) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'comparador-economico') {
    const comparativo = comparadorEconomico();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Comparador económico"><BarChart data={comparativo.map(e => ({ label: e.nombre, valores: [e.costoEstimado] }))} formato={fmtMXNCorto} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'recomendador-planes') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="alerta">La IA solo consulta, explica escenarios y prepara reportes — no sustituye los cálculos de optimización matemática ni libera el programa.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Recomendador de planes (borrador)">
          <label className="fld">Recomendación<textarea value={borrador} onChange={e => setBorrador(e.target.value)} placeholder="Con base en la Alternativa 1, se recomienda nivelar turnos en Inyectoras 05 y 11... (pendiente de revisión del Gerente de Producción)" /></label>
          <Boton disabled={!borrador.trim()} onClick={() => setBorrador('')}>Guardar recomendación</Boton>
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'aprobacion-humana') {
    const versiones = aprobacionHumanaPlan(o);
    return (
      <>
        {cabecera}
        <BentoItem size="strip"><Aviso tipo="alerta">La liberación de programa requiere autorización humana expresa — la IA no la ejecuta por su cuenta.</Aviso></BentoItem>
        <BentoItem size="full">
          <Card titulo="Aprobación humana" flush>
            <DataTable keyOf={v => v.id} vacio="Sin propuestas de programa pendientes." filas={versiones} columnas={[
              { titulo: 'Propuesta', render: v => <b>{v.etiqueta}</b> },
              { titulo: 'Autor', render: v => v.autor },
              { titulo: 'Estado', render: v => <Etiqueta tono={v.estado === 'aprobada' ? 'ok' : v.estado === 'rechazada' ? 'alerta' : 'pend'}>{v.estado}</Etiqueta> },
              { titulo: 'Acción', render: v => v.estado === 'pendiente' ? (
                <div style={{ display: 'flex', gap: 6 }}>
                  <Boton onClick={() => setEstadoVersion(v.id, 'aprobada')}>Aprobar</Boton>
                  <Boton variante="borde" onClick={() => setEstadoVersion(v.id, 'rechazada')}>Rechazar</Boton>
                </div>
              ) : '—' },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'programa-autorizado') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Programa autorizado" flush>
          <DataTable keyOf={x => x.id} filas={programaAutorizado(o)} columnas={[
            { titulo: 'Cliente', render: x => <b>{x.cliente}</b> },
            { titulo: 'Pieza', render: x => x.pieza },
            { titulo: 'Máquina', render: x => x.maquina },
            { titulo: 'Estado', render: x => <Etiqueta tono="pend">{x.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'seguimiento-plan-ejecutado') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Seguimiento plan vs ejecutado — mover de etapa" flush>
          <DataTable keyOf={x => x.id} filas={ordenes} columnas={[
            { titulo: 'Cliente', render: x => <b>{x.cliente}</b> },
            { titulo: 'Entrega estimada', render: x => x.fechaEntregaEstimada },
            { titulo: 'Semáforo', render: x => <Etiqueta tono={tonoNivel(x.semaforo)}>{x.semaforo}</Etiqueta> },
            { titulo: 'Estado', render: x => (
              <div className="chips">
                {ESTADOS.map(e => (
                  <button key={e} className={`chip ${x.estado === e ? 'is-on' : ''}`} onClick={() => avanzarEstadoOrden(x.id, e)}>{e}</button>
                ))}
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // pedidos y requerimientos (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Pedidos y requerimientos" flush>
          <DataTable keyOf={p => p.id} filas={pedidos} columnas={[
            { titulo: 'Cliente', render: p => <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Factory size={14} />{p.cliente}</div> },
            { titulo: 'Pieza', render: p => p.pieza },
            { titulo: 'Cantidad', derecha: true, render: p => fmt(p.cantidad) },
            { titulo: 'Compromiso', render: p => p.fechaCompromiso },
            { titulo: 'Prioridad', render: p => <Etiqueta tono={p.prioridad === 'Alta' ? 'alerta' : p.prioridad === 'Media' ? 'pend' : 'ok'}>{p.prioridad}</Etiqueta> },
            { titulo: 'Requerimientos completos', render: p => <Etiqueta tono={p.requerimientos.every(r => r.completo) ? 'ok' : 'alerta'}>{p.requerimientos.filter(r => r.completo).length}/{p.requerimientos.length}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="strip"><Aviso tipo="info"><TrendingUp size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />{fmt(ordenes.filter(x => x.semaforo !== 'verde').length)} órdenes requieren atención de fecha esta semana.</Aviso></BentoItem>
    </>
  );
}
