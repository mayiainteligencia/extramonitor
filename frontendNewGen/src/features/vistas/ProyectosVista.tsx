import { AlertTriangle, ClipboardCheck, Users } from 'lucide-react';
import type { EstadoProyecto } from '../../domain/planeacion/types';
import { capacidadDeEjecucion, catalogoRacksDisponibilidad, programacionProyectos, proyectosConDetalle } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { avanzarEstadoProyecto, listaVersiones, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const ESTADOS: EstadoProyecto[] = ['Planeado', 'En fabricación', 'En instalación', 'Entregado', 'En servicio posterior'];
const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function ProyectosVista({ subId }: VistaProps) {
  const o = useOverrides();
  const proyectos = proyectosConDetalle(o);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Proyectos activos', valor: fmt(proyectos.filter(p => p.estado !== 'En servicio posterior').length), icono: <ClipboardCheck size={20} /> },
      { etiqueta: 'En fabricación', valor: fmt(proyectos.filter(p => p.estado === 'En fabricación').length) },
      { etiqueta: 'En instalación', valor: fmt(proyectos.filter(p => p.estado === 'En instalación').length) },
      { etiqueta: 'En riesgo de fecha', valor: fmt(programacionProyectos(o).filter(p => p.semaforo !== 'verde').length), icono: <AlertTriangle size={20} /> },
    ]} />
  );

  if (subId === 'programacion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Programación" flush>
          <DataTable keyOf={p => p.id} filas={programacionProyectos(o)} columnas={[
            { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
            { titulo: 'Entrega estimada', render: p => p.fechaEntregaEstimada },
            { titulo: 'Días para vencer', derecha: true, render: p => fmt(p.diasParaVencer) },
            { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{p.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'capacidad-ejecucion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Capacidad de ejecución" flush>
          <DataTable keyOf={c => c.responsable} filas={capacidadDeEjecucion(o)} columnas={[
            { titulo: 'Responsable', render: c => <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Users size={14} />{c.responsable}</div> },
            { titulo: 'Proyectos activos', derecha: true, render: c => fmt(c.proyectosActivos) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'seguimiento-etapa') {
    const versiones = listaVersiones(o);
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Seguimiento por etapa"><LineaTiempo versiones={versiones} /></Card></BentoItem>
      </>
    );
  }

  if (subId === 'catalogo-racks') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Catálogo y disponibilidad de racks" flush>
          <DataTable keyOf={r => r.id} filas={catalogoRacksDisponibilidad()} columnas={[
            { titulo: 'Rack', render: r => <b>{r.nombre}</b> },
            { titulo: 'Tipo', render: r => r.tipo },
            { titulo: 'Condición', render: r => r.condicion },
            { titulo: 'Stock', derecha: true, render: r => fmt(r.stock) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // proyectos (por defecto) — también permite mover de estado
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Proyectos — mover de estado" flush>
          <DataTable keyOf={p => p.id} filas={proyectos} columnas={[
            { titulo: 'Cliente', render: p => <b>{p.cliente}</b> },
            { titulo: 'Línea de negocio', render: p => p.lineaNegocio },
            { titulo: 'Mercado', render: p => p.mercado },
            { titulo: 'Estado', render: p => (
              <div className="chips">
                {ESTADOS.map(e => (
                  <button key={e} className={`chip ${p.estado === e ? 'is-on' : ''}`} onClick={() => avanzarEstadoProyecto(p.id, e)}>{e}</button>
                ))}
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
