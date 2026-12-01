import { useState } from 'react';
import { Boxes, Layers, Package, Palette } from 'lucide-react';
import { ventasPorModelo } from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import type { EstadoDesarrolloModelo } from '../../domain/planeacion/types';
import { mock } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarChart, DonutChart } from '../../ui/charts/charts';
import { Card, DataTable, Etiqueta, Select } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const ESTADOS: EstadoDesarrolloModelo[] = ['Concepto', 'Desarrollo', 'Costeo', 'Validado', 'Catálogo', 'Descontinuado'];
const tonoEstado = (e: EstadoDesarrolloModelo) => (e === 'Catálogo' ? 'ok' : e === 'Descontinuado' ? 'alerta' : 'pend');

export function ModelosColeccionesVista({ subId }: VistaProps) {
  const [modeloId, setModeloId] = useState(mock.modelos[0].id);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Modelos', valor: fmt(mock.modelos.length), icono: <Boxes size={20} /> },
      { etiqueta: 'Colecciones', valor: fmt(mock.colecciones.length), icono: <Layers size={20} /> },
      { etiqueta: 'Variantes', valor: fmt(mock.variantes.length), icono: <Palette size={20} /> },
      { etiqueta: 'Materiales', valor: fmt(mock.materiales.length), icono: <Package size={20} /> },
    ]} />
  );

  if (subId === 'ficha-modelo') {
    const modelo = mock.modelos.find(m => m.id === modeloId)!;
    const variantes = mock.variantes.filter(v => v.modeloId === modeloId);
    const coleccion = mock.colecciones.find(c => c.id === modelo.coleccionId);
    const ventas = ventasPorModelo().find(v => v.modelo === modelo.nombre);
    return (
      <>
        <BentoItem size="bar">
          <Card titulo="Modelo" derecha={<Select value={modeloId} onChange={e => setModeloId(e.target.value)} aria-label="Modelo">{mock.modelos.map(m => <option key={m.id} value={m.id}>{m.nombre}</option>)}</Select>}>
            <div className="chips">
              <span className="chip is-on">{modelo.categoria}</span>
              <span className="chip is-on">{coleccion?.nombre ?? '—'}</span>
              <span className="chip is-on">{modelo.estadoDesarrollo}</span>
            </div>
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Costos y precio" flush>
            <DataTable keyOf={k => k} filas={['Material', 'Mano de obra', 'Empaque/logística', 'Precio de venta']} columnas={[
              { titulo: 'Concepto', render: k => <b>{k}</b> },
              { titulo: 'Monto', derecha: true, render: k => fmtMXNCorto(
                k === 'Material' ? modelo.costoMaterial : k === 'Mano de obra' ? modelo.costoManoObra : k === 'Empaque/logística' ? modelo.costoEmpaqueLogistica : modelo.precioVenta,
              ) },
            ]} />
          </Card>
        </BentoItem>
        <BentoItem size="lg">
          <Card titulo="Tallas y colores" flush>
            <DataTable keyOf={v => v.id} vacio="Sin variantes registradas." filas={variantes} columnas={[
              { titulo: 'Talla', render: v => v.talla }, { titulo: 'Color', render: v => v.color }, { titulo: 'SKU', render: v => v.sku },
            ]} />
          </Card>
        </BentoItem>
        {ventas && (
          <BentoItem size="full">
            <Card titulo="Relación con ventas">
              <p className="insights"><span><b>{ventas.unidades}</b> unidades vendidas, ingreso neto {fmtMXNCorto(ventas.ingreso)}.</span></p>
            </Card>
          </BentoItem>
        )}
      </>
    );
  }

  if (subId === 'tallas-colores') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Tallas y colores por modelo" flush>
          <DataTable keyOf={v => v.id} filas={mock.variantes} columnas={[
            { titulo: 'Modelo', render: v => <b>{mock.modelos.find(m => m.id === v.modeloId)?.nombre ?? v.modeloId}</b> },
            { titulo: 'Talla', render: v => v.talla },
            { titulo: 'Color', render: v => v.color },
            { titulo: 'SKU', render: v => v.sku },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'materiales') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Materiales" flush>
          <DataTable keyOf={m => m.id} filas={mock.materiales} columnas={[
            { titulo: 'Material', render: m => <b>{m.nombre}</b> },
            { titulo: 'Tipo', render: m => m.tipo },
            { titulo: 'Unidad', render: m => m.unidad },
            { titulo: 'Costo unitario', derecha: true, render: m => fmtMXNCorto(m.costoUnitario) },
            { titulo: 'Proveedor', render: m => mock.proveedores.find(p => p.id === m.proveedorId)?.nombre ?? '—' },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'estado-desarrollo') {
    const porEstado = ESTADOS.map(e => ({ estado: e, cantidad: mock.modelos.filter(m => m.estadoDesarrollo === e).length })).filter(e => e.cantidad > 0);
    return (
      <>
        {cabecera}
        <BentoItem size="lg"><Card titulo="Modelos por estado de desarrollo"><DonutChart datos={porEstado.map(e => ({ nombre: e.estado, valor: e.cantidad }))} formato={v => `${v}`} /></Card></BentoItem>
        <BentoItem size="lg">
          <Card titulo="Modelos" flush>
            <DataTable keyOf={m => m.id} filas={mock.modelos} columnas={[
              { titulo: 'Modelo', render: m => <b>{m.nombre}</b> },
              { titulo: 'Estado', render: m => <Etiqueta tono={tonoEstado(m.estadoDesarrollo)}>{m.estadoDesarrollo}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'relacion-ventas') {
    const ventas = ventasPorModelo();
    return (
      <>
        {cabecera}
        <BentoItem size="full"><Card titulo="Unidades vendidas por modelo"><BarChart data={ventas.map(v => ({ label: v.modelo, valores: [v.unidades] }))} formato={v => `${v}`} /></Card></BentoItem>
      </>
    );
  }

  // catálogos (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Catálogos" flush>
          <DataTable keyOf={m => m.id} filas={mock.modelos} columnas={[
            { titulo: 'Modelo', render: m => <b>{m.nombre}</b> },
            { titulo: 'Categoría', render: m => m.categoria },
            { titulo: 'Colección', render: m => mock.colecciones.find(c => c.id === m.coleccionId)?.nombre ?? '—' },
            { titulo: 'Estado', render: m => <Etiqueta tono={tonoEstado(m.estadoDesarrollo)}>{m.estadoDesarrollo}</Etiqueta> },
            { titulo: 'Precio', derecha: true, render: m => m.precioVenta ? fmtMXNCorto(m.precioVenta) : '—' },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
