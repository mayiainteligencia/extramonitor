import { AlertTriangle, Boxes, ShoppingCart } from 'lucide-react';
import type { EstadoCompra } from '../../domain/planeacion/types';
import { alertasDeCompra, comparacionProveedores, comprasUrgentesConDetalle, faltantesAnticipados, inventarioComprometido, inventarioDisponible, requerimientosPorPrograma, rotacionCapitalInmovilizado } from '../../application/planeacion/consultas';
import { fmt } from '../../domain/comun/formato';
import { avanzarEstadoCompra, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { LineChart } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const ESTADOS: EstadoCompra[] = ['Solicitada', 'Autorizada', 'Pedida', 'Recibida'];

export function InventariosVista({ subId }: VistaProps) {
  const o = useOverrides();
  const materiales = inventarioDisponible();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Materiales activos', valor: fmt(materiales.length), icono: <Boxes size={20} /> },
      { etiqueta: 'Faltantes anticipados', valor: fmt(faltantesAnticipados().length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Compras urgentes', valor: fmt(comprasUrgentesConDetalle(o).length), icono: <ShoppingCart size={20} /> },
      { etiqueta: 'Proveedores activos', valor: fmt(comparacionProveedores().length) },
    ]} />
  );

  if (subId === 'inventario-comprometido') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Inventario comprometido" flush>
          <DataTable keyOf={m => m.id} filas={inventarioComprometido()} columnas={[
            { titulo: 'Material', render: m => <b>{m.nombre}</b> },
            { titulo: 'Existencia', derecha: true, render: m => fmt(m.existencia) },
            { titulo: 'Comprometido', derecha: true, render: m => fmt(m.comprometido) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'requerimientos-programa') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Requerimientos por programa" flush>
          <DataTable keyOf={m => m.id} filas={requerimientosPorPrograma()} columnas={[
            { titulo: 'Material', render: m => <b>{m.nombre}</b> },
            { titulo: 'Comprometido', derecha: true, render: m => fmt(m.comprometido) },
            { titulo: 'Cubre el requerimiento', render: m => <Etiqueta tono={m.cubreRequerimiento ? 'ok' : 'alerta'}>{m.cubreRequerimiento ? 'Sí' : 'No'}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'faltantes-anticipados') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Faltantes anticipados" flush>
          <DataTable keyOf={m => m.id} vacio="Sin faltantes anticipados." filas={faltantesAnticipados()} columnas={[
            { titulo: 'Material', render: m => <b>{m.nombre}</b> },
            { titulo: 'Faltante proyectado', derecha: true, render: m => fmt(m.faltanteProyectado) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'alertas-compra') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Alertas de compra" flush>
          <DataTable keyOf={m => m.id} vacio="Sin alertas de compra." filas={alertasDeCompra()} columnas={[
            { titulo: 'Material', render: m => <b>{m.nombre}</b> },
            { titulo: 'Faltante', derecha: true, render: m => fmt(m.faltanteProyectado) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'compras-urgentes') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Compras urgentes — mover de estado" flush>
          <DataTable keyOf={c => c.id} filas={comprasUrgentesConDetalle(o)} columnas={[
            { titulo: 'Material', render: c => <b>{c.material}</b> },
            { titulo: 'Proveedor', render: c => c.proveedor },
            { titulo: 'Cantidad', derecha: true, render: c => fmt(c.cantidad) },
            { titulo: 'Estado', render: c => (
              <div className="chips">
                {ESTADOS.map(e => (
                  <button key={e} className={`chip ${c.estado === e ? 'is-on' : ''}`} onClick={() => avanzarEstadoCompra(c.id, e)}>{e}</button>
                ))}
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'comparacion-proveedores') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Comparación de proveedores" flush>
          <DataTable keyOf={p => p.id} filas={comparacionProveedores()} columnas={[
            { titulo: 'Proveedor', render: p => <b>{p.nombre}</b> },
            { titulo: 'Material principal', render: p => p.materialPrincipal },
            { titulo: 'Confiabilidad', derecha: true, render: p => `${p.confiabilidadPct.toFixed(1)}%` },
            { titulo: 'Entrega (días)', derecha: true, render: p => fmt(p.tiempoEntregaDias) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'rotacion-capital') {
    const serie = rotacionCapitalInmovilizado();
    return (
      <>
        {cabecera}
        <BentoItem size="strip"><Aviso tipo="alerta">Reducir inventarios no debe comprometer la continuidad del suministro.</Aviso></BentoItem>
        <BentoItem size="full"><Card titulo="Rotación — días de inventario"><LineChart labels={serie.map(s => s.mes.slice(5))} series={[{ nombre: 'Días de inventario', valores: serie.map(s => s.inventarioDias) }]} /></Card></BentoItem>
      </>
    );
  }

  // inventario disponible (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Inventario disponible" flush>
          <DataTable keyOf={m => m.id} filas={materiales} columnas={[
            { titulo: 'Material', render: m => <b>{m.nombre}</b> },
            { titulo: 'Tipo', render: m => m.tipo },
            { titulo: 'Existencia', derecha: true, render: m => fmt(m.existencia) },
            { titulo: 'Disponible', derecha: true, render: m => fmt(m.disponible) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
