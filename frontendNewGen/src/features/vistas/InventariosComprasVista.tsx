import { AlertTriangle, Boxes, PackageCheck, Wallet } from 'lucide-react';
import {
  alertasReposicion, capitalComprometido, inventarioMateriaPrimaConSemaforo, inventarioProductoTerminadoConSemaforo, productosBajaRotacion,
} from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import { mock } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Card, DataTable, Etiqueta } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function InventariosComprasVista({ subId }: VistaProps) {
  const materiaPrima = inventarioMateriaPrimaConSemaforo();
  const productoTerminado = inventarioProductoTerminadoConSemaforo();
  const capital = capitalComprometido();

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Materiales en catálogo', valor: fmt(mock.materiales.length), icono: <Boxes size={20} /> },
      { etiqueta: 'SKU con inventario', valor: fmt(productoTerminado.length), icono: <PackageCheck size={20} /> },
      { etiqueta: 'Alertas abiertas', valor: fmt(alertasReposicion().length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Capital comprometido', valor: fmtMXNCorto(capital.total), icono: <Wallet size={20} /> },
    ]} />
  );

  if (subId === 'producto-terminado') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Producto terminado" flush>
          <DataTable keyOf={p => p.sku} filas={productoTerminado} columnas={[
            { titulo: 'SKU', render: p => <b>{p.sku}</b> },
            { titulo: 'Modelo', render: p => p.modelo },
            { titulo: 'Talla/Color', render: p => `${p.talla} / ${p.color}` },
            { titulo: 'Disponible', derecha: true, render: p => fmt(p.cantidadDisponible) },
            { titulo: 'Mínimo', derecha: true, render: p => fmt(p.cantidadMinima) },
            { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{LABEL_SEMAFORO[p.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'movimientos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Movimientos de inventario" flush>
          <DataTable keyOf={m => m.id} filas={[...mock.movimientosInventario].sort((a, b) => b.fecha.localeCompare(a.fecha))} columnas={[
            { titulo: 'Fecha', render: m => m.fecha },
            { titulo: 'Tipo', render: m => <Etiqueta tono={m.tipo === 'Entrada' ? 'ok' : 'pend'}>{m.tipo}</Etiqueta> },
            { titulo: 'Referencia', render: m => m.referencia },
            { titulo: 'Cantidad', derecha: true, render: m => fmt(m.cantidad) },
            { titulo: 'Motivo', render: m => m.motivo },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'disponibilidad-rotacion') {
    const bajaRotacion = productosBajaRotacion();
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Capital comprometido"><p className="insights"><span>Materia prima: <b>{fmtMXNCorto(capital.materiaPrima)}</b> · Producto terminado: <b>{fmtMXNCorto(capital.productoTerminado)}</b></span></p></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Productos de baja rotación" flush>
            <DataTable keyOf={p => p.sku} vacio="Sin productos de baja rotación." filas={bajaRotacion} columnas={[
              { titulo: 'SKU', render: p => <b>{p.sku}</b> },
              { titulo: 'Modelo', render: p => p.modelo },
              { titulo: 'Disponible', derecha: true, render: p => fmt(p.cantidadDisponible) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'alertas-reposicion') {
    const alertas = alertasReposicion();
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Alertas de reposición" flush>
            <DataTable keyOf={a => a.item} vacio="Sin alertas por el momento." filas={alertas} columnas={[
              { titulo: 'Ítem', render: a => <b>{a.item}</b> },
              { titulo: 'Tipo', render: a => a.tipo },
              { titulo: 'Semáforo', render: a => <Etiqueta tono={tonoNivel(a.semaforo)}>{LABEL_SEMAFORO[a.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'compras-criticas') {
    const criticos = materiaPrima.filter(m => m.semaforo !== 'verde');
    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card titulo="Compras y materiales críticos" flush>
            <DataTable keyOf={m => m.material} vacio="Sin materiales críticos." filas={criticos} columnas={[
              { titulo: 'Material', render: m => <b>{m.material}</b> },
              { titulo: 'Disponible', derecha: true, render: m => fmt(m.cantidadDisponible) },
              { titulo: 'Mínimo', derecha: true, render: m => fmt(m.cantidadMinima) },
              { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{LABEL_SEMAFORO[m.semaforo]}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // materias primas (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Materias primas" flush>
          <DataTable keyOf={m => m.material} filas={materiaPrima} columnas={[
            { titulo: 'Material', render: m => <b>{m.material}</b> },
            { titulo: 'Disponible', derecha: true, render: m => fmt(m.cantidadDisponible) },
            { titulo: 'Mínimo', derecha: true, render: m => fmt(m.cantidadMinima) },
            { titulo: 'Semáforo', render: m => <Etiqueta tono={tonoNivel(m.semaforo)}>{LABEL_SEMAFORO[m.semaforo]}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
