import { useState } from 'react';
import { ClipboardList, FileText, Plus, Ruler } from 'lucide-react';
import { fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { crearPropuesta, listaVersiones, mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Boton, Card, DataTable, Etiqueta, useToast } from '../../ui/widgets';
import { GuardarVersionModal } from './compartido/GuardarVersionModal';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function CotizadorIndustrialVista({ subId }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const [modal, setModal] = useState(false);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Solicitudes', valor: String(mock.solicitudes.length), icono: <ClipboardList size={20} /> },
      { etiqueta: 'En revisión técnica', valor: String(mock.solicitudes.filter(s => s.estatus === 'En revisión técnica').length) },
      { etiqueta: 'Cotizadas', valor: String(mock.solicitudes.filter(s => s.estatus === 'Cotizada').length) },
      { etiqueta: 'Documentos recibidos', valor: String(mock.solicitudes.reduce((s, x) => s + x.documentos.length, 0)), icono: <FileText size={20} /> },
    ]} />
  );

  if (subId === 'requerimientos-tecnicos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Requerimientos técnicos" flush>
          <DataTable keyOf={s => s.id} filas={mock.solicitudes} columnas={[
            { titulo: 'Cliente', render: s => <b>{mock.clientes.find(c => c.id === s.clienteId)?.nombre ?? s.clienteId}</b> },
            { titulo: 'Descripción', render: s => s.descripcion },
            { titulo: 'Requerimientos técnicos', render: s => s.requerimientosTecnicos },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'documentos-planos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Documentos y planos" flush>
          <DataTable keyOf={s => s.id} filas={mock.solicitudes} columnas={[
            { titulo: 'Solicitud', render: s => <b>{s.id}</b> },
            { titulo: 'Cliente', render: s => mock.clientes.find(c => c.id === s.clienteId)?.nombre ?? s.clienteId },
            { titulo: 'Documentos', render: s => <div className="chips">{s.documentos.map(d => <span key={d} className="chip">{d}</span>)}</div> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'antecedentes') {
    const porCategoria: Record<string, number> = {};
    mock.pedidos.forEach(p => { const k = p.descripcion.split(' ').slice(0, 2).join(' '); porCategoria[k] = (porCategoria[k] ?? 0) + 1; });
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Antecedentes comparables (pedidos anteriores)" flush>
            <DataTable keyOf={p => p.id} filas={mock.pedidos} columnas={[
              { titulo: 'Pedido', render: p => <b>{p.id}</b> },
              { titulo: 'Descripción', render: p => p.descripcion },
              { titulo: 'Cliente', render: p => mock.clientes.find(c => c.id === p.clienteId)?.nombre ?? p.clienteId },
              { titulo: 'Importe', derecha: true, render: p => fmtMXNCorto(p.importe) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'costos-preliminares') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Costos preliminares por tipo (referencia de pedidos previos)" flush>
          <DataTable keyOf={c => c.id} filas={mock.costos} columnas={[
            { titulo: 'Pedido', render: c => c.pedidoId },
            { titulo: 'Tipo', render: c => <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Ruler size={13} />{c.tipo}</div> },
            { titulo: 'Monto', derecha: true, render: c => fmtMXNCorto(c.monto) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'revision-tecnica') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Solicitudes en revisión técnica" flush>
          <DataTable keyOf={s => s.id} vacio="Sin solicitudes en revisión." filas={mock.solicitudes.filter(s => s.estatus === 'En revisión técnica')} columnas={[
            { titulo: 'Cliente', render: s => <b>{mock.clientes.find(c => c.id === s.clienteId)?.nombre ?? s.clienteId}</b> },
            { titulo: 'Descripción', render: s => s.descripcion },
            { titulo: 'Responsable', render: s => s.responsable },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'borradores-versiones') {
    const versiones = listaVersiones(o);
    const nivel = NIVEL_AUTORIZACION.validacion_tecnica_cotizacion;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Los borradores de cotización requieren validación técnica de personal autorizado. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full"><Card titulo="Historial de versiones"><LineaTiempo versiones={versiones} /></Card></BentoItem>
        <BentoItem size="full">
          <Card titulo="Borradores y versiones" derecha={<Boton onClick={() => setModal(true)}><Plus size={14} /> Nuevo borrador</Boton>} flush>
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
          toast({ titulo: 'Borrador registrado', msg: `${etiqueta} — pendiente de validación.` });
        }} />}
      </>
    );
  }

  // solicitudes (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Solicitudes" flush>
          <DataTable keyOf={s => s.id} filas={mock.solicitudes} columnas={[
            { titulo: 'Cliente', render: s => <b>{mock.clientes.find(c => c.id === s.clienteId)?.nombre ?? s.clienteId}</b> },
            { titulo: 'Descripción', render: s => s.descripcion },
            { titulo: 'Fecha', render: s => s.fecha },
            { titulo: 'Estatus', render: s => <Etiqueta tono={s.estatus === 'Cotizada' ? 'ok' : 'pend'}>{s.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
