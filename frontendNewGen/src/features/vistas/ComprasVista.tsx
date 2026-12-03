import { AlertTriangle, Boxes, ShoppingCart, Truck } from 'lucide-react';
import { comprasConSemaforo, materialesCriticosEnRiesgo, recomendacionesReposicion, stockPorMaterial } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, LABEL_SEMAFORO, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { mock } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function ComprasVista({ subId }: VistaProps) {
  const stock = stockPorMaterial();
  const criticos = materialesCriticosEnRiesgo();
  const compras = comprasConSemaforo();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Compras abiertas', valor: fmt(mock.compras.filter(c => c.estatus !== 'Recibida').length), icono: <ShoppingCart size={20} /> },
      { etiqueta: 'En riesgo de fecha', valor: fmt(compras.filter(c => c.semaforo !== 'verde').length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Materiales críticos', valor: fmt(mock.materiales.filter(m => m.critico).length), icono: <Boxes size={20} /> },
      { etiqueta: 'Proveedores activos', valor: fmt(mock.proveedores.length), icono: <Truck size={20} /> },
    ]} />
  );

  if (subId === 'reposicion') {
    const recomendaciones = recomendacionesReposicion();
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Las cantidades sugeridas son un borrador: requieren validación de Operaciones antes de convertirse en una orden de compra.</Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Reposición sugerida" flush>
            <DataTable keyOf={r => r.material} vacio="Sin reposición sugerida por el momento." filas={recomendaciones} columnas={[
              { titulo: 'Material', render: r => <b>{r.material}</b> },
              { titulo: 'Stock', derecha: true, render: r => fmt(r.stock) },
              { titulo: 'Mínimo', derecha: true, render: r => fmt(r.minimo) },
              { titulo: 'Cantidad sugerida', derecha: true, render: r => fmt(r.cantidadSugerida) },
              { titulo: 'Proveedor', render: r => r.proveedor },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'proveedores-precios') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Proveedores y precios" flush>
          <DataTable keyOf={p => p.id} filas={mock.proveedores} columnas={[
            { titulo: 'Proveedor', render: p => <b>{p.nombre}</b> },
            { titulo: 'Materiales', render: p => <div className="chips">{p.materiales.map(mId => <span key={mId} className="chip">{mock.materiales.find(m => m.id === mId)?.nombre ?? mId}</span>)}</div> },
            { titulo: 'Tiempo de entrega', derecha: true, render: p => `${fmt(p.tiempoEntregaDias)} días` },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'fechas-entrega') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Fechas de entrega" flush>
          <DataTable keyOf={c => c.id} vacio="Sin compras abiertas." filas={compras} columnas={[
            { titulo: 'Material', render: c => <b>{c.material}</b> },
            { titulo: 'Proveedor', render: c => c.proveedor },
            { titulo: 'Entrega estimada', render: c => c.fechaEntregaEstimada },
            { titulo: 'Días para vencer', derecha: true, render: c => fmt(c.diasParaVencer) },
            { titulo: 'Semáforo', render: c => <Etiqueta tono={tonoNivel(c.semaforo)}>{LABEL_SEMAFORO[c.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'materiales-criticos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Materiales críticos" flush>
          <DataTable keyOf={m => m.id} filas={stock.filter(m => m.critico)} columnas={[
            { titulo: 'Material', render: m => <b>{m.nombre}</b> },
            { titulo: 'Stock', derecha: true, render: m => fmt(m.stock) },
            { titulo: 'Mínimo / Máximo', derecha: true, render: m => `${fmt(m.stockMinimo)} / ${fmt(m.stockMaximo)}` },
            { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{LABEL_SEMAFORO[m.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alertas-recomendaciones') {
    const nivel = NIVEL_AUTORIZACION.compras_alto_valor;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Las compras de alto valor y los materiales críticos requieren autorización humana. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Compras en riesgo" flush>
            <DataTable keyOf={c => c.id} vacio="Sin compras en riesgo." filas={compras.filter(c => c.semaforo !== 'verde')} columnas={[
              { titulo: 'Material', render: c => <b>{c.material}</b> },
              { titulo: 'Proveedor', render: c => c.proveedor },
              { titulo: 'Estatus', render: c => <Etiqueta tono="pend">{c.estatus}</Etiqueta> },
              { titulo: 'Semáforo', render: c => <Etiqueta tono={tonoNivel(c.semaforo)}>{LABEL_SEMAFORO[c.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // niveles mínimos y máximos (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Niveles mínimos y máximos" flush>
          <DataTable keyOf={m => m.id} filas={stock} columnas={[
            { titulo: 'Material', render: m => <b>{m.nombre}</b> },
            { titulo: 'Stock', derecha: true, render: m => fmt(m.stock) },
            { titulo: 'Mínimo', derecha: true, render: m => fmt(m.stockMinimo) },
            { titulo: 'Máximo', derecha: true, render: m => fmt(m.stockMaximo) },
            { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{LABEL_SEMAFORO[m.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
