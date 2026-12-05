import { AlertTriangle, BadgeDollarSign, CheckSquare, Truck } from 'lucide-react';
import { concentracionIngresos, incidenciasConAntiguedad, operacionesBajoMargenObjetivo, vencimientosYAntiguedad } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { listaVersiones, mock, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function EjecutivaVista({ subId }: VistaProps) {
  const o = useOverrides();
  const vencimientos = vencimientosYAntiguedad(o);
  const incidencias = incidenciasConAntiguedad();
  const bajoMargen = operacionesBajoMargenObjetivo();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Operaciones abiertas', valor: fmt(mock.operaciones.filter(op => op.estatus !== 'Cobrada').length), icono: <Truck size={20} /> },
      { etiqueta: 'Cartera vencida', valor: fmt(vencimientos.filter(v => v.semaforo === 'rojo').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Facturación pendiente', valor: fmtMXNCorto(mock.facturas.filter(f => f.estatus === 'Pendiente').reduce((s, f) => s + f.importe.importeReporte, 0)), icono: <BadgeDollarSign size={20} /> },
      { etiqueta: 'Operaciones bajo margen objetivo', valor: fmt(bajoMargen.length), icono: <CheckSquare size={20} /> },
    ]} />
  );

  if (subId === 'indicadores-rectores') {
    const ingresoTotal = mock.facturas.reduce((s, f) => s + f.importe.importeReporte, 0);
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Concentración de ingresos por cliente" flush>
            <DataTable keyOf={c => c.cliente} filas={concentracionIngresos()} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
              { titulo: 'Facturado', derecha: true, render: c => fmtMXNCorto(c.importe) },
              { titulo: '% del total', derecha: true, render: c => `${c.pct.toFixed(1)}%` },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="strip"><Aviso tipo="info">Ingreso facturado acumulado: {fmtMXNCorto(ingresoTotal)}. La concentración en pocos clientes es un riesgo de dependencia a vigilar, no una meta a maximizar.</Aviso></BentoItem>
      </>
    );
  }

  if (subId === 'alertas') return (
    <>
      {cabecera}
      <BentoItem size="lg">
        <Card titulo="Cartera en riesgo" flush>
          <DataTable keyOf={f => f.id} vacio="Sin facturas vencidas." filas={vencimientos.filter(v => v.semaforo !== 'verde')} columnas={[
            { titulo: 'Cliente', render: f => <b>{f.cliente}</b> },
            { titulo: 'Vence', render: f => f.fechaVencimiento },
            { titulo: 'Importe', derecha: true, render: f => fmtMXNCorto(f.importe.importeReporte) },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Incidencias logísticas abiertas" flush>
          <DataTable keyOf={i => i.id} vacio="Sin incidencias abiertas." filas={incidencias.filter(i => i.estatus !== 'Resuelta')} columnas={[
            { titulo: 'Operación', render: i => i.operacion },
            { titulo: 'Descripción', render: i => i.descripcion },
            { titulo: 'Días abierta', derecha: true, render: i => fmt(i.diasAbierta) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'aprobaciones-pendientes') {
    const versiones = listaVersiones(o).filter(v => v.estado === 'pendiente');
    const nivel = NIVEL_AUTORIZACION.ejecucion_pagos;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Todo flujo financiero requiere aprobación humana y deja trazabilidad. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full"><Card titulo="Aprobaciones pendientes"><LineaTiempo versiones={versiones} /></Card></BentoItem>
      </>
    );
  }

  // resumen (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Operaciones bajo margen objetivo" flush>
          <DataTable keyOf={m => m.operacionId} vacio="Todas las operaciones están dentro del margen objetivo." filas={bajoMargen} columnas={[
            { titulo: 'Operación', render: m => <b>{m.operacionId}</b> },
            { titulo: 'Cliente', render: m => m.cliente },
            { titulo: 'Margen previsto', derecha: true, render: m => `${m.margenPrevistoPct.toFixed(1)}%` },
            { titulo: 'Margen real', derecha: true, render: m => `${m.margenRealPct.toFixed(1)}%` },
            { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{m.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
