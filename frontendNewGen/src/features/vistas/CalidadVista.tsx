import { useState } from 'react';
import { BookLock, FileText, ShieldCheck } from 'lucide-react';
import { documentosCalidadConSemaforo, noConformidadesConAntiguedad } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, LABEL_SEMAFORO, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { crearPropuesta, listaVersiones, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Boton, Card, DataTable, Etiqueta, useToast } from '../../ui/widgets';
import { GuardarVersionModal } from './compartido/GuardarVersionModal';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function CalidadVista({ subId, rol }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const documentos = documentosCalidadConSemaforo();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Documentos vigentes', valor: fmt(documentos.filter(d => d.vigente).length), icono: <FileText size={20} /> },
      { etiqueta: 'Por revisar', valor: fmt(documentos.filter(d => d.semaforo !== 'verde').length) },
      { etiqueta: 'No conformidades', valor: fmt(noConformidadesConAntiguedad().filter(n => n.estatus !== 'Cerrada').length) },
      { etiqueta: 'Procedimientos', valor: fmt(documentos.filter(d => d.tipo === 'Procedimiento').length), icono: <ShieldCheck size={20} /> },
    ]} />
  );

  if (subId === 'procedimientos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Procedimientos" flush>
          <DataTable keyOf={d => d.id} filas={documentos.filter(d => d.tipo === 'Procedimiento')} columnas={[
            { titulo: 'Nombre', render: d => <b>{d.nombre}</b> },
            { titulo: 'Versión', render: d => d.version },
            { titulo: 'Vigencia', render: d => d.fechaVigencia },
            { titulo: 'Semáforo', render: d => <Etiqueta tono={tonoNivel(d.semaforo)}>{LABEL_SEMAFORO[d.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'fichas-tecnicas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Fichas técnicas" flush>
          <DataTable keyOf={d => d.id} filas={documentos.filter(d => d.tipo === 'Ficha técnica')} columnas={[
            { titulo: 'Nombre', render: d => <b>{d.nombre}</b> },
            { titulo: 'Versión', render: d => d.version },
            { titulo: 'Vigencia', render: d => d.fechaVigencia },
            { titulo: 'Semáforo', render: d => <Etiqueta tono={tonoNivel(d.semaforo)}>{LABEL_SEMAFORO[d.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'registros-calidad') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Registros de calidad" flush>
          <DataTable keyOf={d => d.id} filas={documentos.filter(d => d.tipo === 'Registro de calidad')} columnas={[
            { titulo: 'Nombre', render: d => <b>{d.nombre}</b> },
            { titulo: 'Versión', render: d => d.version },
            { titulo: 'Vigencia', render: d => d.fechaVigencia },
            { titulo: 'Semáforo', render: d => <Etiqueta tono={tonoNivel(d.semaforo)}>{LABEL_SEMAFORO[d.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'acciones-correctivas') {
    const noConformidades = noConformidadesConAntiguedad();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="No conformidades y acciones correctivas" flush>
            <DataTable keyOf={n => n.id} filas={noConformidades} columnas={[
              { titulo: 'Descripción', render: n => <b>{n.descripcion}</b> },
              { titulo: 'Días abierta', derecha: true, render: n => fmt(n.diasAbierta) },
              { titulo: 'Acciones', render: n => <div className="chips">{n.acciones.map(a => <span key={a.id} className="chip">{a.descripcion} — {a.estatus}</span>)}</div> },
              { titulo: 'Estatus', render: n => <Etiqueta tono={n.estatus === 'Cerrada' ? 'ok' : 'pend'}>{n.estatus}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'biblioteca-tecnica') {
    const permitidos = documentos.filter(d => d.permisos.includes(rol));
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="info">La confidencialidad de formulaciones y especificaciones de cliente se respeta: solo se muestran documentos con permiso para tu rol.</Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Biblioteca técnica" flush>
            <DataTable keyOf={d => d.id} filas={permitidos} columnas={[
              { titulo: 'Nombre', render: d => <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><BookLock size={14} />{d.nombre}</div> },
              { titulo: 'Tipo', render: d => d.tipo },
              { titulo: 'Versión', render: d => d.version },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'versiones-aprobadas') {
    const versiones = listaVersiones(o);
    const nivel = NIVEL_AUTORIZACION.aprobacion_calidad;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Toda versión de un documento técnico requiere validación humana. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full"><Card titulo="Historial de versiones"><LineaTiempo versiones={versiones} /></Card></BentoItem>
        <BentoItem size="full">
          <Card titulo="Versiones aprobadas" derecha={<Boton onClick={() => setModal(true)}>Nuevo borrador</Boton>} flush>
            <DataTable keyOf={v => v.id} filas={versiones} columnas={[
              { titulo: 'Documento', render: v => <b>{v.etiqueta}</b> },
              { titulo: 'Motivo', render: v => v.motivo },
              { titulo: 'Autor', render: v => v.autor },
              { titulo: 'Estado', render: v => <Etiqueta tono={v.estado === 'aprobada' ? 'ok' : v.estado === 'rechazada' ? 'alerta' : 'pend'}>{v.estado}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        {modal && <GuardarVersionModal onCerrar={() => setModal(false)} onGuardar={(etiqueta, motivo) => {
          crearPropuesta({ etiqueta, motivo, monto: 0 });
          toast({ titulo: 'Borrador registrado', msg: `${etiqueta} — pendiente de validación.` });
        }} />}
      </>
    );
  }

  // control documental (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Control documental" flush>
          <DataTable keyOf={d => d.id} filas={documentos} columnas={[
            { titulo: 'Nombre', render: d => <b>{d.nombre}</b> },
            { titulo: 'Tipo', render: d => d.tipo },
            { titulo: 'Versión', render: d => d.version },
            { titulo: 'Vigencia', render: d => d.fechaVigencia },
            { titulo: 'Semáforo', render: d => <Etiqueta tono={tonoNivel(d.semaforo)}>{LABEL_SEMAFORO[d.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
