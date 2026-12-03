import { useState } from 'react';
import { BadgeDollarSign, CalendarClock, Percent } from 'lucide-react';
import type { EstadoCotizacion } from '../../domain/planeacion/types';
import { kpisComerciales } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { agregarNotaCotizacion, avanzarEtapaCotizacion, getCotizaciones, getNotasCotizacion, mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart, DonutChart } from '../../ui/charts/charts';
import { Boton, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const ETAPAS: EstadoCotizacion[] = ['Pendiente', 'Enviada', 'En seguimiento', 'En negociación', 'Aceptada', 'Rechazada'];

export function CotizacionesVista({ subId }: VistaProps) {
  const o = useOverrides();
  const [notaTexto, setNotaTexto] = useState<Record<string, string>>({});
  const com = kpisComerciales(o);
  const cotizaciones = getCotizaciones(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Emitidas', valor: fmt(com.cotizacionesEmitidas), icono: <CalendarClock size={20} /> },
      { etiqueta: 'Aceptadas', valor: fmt(com.cotizacionesAceptadas) },
      { etiqueta: 'Valor cotizado', valor: fmtMXNCorto(com.valorCotizaciones), icono: <BadgeDollarSign size={20} /> },
      { etiqueta: 'Conversión', valor: `${com.tasaConversion.toFixed(1)}%`, icono: <Percent size={20} /> },
    ]} />
  );

  if (subId === 'clasificacion') {
    const porEtapa = ETAPAS.map(e => ({ etapa: e, cantidad: cotizaciones.filter(c => c.etapa === e).length })).filter(e => e.cantidad > 0);
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Cotizaciones por etapa"><DonutChart datos={porEtapa.map(e => ({ nombre: e.etapa, valor: e.cantidad }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Oportunidades por canal" flush>
            <DataTable keyOf={c => c} filas={Array.from(new Set(mock.oportunidades.map(op => op.canal)))} columnas={[
              { titulo: 'Canal', render: c => <b>{c}</b> },
              { titulo: 'Oportunidades', derecha: true, render: c => fmt(mock.oportunidades.filter(op => op.canal === c).length) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'priorizacion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Cotizaciones — mover de etapa" flush>
          <DataTable keyOf={c => c.id} filas={cotizaciones} columnas={[
            { titulo: 'Cliente', render: c => <b>{mock.clientes.find(x => x.id === c.clienteId)?.nombre ?? c.clienteId}</b> },
            { titulo: 'Importe', derecha: true, render: c => fmtMXNCorto(c.importe) },
            { titulo: 'Etapa', render: c => (
              <div className="chips">
                {ETAPAS.map(et => (
                  <button key={et} className={`chip ${c.etapa === et ? 'is-on' : ''}`} onClick={() => avanzarEtapaCotizacion(c.id, et)}>{et}</button>
                ))}
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'agenda-comercial') {
    const conAgenda = cotizaciones.filter(c => c.proximaActividad).sort((a, b) => (a.proximaActividad as string).localeCompare(b.proximaActividad as string));
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Agenda comercial" flush>
            <DataTable keyOf={c => c.id} vacio="Sin actividades agendadas." filas={conAgenda} columnas={[
              { titulo: 'Próxima actividad', render: c => <b>{c.proximaActividad}</b> },
              { titulo: 'Cliente', render: c => mock.clientes.find(x => x.id === c.clienteId)?.nombre ?? c.clienteId },
              { titulo: 'Producto/servicio', render: c => c.productoServicio },
              { titulo: 'Etapa', render: c => <Etiqueta tono="pend">{c.etapa}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'historial-contacto') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Historial de contacto" flush>
          <DataTable keyOf={c => c.id} filas={cotizaciones} columnas={[
            { titulo: 'Cliente', render: c => <b>{mock.clientes.find(x => x.id === c.clienteId)?.nombre ?? c.clienteId}</b> },
            { titulo: 'Último contacto', render: c => c.ultimoContacto ?? '—' },
            { titulo: 'Notas', render: c => (
              <div className="chips">
                {mock.actividadesSeguimiento.filter(a => a.cotizacionId === c.id).map(a => <span key={a.id} className="chip">{a.nota}</span>)}
                {getNotasCotizacion(o, c.id).map((n, i) => <span key={i} className="chip">{n}</span>)}
              </div>
            ) },
            { titulo: 'Agregar nota', render: c => (
              <div style={{ display: 'flex', gap: 6 }}>
                <input className="sel" style={{ minWidth: 140 }} value={notaTexto[c.id] ?? ''} onChange={e => setNotaTexto({ ...notaTexto, [c.id]: e.target.value })} placeholder="Nota de seguimiento" />
                <Boton onClick={() => { if (notaTexto[c.id]?.trim()) { agregarNotaCotizacion(c.id, notaTexto[c.id].trim()); setNotaTexto({ ...notaTexto, [c.id]: '' }); } }}>Agregar</Boton>
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'analisis-conversion') {
    const porEtapa = ETAPAS.map(e => ({ etapa: e, cantidad: cotizaciones.filter(c => c.etapa === e).length }));
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Embudo de conversión"><BarChart data={porEtapa.map(e => ({ label: e.etapa, valores: [e.cantidad] }))} formato={v => `${v}`} /></Card></BentoItem>
      </>
    );
  }

  // registro de cotizaciones (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Registro de cotizaciones" flush>
          <DataTable keyOf={c => c.id} filas={cotizaciones} columnas={[
            { titulo: 'Cliente', render: c => <b>{mock.clientes.find(x => x.id === c.clienteId)?.nombre ?? c.clienteId}</b> },
            { titulo: 'Producto/servicio', render: c => c.productoServicio },
            { titulo: 'Solicitud', render: c => c.fechaSolicitud },
            { titulo: 'Envío', render: c => c.fechaEnvio ?? '—' },
            { titulo: 'Responsable', render: c => c.responsable },
            { titulo: 'Importe', derecha: true, render: c => fmtMXNCorto(c.importe) },
            { titulo: 'Etapa', render: c => <Etiqueta tono="pend">{c.etapa}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
