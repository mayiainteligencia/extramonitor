import { useState } from 'react';
import { BadgeDollarSign, Plus, Target, Users } from 'lucide-react';
import { fmtMXNCorto } from '../../domain/comun/formato';
import { diasEntre, semaforoSeguimiento, LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import type { EtapaProspecto } from '../../domain/planeacion/types';
import {
  agregarNotaProspecto, avanzarEtapaProspecto, crearPropuesta, getEtapaProspecto, getNotasProspecto, getBitacora, listaVersiones, mock, useOverrides,
} from '../../infrastructure/planeacion/store';
import { kpisComerciales } from '../../application/planeacion/consultas';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart, DonutChart } from '../../ui/charts/charts';
import { Boton, Card, DataTable, Etiqueta, KpiCard, useToast } from '../../ui/widgets';
import { GuardarVersionModal } from './compartido/GuardarVersionModal';
import { InsightsCard } from './compartido/InsightsCard';
import { LineaTiempo } from './compartido/LineaTiempo';
import { type VistaProps } from './compartido/util';

const ETAPAS: EtapaProspecto[] = ['Atracción', 'Contacto', 'Identificación de necesidades', 'Diseño del viaje', 'Propuesta', 'Seguimiento', 'Confirmación'];

export function CRMVista({ subId, rol }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [notaTexto, setNotaTexto] = useState<Record<string, string>>({});
  const com = kpisComerciales(o);

  const cabecera = (
    <>
      <BentoItem size="kpi"><KpiCard etiqueta="Clientes" valor={String(mock.clientes.length)} icono={<Users size={20} />} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Valor en pipeline" valor={fmtMXNCorto(mock.prospectos.reduce((s, p) => s + p.valorEstimado, 0))} icono={<BadgeDollarSign size={20} />} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Tasa de conversión" valor={`${com.tasaConversion.toFixed(1)}%`} icono={<Target size={20} />} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Oportunidades" valor={String(mock.prospectos.length)} /></BentoItem>
    </>
  );

  if (subId === 'preferencias') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Preferencias del viajero" flush>
          <DataTable keyOf={p => p.clienteId} filas={mock.preferencias} columnas={[
            { titulo: 'Cliente', render: p => <b>{mock.clientes.find(c => c.id === p.clienteId)?.nombre ?? p.clienteId}</b> },
            { titulo: 'Tipo de viaje', render: p => p.tipoViaje },
            { titulo: 'Presupuesto aprox.', derecha: true, render: p => fmtMXNCorto(p.presupuestoAprox) },
            { titulo: 'Destinos de interés', render: p => p.destinosInteres.join(', ') },
            { titulo: 'Notas', render: p => p.notas },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'oportunidades') {
    const porEtapa = ETAPAS.map(etapa => ({ etapa, cantidad: mock.prospectos.filter(p => getEtapaProspecto(o, p.id) === etapa).length }));
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Oportunidades por etapa"><BarChart data={porEtapa.map(d => ({ label: d.etapa, valores: [d.cantidad] }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="full">
          <Card titulo="Oportunidades — mover de etapa" flush>
            <DataTable keyOf={p => p.id} filas={mock.prospectos} columnas={[
              { titulo: 'Prospecto', render: p => <b>{p.nombre}</b> },
              { titulo: 'Segmento', render: p => p.segmento },
              { titulo: 'Valor estimado', derecha: true, render: p => fmtMXNCorto(p.valorEstimado) },
              { titulo: 'Etapa', render: p => (
                <div className="chips">
                  {ETAPAS.map(et => (
                    <button key={et} className={`chip ${getEtapaProspecto(o, p.id) === et ? 'is-on' : ''}`} onClick={() => avanzarEtapaProspecto(p.id, et)}>{et}</button>
                  ))}
                </div>
              ) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'seguimiento') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Seguimiento y actividades" flush>
          <DataTable keyOf={p => p.id} filas={mock.prospectos} columnas={[
            { titulo: 'Prospecto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Última alta', render: p => p.fechaAlta },
            { titulo: 'Seguimiento', render: p => {
              const nivel = semaforoSeguimiento(diasEntre(p.fechaAlta));
              return <Etiqueta tono={nivel === 'rojo' ? 'alerta' : nivel === 'amarillo' ? 'pend' : 'ok'}>{LABEL_SEMAFORO[nivel]}</Etiqueta>;
            } },
            { titulo: 'Notas', render: p => (
              <div className="chips">
                {getNotasProspecto(o, p.id).map((n, i) => <span key={i} className="chip">{n}</span>)}
              </div>
            ) },
            { titulo: 'Agregar nota', render: p => (
              <div style={{ display: 'flex', gap: 6 }}>
                <input className="sel" style={{ minWidth: 140 }} value={notaTexto[p.id] ?? ''} onChange={e => setNotaTexto({ ...notaTexto, [p.id]: e.target.value })} placeholder="Nota de seguimiento" />
                <Boton onClick={() => { if (notaTexto[p.id]?.trim()) { agregarNotaProspecto(p.id, notaTexto[p.id].trim()); setNotaTexto({ ...notaTexto, [p.id]: '' }); } }}>Agregar</Boton>
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'historial') {
    const versiones = listaVersiones(o);
    return (
      <>
        {cabecera}
        <BentoItem size="xl"><Card titulo="Historial de propuestas"><LineaTiempo versiones={versiones} /></Card></BentoItem>
        <BentoItem size="wide">
          <Card titulo="Bitácora de actividad">
            <div className="insights">{getBitacora(o, 20).length === 0 ? <p>Todavía no hay cambios registrados en esta sesión.</p> : getBitacora(o, 20).map(b => <p key={b.id}>{b.mensaje}</p>)}</div>
          </Card>
        </BentoItem>
      </>
    );
  }

  // clientes y contactos (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="lg"><InsightsCard rol={rol} /></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Distribución por segmento"><DonutChart datos={Object.entries(com.ventasPorSegmento).map(([seg, v]) => ({ nombre: seg, valor: v }))} formato={fmtMXNCorto} /></Card>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Clientes" flush>
          <DataTable keyOf={c => c.id} filas={mock.clientes} columnas={[
            { titulo: 'Cliente', render: c => <b>{c.nombre}</b> },
            { titulo: 'Segmento', render: c => c.segmento },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Activo' ? 'ok' : 'pend'}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Contactos" flush>
          <DataTable keyOf={c => c.email} filas={mock.contactos} columnas={[
            { titulo: 'Nombre', render: c => <b>{c.nombre}</b> },
            { titulo: 'Cliente', render: c => mock.clientes.find(x => x.id === c.clienteId)?.nombre ?? '—' },
            { titulo: 'Teléfono', render: c => c.telefono },
            { titulo: 'Email', render: c => c.email },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Oportunidades abiertas" derecha={<Boton onClick={() => setModal(true)}><Plus size={14} /> Nueva propuesta</Boton>} flush>
          <DataTable keyOf={p => p.id} filas={mock.prospectos} columnas={[
            { titulo: 'Prospecto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Canal', render: p => p.canal },
            { titulo: 'Etapa', render: p => getEtapaProspecto(o, p.id) },
            { titulo: 'Responsable', render: p => p.responsable },
            { titulo: 'Valor estimado', derecha: true, render: p => fmtMXNCorto(p.valorEstimado) },
          ]} />
        </Card>
      </BentoItem>
      {modal && <GuardarVersionModal onCerrar={() => setModal(false)} onGuardar={(etiqueta, motivo) => {
        crearPropuesta({ etiqueta, motivo, monto: 0 });
        toast({ titulo: 'Propuesta registrada', msg: etiqueta });
      }} />}
    </>
  );
}
