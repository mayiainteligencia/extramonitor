import { useState } from 'react';
import { BadgeDollarSign, Building2, Plus, Target, Users } from 'lucide-react';
import { fmtMXNCorto } from '../../domain/comun/formato';
import { diasEntre, semaforoSeguimiento, LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import type { EtapaProspecto } from '../../domain/planeacion/types';
import {
  agregarNotaProspecto, avanzarEtapaProspecto, crearPropuesta, getEtapaProspecto, getNotasProspecto, listaVersiones, mock, useOverrides,
} from '../../infrastructure/planeacion/store';
import { pipelinePorEtapa, kpisComerciales } from '../../application/planeacion/consultas';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart, DonutChart } from '../../ui/charts/charts';
import { Boton, Card, DataTable, Etiqueta, KpiCard, useToast } from '../../ui/widgets';
import { GuardarVersionModal } from './compartido/GuardarVersionModal';
import { InsightsCard } from './compartido/InsightsCard';
import { OrigenTag, type VistaProps } from './compartido/util';

const ETAPAS: EtapaProspecto[] = ['Captación', 'Calificación', 'Diagnóstico', 'Propuesta', 'Contratación'];

export function CRMVista({ subId, rol }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [notaTexto, setNotaTexto] = useState<Record<string, string>>({});
  const com = kpisComerciales(o);

  const cabecera = (
    <>
      <BentoItem size="kpi"><KpiCard etiqueta="Prospectos" valor={String(com.prospectos)} icono={<Users size={20} />} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Valor en pipeline" valor={fmtMXNCorto(mock.prospectos.reduce((s, p) => s + p.valorEstimado, 0))} icono={<BadgeDollarSign size={20} />} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Tasa de conversión" valor={`${com.tasaConversion.toFixed(1)}%`} icono={<Target size={20} />} /></BentoItem>
      <BentoItem size="kpi"><KpiCard etiqueta="Propuestas" valor={String(com.propuestas)} /></BentoItem>
    </>
  );

  if (subId === 'empresas-contactos') return (
    <>
      {cabecera}
      <BentoItem size="lg">
        <Card titulo="Empresas" flush>
          <DataTable keyOf={e => e.id} filas={mock.empresas} columnas={[
            { titulo: 'Empresa', render: e => <b>{e.nombre}</b> },
            { titulo: 'Sector', render: e => e.sector },
            { titulo: 'Tamaño', render: e => e.tamano },
            { titulo: 'Modelo', render: e => e.modelo },
            { titulo: 'Origen', render: e => <OrigenTag origen={e.origen} /> },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Contactos" flush>
          <DataTable keyOf={c => c.email} filas={mock.contactos} columnas={[
            { titulo: 'Nombre', render: c => <b>{c.nombre}</b> },
            { titulo: 'Puesto', render: c => c.puesto ?? '—' },
            { titulo: 'Empresa', render: c => mock.empresas.find(e => e.id === c.empresaId)?.nombre ?? '—' },
            { titulo: 'Teléfono', render: c => c.telefono },
            { titulo: 'Email', render: c => c.email },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'pipeline') {
    const datos = pipelinePorEtapa(o);
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Prospectos por etapa"><BarChart data={datos.map(d => ({ label: d.etapa, valores: [d.cantidad] }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg"><Card titulo="Valor en pipeline por etapa"><DonutChart datos={datos.map(d => ({ nombre: d.etapa, valor: d.valor }))} formato={fmtMXNCorto} /></Card></BentoItem>
        <BentoItem size="full">
          <Card titulo="Prospectos — mover de etapa" flush>
            <DataTable keyOf={p => p.id} filas={mock.prospectos} columnas={[
              { titulo: 'Prospecto', render: p => <b>{p.nombre}</b> },
              { titulo: 'Modelo', render: p => p.modelo },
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

  if (subId === 'cotizaciones') {
    const versiones = listaVersiones(o);
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Cotizaciones y propuestas" derecha={<Boton onClick={() => setModal(true)}><Plus size={14} /> Nueva propuesta</Boton>} flush>
            <DataTable keyOf={v => v.id} filas={versiones} columnas={[
              { titulo: 'Propuesta', render: v => <b>{v.etiqueta}</b> },
              { titulo: 'Autor', render: v => v.autor },
              { titulo: 'Fecha', render: v => v.fecha },
              { titulo: 'Monto', derecha: true, render: v => fmtMXNCorto(v.delta_inversion ?? 0) },
              { titulo: 'Estado', render: v => <Etiqueta tono={v.estado === 'aprobada' ? 'ok' : v.estado === 'rechazada' ? 'alerta' : 'pend'}>{v.estado}</Etiqueta> },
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

  if (subId === 'actividades') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Actividades y seguimiento" flush>
          <DataTable keyOf={p => p.id} filas={mock.prospectos} columnas={[
            { titulo: 'Prospecto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Última alta', render: p => p.fechaAlta },
            { titulo: 'Seguimiento', render: p => {
              const dias = diasEntre(p.fechaAlta);
              const nivel = semaforoSeguimiento(dias);
              return <Etiqueta tono={nivel === 'rojo' ? 'alerta' : nivel === 'ambar' ? 'pend' : 'ok'}>{LABEL_SEMAFORO[nivel]}</Etiqueta>;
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

  // prospectos (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="lg"><InsightsCard rol={rol} /></BentoItem>
      <BentoItem size="lg">
        <Card titulo="Empresas con más potencial" flush>
          <DataTable keyOf={e => e.id} filas={[...mock.empresas].sort((a, b) => a.nombre.localeCompare(b.nombre))} columnas={[
            { titulo: 'Empresa', render: e => <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Building2 size={14} /><b>{e.nombre}</b></div> },
            { titulo: 'Sector', render: e => e.sector },
            { titulo: 'Modelo', render: e => e.modelo },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Prospectos" flush>
          <DataTable keyOf={p => p.id} filas={mock.prospectos} columnas={[
            { titulo: 'Prospecto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Canal', render: p => p.canal },
            { titulo: 'Etapa', render: p => getEtapaProspecto(o, p.id) },
            { titulo: 'Responsable', render: p => p.responsable },
            { titulo: 'Valor estimado', derecha: true, render: p => fmtMXNCorto(p.valorEstimado) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
