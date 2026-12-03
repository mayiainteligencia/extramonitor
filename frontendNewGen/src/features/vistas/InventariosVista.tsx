import { AlertTriangle, Boxes, MapPin } from 'lucide-react';
import { materialesCriticosEnRiesgo, rotacionInventario, stockPorMaterial, valorInventarioResumen } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import { mock } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart } from '../../ui/charts/charts';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function InventariosVista({ subId }: VistaProps) {
  const inv = valorInventarioResumen();
  const stock = stockPorMaterial();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Disponible', valor: fmtMXNCorto(inv.disponible), icono: <Boxes size={20} /> },
      { etiqueta: 'En cuarentena', valor: fmtMXNCorto(inv.enCuarentena) },
      { etiqueta: 'En consignación', valor: fmtMXNCorto(inv.enConsignacion) },
      { etiqueta: 'Materiales críticos', valor: fmt(mock.materiales.filter(m => m.critico).length), icono: <AlertTriangle size={20} /> },
    ]} />
  );

  if (subId === 'existencias-ubicacion') {
    const porUbicacion: Record<string, number> = {};
    mock.movimientosInventario.forEach(mv => { porUbicacion[mv.ubicacion] = (porUbicacion[mv.ubicacion] ?? 0) + (mv.tipoMovimiento === 'Entrada' ? mv.cantidad : mv.tipoMovimiento === 'Salida' ? -mv.cantidad : 0); });
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Existencias por ubicación" flush>
            <DataTable keyOf={u => u} filas={Object.keys(porUbicacion)} columnas={[
              { titulo: 'Ubicación', render: u => <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><MapPin size={14} />{u}</div> },
              { titulo: 'Existencia neta', derecha: true, render: u => fmt(porUbicacion[u]) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'movimientos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Movimientos" flush>
          <DataTable keyOf={mv => mv.id} filas={mock.movimientosInventario} columnas={[
            { titulo: 'Código', render: mv => <b>{mv.codigo}</b> },
            { titulo: 'Descripción', render: mv => mv.descripcion },
            { titulo: 'Tipo', render: mv => mv.tipoMovimiento },
            { titulo: 'Cantidad', derecha: true, render: mv => fmt(mv.cantidad) },
            { titulo: 'Fecha', render: mv => mv.fecha },
            { titulo: 'Calidad', render: mv => <Etiqueta tono={mv.estadoCalidad === 'Aprobado' ? 'ok' : mv.estadoCalidad === 'Cuarentena' ? 'pend' : 'alerta'}>{mv.estadoCalidad}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'ajustes-diferencias') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Ajustes y diferencias" flush>
          <DataTable keyOf={mv => mv.id} vacio="Sin ajustes registrados." filas={mock.movimientosInventario.filter(mv => mv.tipoMovimiento === 'Ajuste')} columnas={[
            { titulo: 'Código', render: mv => <b>{mv.codigo}</b> },
            { titulo: 'Descripción', render: mv => mv.descripcion },
            { titulo: 'Cantidad', derecha: true, render: mv => fmt(mv.cantidad) },
            { titulo: 'Motivo', render: mv => mv.motivoAjuste ?? '—' },
            { titulo: 'Responsable', render: mv => mv.responsable },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'rotacion-dias') {
    const { rotacion, diasInventario } = rotacionInventario();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Rotación de inventario"><BarChart data={[{ label: 'Rotación', valores: [Number(rotacion.toFixed(2))] }, { label: 'Días de inventario', valores: [Math.round(diasInventario)] }]} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Stock por material" flush>
            <DataTable keyOf={m => m.id} filas={stock} columnas={[
              { titulo: 'Material', render: m => <b>{m.nombre}</b> },
              { titulo: 'Stock', derecha: true, render: m => fmt(m.stock) },
              { titulo: 'Mínimo', derecha: true, render: m => fmt(m.stockMinimo) },
              { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{LABEL_SEMAFORO[m.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'alertas') {
    const enRiesgo = stock.filter(m => m.semaforo !== 'verde');
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Alertas de inventario" flush>
            <DataTable keyOf={m => m.id} vacio="Sin alertas de inventario." filas={enRiesgo} columnas={[
              { titulo: 'Material', render: m => <b>{m.nombre}</b> },
              { titulo: 'Crítico', render: m => m.critico ? <Etiqueta tono="alerta">Sí</Etiqueta> : <Etiqueta tono="pend">No</Etiqueta> },
              { titulo: 'Stock', derecha: true, render: m => fmt(m.stock) },
              { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{LABEL_SEMAFORO[m.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // inventario centralizado (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Inventario centralizado" flush>
          <DataTable keyOf={m => m.id} filas={stock} columnas={[
            { titulo: 'Material', render: m => <b>{m.nombre}</b> },
            { titulo: 'Unidad', render: m => m.unidad },
            { titulo: 'Stock', derecha: true, render: m => fmt(m.stock) },
            { titulo: 'Mínimo / Máximo', derecha: true, render: m => `${fmt(m.stockMinimo)} / ${fmt(m.stockMaximo)}` },
            { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{LABEL_SEMAFORO[m.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
