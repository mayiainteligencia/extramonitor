import { AlertTriangle, Gauge as GaugeIcon, Users } from 'lucide-react';
import { cambioDePedidos, capacidadDisponible, comparadorEjecutivoEscenarios, costosPorEscenario, escenarioBase, materialesEnRiesgo, personalRestricciones, riesgosDePlaneacion } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

export function SimuladorVista({ subId }: VistaProps) {
  const base = escenarioBase();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Cumplimiento (base)', valor: `${base.cumplimientoPct.toFixed(1)}%`, icono: <GaugeIcon size={20} /> },
      { etiqueta: 'Horas extra (base)', valor: fmt(base.horasExtra) },
      { etiqueta: 'Materiales en riesgo', valor: fmt(materialesEnRiesgo().length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Restricciones de personal', valor: fmt(personalRestricciones().length), icono: <Users size={20} /> },
    ]} />
  );

  if (subId === 'cambio-pedidos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Cambio de pedidos (alta prioridad)" flush>
          <DataTable keyOf={p => p.id} filas={cambioDePedidos()} columnas={[
            { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
            { titulo: 'Pieza', render: p => p.pieza },
            { titulo: 'Cantidad', derecha: true, render: p => fmt(p.cantidad) },
            { titulo: 'Compromiso', render: p => p.fechaCompromiso },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'capacidad') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Capacidad disponible" flush>
          <DataTable keyOf={m => m.id} filas={capacidadDisponible()} columnas={[
            { titulo: 'Máquina', render: m => <b>{m.nombre}</b> },
            { titulo: 'Utilización', derecha: true, render: m => `${m.utilizacionPct.toFixed(1)}%` },
            { titulo: 'Horas disponibles/turno', derecha: true, render: m => m.horasDisponiblesTurno.toFixed(1) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'materiales') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Materiales en riesgo" flush>
          <DataTable keyOf={m => m.id} vacio="Sin materiales en riesgo." filas={materialesEnRiesgo()} columnas={[
            { titulo: 'Material', render: m => <b>{m.nombre}</b> },
            { titulo: 'Existencia', derecha: true, render: m => fmt(m.existencia) },
            { titulo: 'Faltante proyectado', derecha: true, render: m => fmt(m.faltanteProyectado) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'personal') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Personal — restricciones de turnos y recursos" flush>
          <DataTable keyOf={r => r.id} filas={personalRestricciones()} columnas={[
            { titulo: 'Restricción', render: r => r.descripcion },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'costos') {
    const porEscenario = costosPorEscenario();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Costos por escenario"><BarChart data={porEscenario.map(e => ({ label: e.nombre, valores: [e.costoEstimado] }))} formato={fmtMXNCorto} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'riesgos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Riesgos y conflictos" flush>
          <DataTable keyOf={r => r.id} filas={riesgosDePlaneacion()} columnas={[
            { titulo: 'Restricción', render: r => r.descripcion },
            { titulo: 'Tipo', render: r => <Etiqueta tono="pend">{r.tipo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'comparador-ejecutivo') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="info">Comparación entre alternativas, no un beneficio ya demostrado — la selección final requiere decisión humana.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Comparador ejecutivo" flush>
          <DataTable keyOf={e => e.id} filas={comparadorEjecutivoEscenarios()} columnas={[
            { titulo: 'Alternativa', render: e => <b>{e.nombre}</b> },
            { titulo: 'Ventaja', render: e => e.ventaja },
            { titulo: 'Desventaja', render: e => e.desventaja },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // escenario base (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Escenario base (programa actual)" flush>
          <DataTable keyOf={() => base.id} filas={[base]} columnas={[
            { titulo: 'Escenario', render: e => <b>{e.nombre}</b> },
            { titulo: 'Cumplimiento', derecha: true, render: e => `${e.cumplimientoPct.toFixed(1)}%` },
            { titulo: 'Horas extra', derecha: true, render: e => fmt(e.horasExtra) },
            { titulo: 'Cambios no programados', derecha: true, render: e => fmt(e.cambiosNoProgramados) },
            { titulo: 'Utilización', derecha: true, render: e => `${e.utilizacionPct.toFixed(1)}%` },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
