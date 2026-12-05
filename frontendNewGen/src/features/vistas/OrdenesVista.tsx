import { Camera, ClipboardCheck, Users, Wrench } from 'lucide-react';
import type { EstatusOrden } from '../../domain/planeacion/types';
import { actividadesResponsables, cierreAutorizacion, diagnosticoTecnico, evidenciasFotograficas, ordenesConDetalle, refaccionesRequeridas, registroEquipoCliente, trabajosAdicionalesConDetalle } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { avanzarEstatusOrden, listaVersiones, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const ESTATUS: EstatusOrden[] = ['Abierta', 'En diagnóstico', 'En ejecución', 'Esperando refacción', 'Concluida', 'Facturada'];
const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function OrdenesVista({ subId }: VistaProps) {
  const o = useOverrides();
  const ordenes = ordenesConDetalle(o);
  const trabajos = trabajosAdicionalesConDetalle();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Órdenes abiertas', valor: fmt(ordenes.filter(or => or.estatus !== 'Facturada').length), icono: <Wrench size={20} /> },
      { etiqueta: 'Órdenes concluidas', valor: fmt(ordenes.filter(or => or.estatus === 'Concluida' || or.estatus === 'Facturada').length), icono: <ClipboardCheck size={20} /> },
      { etiqueta: 'Trabajos adicionales', valor: fmt(trabajos.length) },
      { etiqueta: 'Pendientes de autorizar', valor: fmt(trabajos.filter(t => t.estatus === 'Pendiente').length) },
    ]} />
  );

  if (subId === 'registro-equipo-cliente') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Registro de equipo y cliente" flush>
          <DataTable keyOf={e => e.id} filas={registroEquipoCliente()} columnas={[
            { titulo: 'Cliente', render: e => <b>{e.cliente}</b> },
            { titulo: 'Marca', render: e => e.marca },
            { titulo: 'Modelo', render: e => e.modelo },
            { titulo: 'Serie', render: e => e.serie },
            { titulo: 'Horas de uso', derecha: true, render: e => fmt(e.horasUso) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'diagnostico-tecnico') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Diagnóstico técnico" flush>
          <DataTable keyOf={h => h.id} filas={diagnosticoTecnico()} columnas={[
            { titulo: 'Orden', render: h => h.orden },
            { titulo: 'Hallazgo', render: h => h.descripcion },
            { titulo: 'Fecha', render: h => h.fecha },
            { titulo: 'Trabajo adicional', render: h => <Etiqueta tono={h.requiereTrabajoAdicional ? 'alerta' : 'ok'}>{h.requiereTrabajoAdicional ? 'Sí' : 'No'}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'actividades-responsables') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Actividades y responsables" flush>
          <DataTable keyOf={r => r.responsable} filas={actividadesResponsables(o)} columnas={[
            { titulo: 'Responsable', render: r => <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Users size={14} />{r.responsable}</div> },
            { titulo: 'Órdenes totales', derecha: true, render: r => fmt(r.total) },
            { titulo: 'Abiertas', derecha: true, render: r => fmt(r.abiertas) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'refacciones-requeridas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Refacciones requeridas" flush>
          <DataTable keyOf={m => m.id} vacio="Sin refacciones comprometidas." filas={refaccionesRequeridas()} columnas={[
            { titulo: 'Orden', render: m => m.ordenId },
            { titulo: 'Producto', render: m => <b>{m.producto}</b> },
            { titulo: 'Cantidad', derecha: true, render: m => fmt(m.cantidad) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'evidencias-fotograficas') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="info"><Camera size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />El registro digital apoya el control documental; no es certificación automática de condiciones seguras ni sustituye procedimientos, inspecciones u obligaciones aplicables (NOM-006-STPS-2023).</Aviso>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Evidencias fotográficas por hallazgo" flush>
          <DataTable keyOf={e => e.id} filas={evidenciasFotograficas()} columnas={[
            { titulo: 'Orden', render: e => e.orden },
            { titulo: 'Hallazgo', render: e => e.descripcion },
            { titulo: 'Evidencia registrada', render: e => <Etiqueta tono={e.evidenciaRegistrada ? 'ok' : 'pend'}>{e.evidenciaRegistrada ? 'Sí' : 'No'}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'trabajos-adicionales') {
    const nivel = NIVEL_AUTORIZACION.trabajo_adicional;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Ningún trabajo adicional se considera autorizado solo por recomendación de IA. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Trabajos adicionales y cotizaciones complementarias" flush>
            <DataTable keyOf={t => t.id} filas={trabajos} columnas={[
              { titulo: 'Orden', render: t => t.orden },
              { titulo: 'Descripción', render: t => t.descripcion },
              { titulo: 'Monto', derecha: true, render: t => fmtMXNCorto(t.monto) },
              { titulo: 'Estatus', render: t => <Etiqueta tono={t.estatus === 'Autorizado' ? 'ok' : t.estatus === 'Rechazado' ? 'alerta' : 'pend'}>{t.estatus}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'cierre-autorizacion') {
    const versiones = listaVersiones(o);
    const pendientes = cierreAutorizacion(o);
    const nivel = NIVEL_AUTORIZACION.orden_aprobada;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">El cierre de orden requiere autorización humana. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full"><Card titulo="Historial de decisiones"><LineaTiempo versiones={versiones} /></Card></BentoItem>
        <BentoItem size="full">
          <Card titulo="Órdenes pendientes de cierre" flush>
            <DataTable keyOf={op => op.id} vacio="Sin órdenes pendientes de cierre." filas={pendientes} columnas={[
              { titulo: 'Orden', render: op => <b>{op.id}</b> },
              { titulo: 'Cliente', render: op => op.cliente },
              { titulo: 'Estatus', render: op => <Etiqueta tono="pend">{op.estatus}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // órdenes abiertas y concluidas (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Órdenes abiertas y concluidas — mover de estatus" flush>
          <DataTable keyOf={op => op.id} filas={ordenes} columnas={[
            { titulo: 'Orden', render: op => <b>{op.id}</b> },
            { titulo: 'Cliente', render: op => op.cliente },
            { titulo: 'Tipo', render: op => op.tipoOperacion },
            { titulo: 'Estatus', render: op => (
              <div className="chips">
                {ESTATUS.map(e => (
                  <button key={e} className={`chip ${op.estatus === e ? 'is-on' : ''}`} onClick={() => avanzarEstatusOrden(op.id, e)}>{e}</button>
                ))}
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
