import { useState } from 'react';
import { Briefcase, Building2, ClipboardList } from 'lucide-react';
import { diasEntre, semaforoFecha, LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import { mock } from '../../infrastructure/planeacion/store';
import { fmt } from '../../domain/comun/formato';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Card, DataTable, Etiqueta, Select } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function ClientesEncargosVista({ subId }: VistaProps) {
  const [clienteId, setClienteId] = useState(mock.clientes[0].id);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Clientes', valor: fmt(mock.clientes.length), icono: <Building2 size={20} /> },
      { etiqueta: 'Encargos activos', valor: fmt(mock.encargos.filter(e => e.estatus === 'Activo').length), icono: <Briefcase size={20} /> },
      { etiqueta: 'Encargos concluidos', valor: fmt(mock.encargos.filter(e => e.estatus === 'Concluido').length) },
      { etiqueta: 'Rubros totales', valor: fmt(mock.rubros.length), icono: <ClipboardList size={20} /> },
    ]} />
  );

  if (subId === 'encargos-activos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Encargos activos" flush>
          <DataTable keyOf={e => e.id} filas={mock.encargos.filter(e => e.estatus === 'Activo')} columnas={[
            { titulo: 'Encargo', render: e => <b>{e.id}</b> },
            { titulo: 'Cliente', render: e => mock.clientes.find(c => c.id === e.clienteId)?.nombre ?? e.clienteId },
            { titulo: 'Tipo de servicio', render: e => e.tipoServicio },
            { titulo: 'Periodo', render: e => e.periodo },
            { titulo: 'Compromiso', render: e => e.fechaCompromiso },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'periodos-responsables') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Periodos y responsables" flush>
          <DataTable keyOf={e => e.id} filas={mock.encargos} columnas={[
            { titulo: 'Encargo', render: e => <b>{e.id}</b> },
            { titulo: 'Periodo', render: e => e.periodo },
            { titulo: 'Socia', render: e => mock.colaboradores.find(c => c.id === e.socioId)?.nombre ?? e.socioId },
            { titulo: 'Supervisor', render: e => mock.colaboradores.find(c => c.id === e.supervisorId)?.nombre ?? e.supervisorId },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'fechas') {
    const conSemaforo = mock.encargos.map(e => {
      const dias = e.fechaReal ? 0 : diasEntre(new Date().toISOString().slice(0, 10), e.fechaCompromiso);
      return { ...e, dias, semaforo: semaforoFecha(dias) };
    });
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Fechas comprometidas y reales" flush>
            <DataTable keyOf={e => e.id} filas={conSemaforo} columnas={[
              { titulo: 'Encargo', render: e => <b>{e.id}</b> },
              { titulo: 'Compromiso', render: e => e.fechaCompromiso },
              { titulo: 'Real', render: e => e.fechaReal ?? '—' },
              { titulo: 'Semáforo', render: e => <Etiqueta tono={tonoNivel(e.semaforo)}>{LABEL_SEMAFORO[e.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'expediente') {
    const cliente = mock.clientes.find(c => c.id === clienteId)!;
    const encargos = mock.encargos.filter(e => e.clienteId === clienteId);
    const rubros = mock.rubros.filter(r => encargos.some(e => e.id === r.encargoId));
    return (
      <>
        <BentoItem size="bar">
          <Card titulo="Cliente" derecha={<Select value={clienteId} onChange={e => setClienteId(e.target.value)} aria-label="Cliente">{mock.clientes.map(c => <option key={c.id} value={c.id}>{c.id} · {c.nombre}</option>)}</Select>}>
            <div className="chips">
              <span className="chip is-on">{cliente.sector}</span>
              <span className="chip is-on">{cliente.ciudad}</span>
              <span className="chip is-on">{cliente.estatus}</span>
            </div>
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Encargos del cliente" flush>
            <DataTable keyOf={e => e.id} vacio="Sin encargos." filas={encargos} columnas={[
              { titulo: 'Encargo', render: e => <b>{e.id}</b> }, { titulo: 'Servicio', render: e => e.tipoServicio }, { titulo: 'Periodo', render: e => e.periodo }, { titulo: 'Estatus', render: e => <Etiqueta tono={e.estatus === 'Activo' ? 'pend' : 'ok'}>{e.estatus}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Rubros del expediente" flush>
            <DataTable keyOf={r => r.id} vacio="Sin rubros." filas={rubros} columnas={[
              { titulo: 'Rubro', render: r => <b>{r.nombre}</b> }, { titulo: 'Estado técnico', render: r => <Etiqueta tono="pend">{r.estadoTecnico}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // catálogo de clientes (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Catálogo de clientes (por clave interna)" flush>
          <DataTable keyOf={c => c.id} filas={mock.clientes} columnas={[
            { titulo: 'Clave', render: c => <b>{c.id}</b> },
            { titulo: 'Nombre (ficticio)', render: c => c.nombre },
            { titulo: 'Sector', render: c => c.sector },
            { titulo: 'Ciudad', render: c => c.ciudad },
            { titulo: 'Estatus', render: c => <Etiqueta tono={c.estatus === 'Activo' ? 'ok' : 'pend'}>{c.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
