import { useState } from 'react';
import { AlertTriangle, FileWarning, ShieldCheck } from 'lucide-react';
import type { EstadoSiniestro } from '../../domain/planeacion/types';
import { condicionesContractualesPorSiniestro, documentosFaltantesPorSiniestro, requisitosPorSiniestro, siniestrosConDetalle } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { avanzarEstadoSiniestro, listaVersiones, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Boton, Card, DataTable, Etiqueta, useToast } from '../../ui/widgets';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const ESTADOS: EstadoSiniestro[] = ['Registrado', 'Documentación pendiente', 'En revisión', 'En autorización', 'Resuelto', 'Cerrado'];
const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function SiniestrosVista({ subId }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const [borrador, setBorrador] = useState('');
  const siniestros = siniestrosConDetalle(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Expedientes activos', valor: fmt(siniestros.filter(s => s.estado !== 'Cerrado').length), icono: <ShieldCheck size={20} /> },
      { etiqueta: 'Documentos faltantes', valor: fmt(documentosFaltantesPorSiniestro().length), icono: <FileWarning size={20} /> },
      { etiqueta: 'En riesgo de antigüedad', valor: fmt(siniestros.filter(s => s.semaforo !== 'verde').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Resueltos', valor: fmt(siniestros.filter(s => s.estado === 'Resuelto' || s.estado === 'Cerrado').length) },
    ]} />
  );

  const avisoAnonimizado = <BentoItem size="strip"><Aviso tipo="info">Datos anonimizados: expedientes y documentos de esta demo son ficticios; los de gastos médicos pueden representar información de salud, sin datos reales.</Aviso></BentoItem>;

  if (subId === 'documentos-evidencias') return (
    <>
      {cabecera}
      {avisoAnonimizado}
      <BentoItem size="full">
        <Card titulo="Documentos y evidencias" flush>
          <DataTable keyOf={s => s.id} filas={siniestros} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Tipo de reclamación', render: s => s.tipoReclamacion },
            { titulo: 'Requisitos entregados', derecha: true, render: s => fmt(requisitosPorSiniestro(s.id).filter(r => r.entregado).length) },
            { titulo: 'Total requisitos', derecha: true, render: s => fmt(requisitosPorSiniestro(s.id).length) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'tipo-reclamacion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Tipo de reclamación" flush>
          <DataTable keyOf={s => s.id} filas={siniestros} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Tipo', render: s => s.tipoReclamacion },
            { titulo: 'Fecha', render: s => s.fecha },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'lista-requisitos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Lista de requisitos" flush>
          <DataTable keyOf={s => s.id} filas={siniestros} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Requisitos', render: s => requisitosPorSiniestro(s.id).map(r => r.descripcion).join(', ') },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'documentos-faltantes') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Documentos faltantes" flush>
          <DataTable keyOf={s => s.siniestro} vacio="Sin documentos faltantes." filas={documentosFaltantesPorSiniestro()} columnas={[
            { titulo: 'Siniestro', render: s => s.siniestro },
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Faltantes', derecha: true, render: s => fmt(s.faltantes) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'condiciones-contractuales') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Condiciones contractuales" flush>
          <DataTable keyOf={c => c.siniestro} filas={condicionesContractualesPorSiniestro()} columnas={[
            { titulo: 'Siniestro', render: c => c.siniestro },
            { titulo: 'Póliza', render: c => c.poliza },
            { titulo: 'Ramo', render: c => c.ramo },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'borradores-comunicacion') {
    const nivel = NIVEL_AUTORIZACION.reclamacion_siniestro;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">La IA no garantiza la procedencia ni el pago de un siniestro ni presenta reclamaciones de forma autónoma; solo prepara borradores sujetos a autorización humana. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Borrador de comunicación al cliente">
            <label className="fld">Mensaje<textarea value={borrador} onChange={e => setBorrador(e.target.value)} placeholder="Estimado cliente, para continuar con su expediente necesitamos... (pendiente de revisión humana)" /></label>
            <Boton disabled={!borrador.trim()} onClick={() => { toast({ titulo: 'Borrador guardado', msg: 'Pendiente de revisión humana.' }); setBorrador(''); }}>Guardar borrador</Boton>
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'revision-autorizacion') {
    const versiones = listaVersiones(o);
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Revisión y autorización humana"><LineaTiempo versiones={versiones} /></Card></BentoItem>
      </>
    );
  }

  // registro de siniestro (por defecto) — también permite mover de estado
  return (
    <>
      {cabecera}
      {avisoAnonimizado}
      <BentoItem size="full">
        <Card titulo="Registro de siniestro — mover de estado" flush>
          <DataTable keyOf={s => s.id} filas={siniestros} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Tipo', render: s => s.tipoReclamacion },
            { titulo: 'Estado', render: s => (
              <div className="chips">
                {ESTADOS.map(e => (
                  <button key={e} className={`chip ${s.estado === e ? 'is-on' : ''}`} onClick={() => avanzarEstadoSiniestro(s.id, e)}>{e}</button>
                ))}
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
