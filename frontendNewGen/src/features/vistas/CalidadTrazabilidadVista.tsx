import { useState } from 'react';
import { Database, Plus, ShieldCheck, UserCog } from 'lucide-react';
import { cumplimientoFechas, tiemposPreparacionRevisionSupervision } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { crearPropuesta, getBitacora, listaVersiones, mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Gauge } from '../../ui/charts/charts';
import { Aviso, Boton, Card, DataTable, Etiqueta, useToast } from '../../ui/widgets';
import { GuardarVersionModal } from './compartido/GuardarVersionModal';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');
const FUENTES = [
  { nombre: 'SGI (sistema oficial de horas)', estado: 'Conectado' },
  { nombre: 'Auditor Legajo', estado: 'Conectado' },
  { nombre: 'Odoo', estado: 'Conciliando' },
  { nombre: 'CONTPAQi', estado: 'Conciliando' },
];

export function CalidadTrazabilidadVista({ subId }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const [modal, setModal] = useState(false);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Colaboradores', valor: fmt(mock.colaboradores.length), icono: <UserCog size={20} /> },
      { etiqueta: 'Revisiones registradas', valor: fmt(mock.revisiones.length) },
      { etiqueta: 'Supervisiones registradas', valor: fmt(mock.supervisiones.length), icono: <ShieldCheck size={20} /> },
      { etiqueta: 'Fuentes conectadas', valor: fmt(FUENTES.filter(f => f.estado === 'Conectado').length), icono: <Database size={20} /> },
    ]} />
  );

  if (subId === 'historial-revisiones') {
    const tiempos = tiemposPreparacionRevisionSupervision();
    return (
      <>
        {cabecera}
        <BentoItem size="lg">
          <Card titulo="Tiempos de preparación → revisión → supervisión" flush>
            <DataTable keyOf={t => t.rubro} filas={tiempos} columnas={[
              { titulo: 'Rubro', render: t => <b>{t.rubro}</b> },
              { titulo: 'Preparación → revisión', derecha: true, render: t => t.diasPreparacionARevision != null ? `${t.diasPreparacionARevision} días` : '—' },
              { titulo: 'Revisión → supervisión', derecha: true, render: t => t.diasRevisionASupervision != null ? `${t.diasRevisionASupervision} días` : '—' },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Revisiones y supervisiones" flush>
            <DataTable keyOf={r => r.id} filas={mock.revisiones} columnas={[
              { titulo: 'Rubro', render: r => mock.rubros.find(x => x.id === r.rubroId)?.nombre ?? r.rubroId },
              { titulo: 'Revisor', render: r => mock.colaboradores.find(c => c.id === r.revisorId)?.nombre ?? r.revisorId },
              { titulo: 'Fecha', render: r => r.fecha },
              { titulo: 'Resultado', render: r => <Etiqueta tono={r.resultado === 'Aprobado' ? 'ok' : 'pend'}>{r.resultado}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'observaciones-calidad') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Observaciones" flush>
          <DataTable keyOf={x => x.id} filas={mock.observaciones} columnas={[
            { titulo: 'Rubro', render: x => mock.rubros.find(r => r.id === x.rubroId)?.nombre ?? x.rubroId },
            { titulo: 'Descripción', render: x => x.descripcion },
            { titulo: 'Fecha', render: x => x.fecha },
            { titulo: 'Estatus', render: x => <Etiqueta tono={x.estatus === 'Atendida' ? 'ok' : 'pend'}>{x.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'versiones-aprobaciones') {
    const versiones = listaVersiones(o);
    const nivel = NIVEL_AUTORIZACION.aprobacion_papel_trabajo;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">La IA no aprueba papeles de trabajo ni declara una revisión concluida. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="xl"><Card titulo="Historial de versiones"><LineaTiempo versiones={versiones} /></Card></BentoItem>
        <BentoItem size="wide">
          <Card titulo="Bitácora de actividad">
            <div className="insights">{getBitacora(o, 20).length === 0 ? <p>Todavía no hay cambios registrados en esta sesión.</p> : getBitacora(o, 20).map(b => <p key={b.id}>{b.mensaje}</p>)}</div>
          </Card>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Versiones" derecha={<Boton onClick={() => setModal(true)}><Plus size={14} /> Nueva versión</Boton>} flush>
            <DataTable keyOf={v => v.id} filas={versiones} columnas={[
              { titulo: 'Versión', render: v => <b>{v.etiqueta}</b> },
              { titulo: 'Motivo', render: v => v.motivo },
              { titulo: 'Autor', render: v => v.autor },
              { titulo: 'Estado', render: v => <Etiqueta tono={v.estado === 'aprobada' ? 'ok' : v.estado === 'rechazada' ? 'alerta' : 'pend'}>{v.estado}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        {modal && <GuardarVersionModal onCerrar={() => setModal(false)} onGuardar={(etiqueta, motivo) => {
          crearPropuesta({ etiqueta, motivo, monto: 0 });
          toast({ titulo: 'Versión registrada', msg: `${etiqueta} — pendiente de revisión.` });
        }} />}
      </>
    );
  }

  if (subId === 'reportes-cumplimiento') {
    const cumple = cumplimientoFechas();
    return (
      <>
        {cabecera}
        <BentoItem size="third"><Card titulo="Cumplimiento de fechas"><Gauge valor={cumple.pct} etiqueta="de rubros cerrados a tiempo" formato={v => `${v.toFixed(0)}%`} /></Card></BentoItem>
        <BentoItem size="twothirds">
          <Card titulo="Reporte de cumplimiento">
            <p className="insights"><span><b>{cumple.aTiempo}</b> de <b>{cumple.total}</b> rubros cerrados a tiempo frente a su fecha comprometida.</span></p>
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'fuentes-conciliacion') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">El SGI nacional sigue siendo el sistema oficial de horas — esta plataforma lo complementa, no lo sustituye.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Fuentes y conciliación" flush>
          <DataTable keyOf={f => f.nombre} filas={FUENTES} columnas={[
            { titulo: 'Fuente', render: f => <b>{f.nombre}</b> },
            { titulo: 'Estado', render: f => <Etiqueta tono={f.estado === 'Conectado' ? 'ok' : 'pend'}>{f.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // roles y permisos (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Roles y permisos" flush>
          <DataTable keyOf={c => c.id} filas={mock.colaboradores} columnas={[
            { titulo: 'Colaborador', render: c => <b>{c.nombre}</b> },
            { titulo: 'Rol', render: c => <Etiqueta tono="pend">{c.rol}</Etiqueta> },
            { titulo: 'Equipo', render: c => mock.equipos.find(e => e.id === c.equipoId)?.nombre ?? '—' },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
