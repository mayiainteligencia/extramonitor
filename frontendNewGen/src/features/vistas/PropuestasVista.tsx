import { CheckCircle2, FileText, History, ShieldAlert } from 'lucide-react';
import { antecedentesPropuestas, borradoresPropuestas, plantillasDocumentales, propuestasConDetalle } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { listaVersiones, setEstadoVersion, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Boton, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');
const tonoPropuesta = (e: string) => (e === 'Aceptada' ? 'ok' : e === 'Rechazada' || e === 'Vencida' ? 'alerta' : 'pend');

export function PropuestasVista({ subId }: VistaProps) {
  const o = useOverrides();
  const propuestas = propuestasConDetalle();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Propuestas activas', valor: fmt(propuestas.filter(p => p.estatus !== 'Aceptada' && p.estatus !== 'Rechazada' && p.estatus !== 'Vencida').length), icono: <FileText size={20} /> },
      { etiqueta: 'Aceptadas', valor: fmt(propuestas.filter(p => p.estatus === 'Aceptada').length), icono: <CheckCircle2 size={20} /> },
      { etiqueta: 'Borradores', valor: fmt(borradoresPropuestas().length) },
      { etiqueta: 'Pendientes de aprobación', valor: fmt(listaVersiones(o).filter(v => v.estado === 'pendiente' && v.contratoId?.startsWith('PR')).length), icono: <ShieldAlert size={20} /> },
    ]} />
  );

  if (subId === 'antecedentes') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Antecedentes (propuestas anteriores)" flush>
          <DataTable keyOf={p => p.id} filas={antecedentesPropuestas()} columnas={[
            { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
            { titulo: 'Alcance', render: p => p.alcance },
            { titulo: 'Honorarios', derecha: true, render: p => fmtMXNCorto(p.honorarios) },
            { titulo: 'Estatus', render: p => <Etiqueta tono={tonoPropuesta(p.estatus)}>{p.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alcances-entregables') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Alcances y entregables" flush>
          <DataTable keyOf={p => p.id} filas={propuestas} columnas={[
            { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
            { titulo: 'Alcance', render: p => p.alcance },
            { titulo: 'Entregables propuestos', render: p => p.entregablesPropuestos },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'borradores') {
    const nivel = NIVEL_AUTORIZACION.documento_comercial;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="info">La IA prepara borradores de propuesta; no los envía por sí sola. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Borradores" flush>
            <DataTable keyOf={p => p.id} vacio="Sin borradores activos." filas={borradoresPropuestas()} columnas={[
              { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
              { titulo: 'Honorarios', derecha: true, render: p => fmtMXNCorto(p.honorarios) },
              { titulo: 'Estatus', render: p => <Etiqueta tono={tonoPropuesta(p.estatus)}>{p.estatus}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'versiones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Versiones" flush>
          <DataTable keyOf={p => p.id} filas={propuestas} columnas={[
            { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
            { titulo: 'Versión', derecha: true, render: p => fmt(p.version) },
            { titulo: 'Honorarios', derecha: true, render: p => fmtMXNCorto(p.honorarios) },
            { titulo: 'Estatus', render: p => <Etiqueta tono={tonoPropuesta(p.estatus)}>{p.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'aprobaciones') {
    const versiones = listaVersiones(o).filter(v => v.contratoId?.startsWith('PR'));
    const nivel = NIVEL_AUTORIZACION.precios;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Dirección conserva las decisiones sobre precios, alcances y envíos definitivos. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Aprobaciones de Dirección" flush>
            <DataTable keyOf={v => v.id} vacio="Sin propuestas pendientes de aprobación." filas={versiones} columnas={[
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

  // plantillas (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info"><History size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Las plantillas provienen de la biblioteca de conocimiento con autorización de uso vigente.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Plantillas" flush>
          <DataTable keyOf={d => d.id} filas={plantillasDocumentales()} columnas={[
            { titulo: 'Plantilla', render: d => <b>{d.nombre}</b> },
            { titulo: 'Versión', derecha: true, render: d => fmt(d.version) },
            { titulo: 'Estado', render: d => <Etiqueta tono={d.estado === 'Vigente' ? 'ok' : 'pend'}>{d.estado}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
