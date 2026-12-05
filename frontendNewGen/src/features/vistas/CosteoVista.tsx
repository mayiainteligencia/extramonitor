import { AlertTriangle, BarChart3, TrendingDown, Wallet } from 'lucide-react';
import { cargosExtraordinarios, costosPrevistosVsReales, desviacionesCosto, margenCotizadoVsReal, operacionesBajoMargenObjetivo, rentabilidadPorClienteModalidadProveedor } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function CosteoVista({ subId }: VistaProps) {
  const margenes = margenCotizadoVsReal();
  const bajoMargen = operacionesBajoMargenObjetivo();
  const desviaciones = desviacionesCosto();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Margen cotizado promedio', valor: `${(margenes.reduce((s, m) => s + m.margenPrevistoPct, 0) / Math.max(margenes.length, 1)).toFixed(1)}%`, icono: <Wallet size={20} /> },
      { etiqueta: 'Margen real promedio', valor: `${(margenes.reduce((s, m) => s + m.margenRealPct, 0) / Math.max(margenes.length, 1)).toFixed(1)}%` },
      { etiqueta: 'Operaciones bajo margen objetivo', valor: fmt(bajoMargen.length), icono: <TrendingDown size={20} /> },
      { etiqueta: 'Desviaciones de costo', valor: fmt(desviaciones.length), icono: <AlertTriangle size={20} /> },
    ]} />
  );

  if (subId === 'margen-cotizado-real') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Margen cotizado vs real" flush>
          <DataTable keyOf={m => m.operacionId} filas={margenes} columnas={[
            { titulo: 'Operación', render: m => <b>{m.operacionId}</b> },
            { titulo: 'Cliente', render: m => m.cliente },
            { titulo: 'Margen cotizado', derecha: true, render: m => `${m.margenPrevistoPct.toFixed(1)}%` },
            { titulo: 'Margen real', derecha: true, render: m => `${m.margenRealPct.toFixed(1)}%` },
            { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{m.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'cargos-extraordinarios') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Cargos extraordinarios" flush>
          <DataTable keyOf={c => c.id} filas={cargosExtraordinarios()} columnas={[
            { titulo: 'Operación', render: c => c.operacionId },
            { titulo: 'Cliente', render: c => c.cliente },
            { titulo: 'Concepto', render: c => <b>{c.concepto}</b> },
            { titulo: 'Monto', derecha: true, render: c => fmtMXNCorto(c.monto.importeReporte) },
            { titulo: 'Autorizado', render: c => <Etiqueta tono={c.autorizado ? 'ok' : 'pend'}>{c.autorizado ? 'Sí' : 'Pendiente'}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'rentabilidad-cliente-modalidad-proveedor') {
    const { porCliente, porModalidad, porProveedor } = rentabilidadPorClienteModalidadProveedor();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Rentabilidad por modalidad"><BarChart data={porModalidad.map(m => ({ label: m.modalidad, valores: [m.margen] }))} formato={fmtMXNCorto} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Rentabilidad por proveedor" flush>
            <DataTable keyOf={p => p.nombre} filas={porProveedor} columnas={[
              { titulo: 'Proveedor', render: p => <b>{p.nombre}</b> },
              { titulo: 'Margen acumulado', derecha: true, render: p => fmtMXNCorto(p.margen) },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Rentabilidad por cliente" flush>
            <DataTable keyOf={c => c.nombre} filas={porCliente} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.nombre}</b> },
              { titulo: 'Margen acumulado', derecha: true, render: c => fmtMXNCorto(c.margen) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'bajo-margen-objetivo') return (
    <>
      {cabecera}
      <BentoItem size="strip"><Aviso tipo="alerta">Operaciones por debajo del margen objetivo requieren revisión de Comercial o Dirección antes de repetir condiciones similares.</Aviso></BentoItem>
      <BentoItem size="full">
        <Card titulo="Operaciones bajo margen objetivo" flush>
          <DataTable keyOf={m => m.operacionId} vacio="Ninguna operación está bajo el margen objetivo." filas={bajoMargen} columnas={[
            { titulo: 'Operación', render: m => <b>{m.operacionId}</b> },
            { titulo: 'Cliente', render: m => m.cliente },
            { titulo: 'Margen real', derecha: true, render: m => `${m.margenRealPct.toFixed(1)}%` },
            { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{m.semaforo}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'desviaciones') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Desviaciones de costo" flush>
          <DataTable keyOf={d => d.operacionId} filas={desviaciones} columnas={[
            { titulo: 'Operación', render: d => <b>{d.operacionId}</b> },
            { titulo: 'Cliente', render: d => d.cliente },
            { titulo: 'Previsto', derecha: true, render: d => fmtMXNCorto(d.previsto) },
            { titulo: 'Real', derecha: true, render: d => fmtMXNCorto(d.real) },
            { titulo: 'Diferencia', derecha: true, render: d => fmtMXNCorto(d.diferencia) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // costos previstos vs reales (por defecto)
  const previstosVsReales = costosPrevistosVsReales();
  return (
    <>
      {cabecera}
      <BentoItem size="full"><Card titulo="Costos previstos vs reales"><BarChart data={previstosVsReales.map(c => ({ label: c.operacionId, valores: [c.previsto, c.real] }))} series={['Previsto', 'Real']} formato={fmtMXNCorto} /></Card></BentoItem>
      <BentoItem size="full">
        <Card titulo="Detalle por operación" flush>
          <DataTable keyOf={c => c.operacionId} filas={previstosVsReales} columnas={[
            { titulo: 'Operación', render: c => <b>{c.operacionId}</b> },
            { titulo: 'Cliente', render: c => c.cliente },
            { titulo: 'Previsto', derecha: true, render: c => fmtMXNCorto(c.previsto) },
            { titulo: 'Real', derecha: true, render: c => fmtMXNCorto(c.real) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
