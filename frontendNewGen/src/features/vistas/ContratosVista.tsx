import { useState } from 'react';
import { CheckCircle2, ClipboardCheck, FileText, Plus } from 'lucide-react';
import { fmtMXNCorto } from '../../domain/comun/formato';
import { contratosDelCliente } from '../../application/planeacion/consultas';
import { crearPropuesta, listaVersiones, mock, setEstadoVersion, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { DonutChart } from '../../ui/charts/charts';
import { Boton, Card, DataTable, Etiqueta, KpiCard, Select, useToast } from '../../ui/widgets';
import { GuardarVersionModal } from './compartido/GuardarVersionModal';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const tonoContrato = (e: string) => (e === 'Vigente' ? 'ok' : e === 'Vencido' ? 'alerta' : e === 'Cancelado' ? 'alerta' : 'pend');

export function ContratosVista({ subId }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [clienteId, setClienteId] = useState(mock.clientes[0].id);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Vigentes', valor: String(mock.contratos.filter(c => c.estatus === 'Vigente').length), icono: <CheckCircle2 size={20} /> },
      { etiqueta: 'Por vencer', valor: String(mock.contratos.filter(c => c.estatus === 'Por vencer').length) },
      { etiqueta: 'Vencidos', valor: String(mock.contratos.filter(c => c.estatus === 'Vencido').length) },
      { etiqueta: 'Total', valor: String(mock.contratos.length), icono: <FileText size={20} /> },
    ]} />
  );

  if (subId === 'planes-vigencias') return (
    <>
      {cabecera}
      <BentoItem size="lg">
        <Card titulo="Contratos por plan">
          <DonutChart datos={mock.planes.map(p => ({ nombre: p.nombre, valor: mock.contratos.filter(c => c.planId === p.id).length }))} formato={v => `${v}`} />
        </Card>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Catálogo de planes" flush>
          <DataTable keyOf={p => p.id} filas={mock.planes} columnas={[
            { titulo: 'Plan', render: p => <b>{p.nombre}</b> },
            { titulo: 'Horas', derecha: true, render: p => String(p.horas) },
            { titulo: 'Precio', derecha: true, render: p => fmtMXNCorto(p.precio) },
            { titulo: 'Vigencia', derecha: true, render: p => `${p.vigenciaMeses} meses` },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'programas-activos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Programas activos" flush>
          <DataTable keyOf={p => p.id} filas={mock.programas} columnas={[
            { titulo: 'Programa', render: p => <b>{p.nombre}</b> },
            { titulo: 'Nivel', render: p => p.nivel },
            { titulo: 'Modalidad', render: p => p.modalidad },
            { titulo: 'Duración', derecha: true, render: p => `${p.duracionSemanas} semanas` },
            { titulo: 'Grupos', derecha: true, render: p => String(mock.grupos.filter(g => g.programaId === p.id).length) },
            { titulo: 'Contratos', derecha: true, render: p => String(mock.contratos.filter(c => c.programaId === p.id).length) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'participantes') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Participantes" flush>
          <DataTable keyOf={p => p.id} filas={mock.participantes} columnas={[
            { titulo: 'Participante', render: p => <b>{p.nombre}</b> },
            { titulo: 'Cliente', render: p => mock.clientes.find(c => c.id === p.clienteId)?.nombre ?? '—' },
            { titulo: 'Programa', render: p => mock.programas.find(x => x.id === p.programaId)?.nombre ?? '—' },
            { titulo: 'Nivel', render: p => p.nivel },
            { titulo: 'Asistencia', derecha: true, render: p => `${p.asistenciaPct}%` },
            { titulo: 'Estatus', render: p => <Etiqueta tono={p.estatus === 'Activo' ? 'ok' : p.estatus === 'Baja' ? 'alerta' : 'pend'}>{p.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'ficha-cliente') {
    const cliente = mock.clientes.find(c => c.id === clienteId)!;
    const empresa = mock.empresas.find(e => e.id === cliente.empresaId);
    const contactos = mock.contactos.filter(c => c.empresaId === cliente.empresaId);
    const contratos = contratosDelCliente(clienteId);
    const participantes = mock.participantes.filter(p => p.clienteId === clienteId);
    const facturas = mock.facturas.filter(f => f.clienteId === clienteId);
    const versiones = listaVersiones(o).filter(v => contratos.some(c => c.id === v.contratoId));
    return (
      <>
        <BentoItem size="bar">
          <Card titulo="Cliente" derecha={<Select value={clienteId} onChange={e => setClienteId(e.target.value)} aria-label="Cliente">{mock.clientes.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}</Select>}>
            <div className="chips">
              <span className="chip is-on">{cliente.modelo}</span>
              <span className="chip is-on">{cliente.estatus}</span>
              {empresa && <span className="chip is-on">{empresa.sector} · {empresa.ciudad}</span>}
            </div>
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Contactos" flush>
            <DataTable keyOf={c => c.email} filas={contactos} columnas={[
              { titulo: 'Nombre', render: c => <b>{c.nombre}</b> }, { titulo: 'Puesto', render: c => c.puesto ?? '—' }, { titulo: 'Teléfono', render: c => c.telefono },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Contratos" flush>
            <DataTable keyOf={c => c.id} filas={contratos} columnas={[
              { titulo: 'Contrato', render: c => <b>{c.id}</b> },
              { titulo: 'Programa', render: c => mock.programas.find(p => p.id === c.programaId)?.nombre ?? 'Sin programa' },
              { titulo: 'Estatus', render: c => <Etiqueta tono={tonoContrato(c.estatus)}>{c.estatus}</Etiqueta> },
              { titulo: 'Valor', derecha: true, render: c => fmtMXNCorto(c.valorTotal) },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Participantes" flush>
            <DataTable keyOf={p => p.id} vacio="Sin participantes registrados." filas={participantes} columnas={[
              { titulo: 'Nombre', render: p => <b>{p.nombre}</b> }, { titulo: 'Nivel', render: p => p.nivel }, { titulo: 'Asistencia', derecha: true, render: p => `${p.asistenciaPct}%` },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Facturación" flush>
            <DataTable keyOf={f => f.id} vacio="Sin facturas." filas={facturas} columnas={[
              { titulo: 'Folio', render: f => <b>{f.folio}</b> }, { titulo: 'Monto', derecha: true, render: f => fmtMXNCorto(f.monto) }, { titulo: 'Estatus', render: f => <Etiqueta tono={f.estatus === 'Pagada' ? 'ok' : f.estatus === 'Vencida' ? 'alerta' : 'pend'}>{f.estatus}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="xl"><Card titulo="Historial de relación"><LineaTiempo versiones={versiones} /></Card></BentoItem>
      </>
    );
  }

  // contratos (por defecto)
  const pendientes = listaVersiones(o).filter(v => v.estado === 'pendiente');
  return (
    <>
      {cabecera}
      {pendientes.length > 0 && (
        <BentoItem size="full">
          <Card titulo="Propuestas pendientes de aprobación" derecha={<Boton onClick={() => setModal(true)}><Plus size={14} /> Nueva propuesta</Boton>} flush>
            <DataTable keyOf={v => v.id} filas={pendientes} columnas={[
              { titulo: 'Propuesta', render: v => <b>{v.etiqueta}</b> },
              { titulo: 'Monto', derecha: true, render: v => fmtMXNCorto(v.delta_inversion ?? 0) },
              { titulo: 'Acciones', render: v => (
                <div style={{ display: 'flex', gap: 6 }}>
                  <Boton onClick={() => { setEstadoVersion(v.id, 'aprobada'); toast({ titulo: 'Propuesta aprobada', msg: v.etiqueta }); }}><ClipboardCheck size={13} /> Aprobar</Boton>
                  <Boton variante="peligro" onClick={() => { setEstadoVersion(v.id, 'rechazada'); toast({ titulo: 'Propuesta rechazada', msg: v.etiqueta }); }}>Rechazar</Boton>
                </div>
              ) },
            ]} />
          </Card>
        </BentoItem>
      )}
      <BentoItem size="full">
        <Card titulo="Contratos" flush>
          <DataTable keyOf={c => c.id} filas={mock.contratos} columnas={[
            { titulo: 'Cliente', render: c => <b>{mock.clientes.find(x => x.id === c.clienteId)?.nombre ?? c.clienteId}</b> },
            { titulo: 'Programa', render: c => mock.programas.find(p => p.id === c.programaId)?.nombre ?? 'Sin programa' },
            { titulo: 'Plan', render: c => mock.planes.find(p => p.id === c.planId)?.nombre ?? '—' },
            { titulo: 'Vigencia', render: c => `${c.fechaInicio} → ${c.fechaFin}` },
            { titulo: 'Estatus', render: c => <Etiqueta tono={tonoContrato(c.estatus)}>{c.estatus}</Etiqueta> },
            { titulo: 'Valor', derecha: true, render: c => fmtMXNCorto(c.valorTotal) },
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
