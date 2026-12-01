import { useState } from 'react';
import { Compass, MapPin, Plus, Star } from 'lucide-react';
import { fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { crearPropuesta, getEtapaProspecto, listaVersiones, mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarList } from '../../ui/charts/charts';
import { Aviso, Boton, Card, DataTable, Etiqueta, useToast } from '../../ui/widgets';
import { GuardarVersionModal } from './compartido/GuardarVersionModal';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function ExperienciasVista({ subId }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const enDiseno = mock.prospectos.filter(p => ['Diseño del viaje', 'Propuesta'].includes(getEtapaProspecto(o, p.id)));

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'En diseño de viaje', valor: String(enDiseno.length), icono: <Compass size={20} /> },
      { etiqueta: 'Destinos distintos', valor: String(new Set(mock.preferencias.flatMap(p => p.destinosInteres)).size), icono: <MapPin size={20} /> },
      { etiqueta: 'Proveedores disponibles', valor: String(mock.proveedores.length) },
      { etiqueta: 'Calificación promedio', valor: (mock.proveedores.reduce((s, p) => s + p.calificacion, 0) / mock.proveedores.length).toFixed(1), icono: <Star size={20} /> },
    ]} />
  );

  if (subId === 'destinos') {
    const acc: Record<string, number> = {};
    mock.preferencias.forEach(p => p.destinosInteres.forEach(d => { acc[d] = (acc[d] ?? 0) + 1; }));
    const items = Object.entries(acc).sort((a, b) => b[1] - a[1]).map(([label, valor]) => ({ label, valor }));
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Destinos más solicitados"><BarList items={items} formato={v => `${v}`} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'itinerarios') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Itinerarios preliminares — viajeros en diseño del viaje" flush>
          <DataTable keyOf={p => p.id} vacio="No hay viajeros en diseño de itinerario." filas={enDiseno} columnas={[
            { titulo: 'Prospecto', render: p => <b>{p.nombre}</b> },
            { titulo: 'Segmento', render: p => p.segmento },
            { titulo: 'Presupuesto estimado', derecha: true, render: p => fmtMXNCorto(p.valorEstimado) },
            { titulo: 'Etapa', render: p => getEtapaProspecto(o, p.id) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'opciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Proveedores y opciones disponibles" flush>
          <DataTable keyOf={p => p.id} filas={mock.proveedores} columnas={[
            { titulo: 'Proveedor', render: p => <b>{p.nombre}</b> },
            { titulo: 'Tipo', render: p => p.tipo },
            { titulo: 'Ciudad', render: p => p.ciudad },
            { titulo: 'Calificación', derecha: true, render: p => `${p.calificacion.toFixed(1)} / 5` },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'propuestas-cotizaciones') {
    const versiones = listaVersiones(o);
    const nivel = NIVEL_AUTORIZACION.propuesta_comercial;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="info">Toda propuesta es un borrador para revisión — nunca muestra tarifas, disponibilidad ni confirmaciones inventadas. Nivel de autorización: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Propuestas y cotizaciones" derecha={<Boton onClick={() => setModal(true)}><Plus size={14} /> Nueva propuesta</Boton>} flush>
            <DataTable keyOf={v => v.id} filas={versiones} columnas={[
              { titulo: 'Propuesta', render: v => <b>{v.etiqueta}</b> },
              { titulo: 'Motivo', render: v => v.motivo },
              { titulo: 'Valor propuesto', derecha: true, render: v => fmtMXNCorto(v.delta_inversion ?? 0) },
              { titulo: 'Estado', render: v => <Etiqueta tono={v.estado === 'aprobada' ? 'ok' : v.estado === 'rechazada' ? 'alerta' : 'pend'}>{v.estado}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        {modal && <GuardarVersionModal onCerrar={() => setModal(false)} onGuardar={(etiqueta, motivo) => {
          crearPropuesta({ etiqueta, motivo, monto: 0 });
          toast({ titulo: 'Propuesta registrada', msg: `${etiqueta} — pendiente de revisión.` });
        }} />}
      </>
    );
  }

  // requerimientos del viajero (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Requerimientos del viajero" flush>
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
}
