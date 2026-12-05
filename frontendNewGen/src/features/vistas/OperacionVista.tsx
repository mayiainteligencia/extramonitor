import { AlertTriangle, FileStack, Truck, Users } from 'lucide-react';
import type { EstatusOperacion } from '../../domain/planeacion/types';
import { documentosPorOperacion, embarquesPorModalidad, estadoYPendientes, incidenciasConAntiguedad, operacionesConDetalle, responsablesYActividades } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { avanzarEstatusOperacion, listaVersiones, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { DonutChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const ESTATUS: EstatusOperacion[] = ['Coordinación', 'En tránsito', 'Liberada', 'Conciliada', 'Facturada', 'Cobrada'];

export function OperacionVista({ subId }: VistaProps) {
  const o = useOverrides();
  const operaciones = operacionesConDetalle(o);
  const pendientes = estadoYPendientes(o);
  const incidencias = incidenciasConAntiguedad();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Operaciones activas', valor: fmt(operaciones.filter(op => op.estatus !== 'Cobrada').length), icono: <Truck size={20} /> },
      { etiqueta: 'En tránsito', valor: fmt(operaciones.filter(op => op.estatus === 'En tránsito').length) },
      { etiqueta: 'Incidencias abiertas', valor: fmt(incidencias.filter(i => i.estatus !== 'Resuelta').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Documentos registrados', valor: fmt(documentosPorOperacion().length), icono: <FileStack size={20} /> },
    ]} />
  );

  if (subId === 'embarques') {
    const porModalidad = embarquesPorModalidad(o);
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Embarques por modalidad"><DonutChart datos={porModalidad.map(m => ({ nombre: m.modalidad, valor: m.cantidad }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Embarques" flush>
            <DataTable keyOf={op => op.id} filas={operaciones} columnas={[
              { titulo: 'Operación', render: op => <b>{op.id}</b> },
              { titulo: 'Modalidad', render: op => op.modalidad },
              { titulo: 'Ruta', render: op => `${op.origenCiudad} → ${op.destinoCiudad}` },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'estado-pendientes') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Estado y pendientes" flush>
          <DataTable keyOf={op => op.id} vacio="Sin operaciones pendientes." filas={pendientes} columnas={[
            { titulo: 'Operación', render: op => <b>{op.id}</b> },
            { titulo: 'Cliente', render: op => op.cliente },
            { titulo: 'Días en proceso', derecha: true, render: op => fmt(op.diasEnProceso) },
            { titulo: 'Estatus', render: op => (
              <div className="chips">
                {ESTATUS.map(e => (
                  <button key={e} className={`chip ${op.estatus === e ? 'is-on' : ''}`} onClick={() => avanzarEstatusOperacion(op.id, e)}>{e}</button>
                ))}
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'responsables-actividades') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Responsables y actividades" flush>
          <DataTable keyOf={r => r.responsable} filas={responsablesYActividades(o)} columnas={[
            { titulo: 'Responsable', render: r => <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Users size={14} />{r.responsable}</div> },
            { titulo: 'Operaciones totales', derecha: true, render: r => fmt(r.total) },
            { titulo: 'Abiertas', derecha: true, render: r => fmt(r.abiertas) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'incidencias') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Incidencias" flush>
          <DataTable keyOf={i => i.id} filas={incidencias} columnas={[
            { titulo: 'Operación', render: i => i.operacion },
            { titulo: 'Descripción', render: i => i.descripcion },
            { titulo: 'Días abierta', derecha: true, render: i => fmt(i.diasAbierta) },
            { titulo: 'Estatus', render: i => <Etiqueta tono={i.estatus === 'Resuelta' ? 'ok' : i.semaforo === 'rojo' ? 'alerta' : 'pend'}>{i.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'historial-decisiones') {
    const versiones = listaVersiones(o);
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="info">Cargos extraordinarios, pagos y refacturaciones quedan registrados aquí con quién los autorizó y cuándo — ninguno lo decide la IA por su cuenta.</Aviso>
        </BentoItem>
        <BentoItem size="full"><Card titulo="Historial de decisiones y autorizaciones"><LineaTiempo versiones={versiones} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'documentos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Documentos" flush>
          <DataTable keyOf={d => d.id} filas={documentosPorOperacion()} columnas={[
            { titulo: 'Operación', render: d => d.operacion },
            { titulo: 'Tipo', render: d => d.tipo },
            { titulo: 'Nombre', render: d => <b>{d.nombre}</b> },
            { titulo: 'Fecha', render: d => d.fecha },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // expediente por operación (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Expediente por operación" flush>
          <DataTable keyOf={op => op.id} filas={operaciones} columnas={[
            { titulo: 'Operación', render: op => <b>{op.id}</b> },
            { titulo: 'Cliente', render: op => op.cliente },
            { titulo: 'Modalidad', render: op => op.modalidad },
            { titulo: 'Ruta', render: op => `${op.origenCiudad} → ${op.destinoCiudad}` },
            { titulo: 'Proveedor', render: op => op.proveedor },
            { titulo: 'Responsable', render: op => op.responsable },
            { titulo: 'Estatus', render: op => <Etiqueta tono={op.estatus === 'Cobrada' ? 'ok' : 'pend'}>{op.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
