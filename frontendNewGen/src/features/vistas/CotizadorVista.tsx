import { useMemo, useState } from 'react';
import { Camera, FileText, PackageSearch, Truck } from 'lucide-react';
import type { EstatusCotizacion, EstatusPedidoSeguimiento } from '../../domain/planeacion/types';
import {
  catalogoVisual,
  costeoPrecio,
  disponibilidadAlternativas,
  identificacionAsistida,
  pedidosSeguimientoConDetalle,
  puedeVerCostos,
  resumenPedidosSeguimiento,
  solicitudesConDetalle,
  verificacionCompatibilidad,
} from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_AUTORIZACION, NIVEL_AUTORIZACION } from '../../domain/planeacion/metricas';
import { avanzarEstatusCotizacion, avanzarEstatusPedido, listaVersiones, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta, Select } from '../../ui/widgets';
import { IdentificacionAsistida } from './IdentificacionAsistida';
import { LineaTiempo } from './compartido/LineaTiempo';
import { Kpis, type VistaProps } from './compartido/util';

const ESTATUS: EstatusCotizacion[] = ['Borrador', 'Enviada', 'Aceptada', 'Rechazada', 'Vencida'];
const ESTATUS_PEDIDO: EstatusPedidoSeguimiento[] = [
  'Cotización',
  'Confirmado',
  'En espera de proveedor',
  'Listo para entrega',
  'Entregado',
  'Facturado',
  'Cancelado',
];
const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');

export function CotizadorVista({ subId, rol, onNavegar }: VistaProps) {
  const o = useOverrides();
  const cotizaciones = costeoPrecio(o);
  const catalogo = catalogoVisual(o);
  const pedidos = pedidosSeguimientoConDetalle(o);
  const resPedidos = resumenPedidosSeguimiento(o);

  const [filtroLinea, setFiltroLinea] = useState('TODAS');
  const [filtroEstatusPed, setFiltroEstatusPed] = useState('TODOS');

  const pedidosFiltrados = useMemo(() => pedidos.filter(p => {
    if (filtroLinea !== 'TODAS' && p.tipoVenta !== filtroLinea) return false;
    if (filtroEstatusPed !== 'TODOS' && p.estatus !== filtroEstatusPed) return false;
    return true;
  }), [pedidos, filtroLinea, filtroEstatusPed]);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Solicitudes en cotización', valor: fmt(solicitudesConDetalle().filter(s => s.estatus === 'En cotización').length), icono: <FileText size={20} /> },
      { etiqueta: 'Pedidos abiertos', valor: fmt(resPedidos.pedidosAbiertos), icono: <Truck size={20} /> },
      { etiqueta: 'Valida inventario', valor: fmt(cotizaciones.filter(c => c.validaInventario).length), icono: <PackageSearch size={20} /> },
      { etiqueta: 'Sin fotografía válida', valor: fmt(identificacionAsistida(o).length), icono: <Camera size={20} /> },
    ]} />
  );

  if (subId === 'seguimiento-pedidos') {
    const filtros = (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <Select value={filtroLinea} onChange={e => setFiltroLinea(e.target.value)} aria-label="Filtrar por línea">
          <option value="TODAS">Todas las líneas (6)</option>
          <option value="Venta de refacciones">Venta de refacciones</option>
          <option value="Venta de llantas">Venta de llantas</option>
          <option value="Prensado de llantas">Prensado de llantas</option>
          <option value="Venta de montacargas">Venta de montacargas</option>
          <option value="Renta">Renta</option>
          <option value="Mantenimiento preventivo">Mantenimiento preventivo</option>
          <option value="Mantenimiento correctivo">Mantenimiento correctivo</option>
        </Select>
        <Select value={filtroEstatusPed} onChange={e => setFiltroEstatusPed(e.target.value)} aria-label="Filtrar por estatus">
          <option value="TODOS">Todos los estatus</option>
          {ESTATUS_PEDIDO.map(e => <option key={e} value={e}>{e}</option>)}
        </Select>
      </div>
    );

    return (
      <>
        <Kpis items={[
          { etiqueta: 'Pedidos abiertos', valor: fmt(resPedidos.pedidosAbiertos), icono: <Truck size={20} /> },
          { etiqueta: 'En espera de proveedor', valor: fmt(resPedidos.enEsperaProveedor) },
          { etiqueta: 'Cotizaciones abiertas', valor: fmt(resPedidos.cotizacionesAbiertas), icono: <FileText size={20} /> },
          { etiqueta: 'Saldo por cobrar', valor: fmtMXNCorto(resPedidos.saldoPorCobrarTotal) },
        ]} />
        <BentoItem size="full">
          <Card titulo="Seguimiento de pedidos y requerimientos (SEGUIMIENTO_PEDIDOS)" derecha={filtros} flush>
            <DataTable keyOf={p => p.id} filas={pedidosFiltrados} columnas={[
              { titulo: 'Pedido', render: p => <><b>{p.folio}</b><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.fechaPedido}</div></> },
              { titulo: 'Cliente / Contacto', render: p => <><b>{p.cliente}</b><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.contacto}</div></> },
              { titulo: 'Línea y SKU', render: p => <><Etiqueta tono="pend">{p.tipoVenta}</Etiqueta><div style={{ fontSize: 11.5, marginTop: 2 }}>{p.productoId} · {p.requerimiento}</div></> },
              { titulo: 'Cant.', derecha: true, render: p => fmt(p.cantidad) },
              { titulo: 'Surtimiento', render: p => <Etiqueta tono={p.surtimientoAuto === 'Surtir de stock' ? 'ok' : 'alerta'}>{p.surtimientoAuto}</Etiqueta> },
              { titulo: 'Total c/IVA', derecha: true, render: p => fmtMXNCorto(p.total) },
              { titulo: 'Saldo', derecha: true, render: p => <b>{fmtMXNCorto(p.saldo)}</b> },
              { titulo: 'Aparta', render: p => <Etiqueta tono={p.apartaStock ? 'pend' : 'ok'}>{p.apartaStock ? 'Sí' : 'No'}</Etiqueta> },
              { titulo: 'Estatus (interactivo)', render: p => (
                <Select
                  value={p.estatus}
                  onChange={e => avanzarEstatusPedido(p.id, e.target.value as EstatusPedidoSeguimiento)}
                  aria-label={`Estatus pedido ${p.folio}`}
                >
                  {ESTATUS_PEDIDO.map(est => <option key={est} value={est}>{est}</option>)}
                </Select>
              ) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'catalogo-visual') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Catálogo visual" flush>
          <DataTable keyOf={p => p.id} filas={catalogo} columnas={[
            { titulo: 'Código', render: p => <b>{p.codigo}</b> },
            { titulo: 'Producto', render: p => p.nombre },
            { titulo: 'Familia', render: p => p.familia },
            { titulo: 'Especificaciones', render: p => p.especificaciones },
            { titulo: 'Fotografía válida', render: p => <Etiqueta tono={p.fotografiaValida ? 'ok' : 'alerta'}>{p.fotografiaValida ? 'Sí' : 'No'}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'identificacion-asistida') {
    const nivel = NIVEL_AUTORIZACION.identificacion_visual;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">La identificación por fotografía no sustituye la validación de compatibilidad por un responsable autorizado. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <IdentificacionAsistida onNavegar={onNavegar} />
        <BentoItem size="full">
          <Card titulo="Productos sin fotografía válida" flush>
            <DataTable keyOf={p => p.id} vacio="Todos los productos tienen fotografía válida." filas={identificacionAsistida(o)} columnas={[
              { titulo: 'Código', render: p => <b>{p.codigo}</b> },
              { titulo: 'Producto', render: p => p.nombre },
              { titulo: 'Categoría', render: p => p.categoria },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'verificacion-compatibilidad') {
    const nivel = NIVEL_AUTORIZACION.compatibilidad_critica;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">La compatibilidad crítica requiere autorización humana. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Verificación técnica de compatibilidad" flush>
            <DataTable keyOf={e => e.id} filas={verificacionCompatibilidad(o)} columnas={[
              { titulo: 'Equipo', render: e => <b>{e.marca} {e.modelo}</b> },
              { titulo: 'Cliente', render: e => e.cliente },
              { titulo: 'Productos compatibles', render: e => e.compatibles.length ? e.compatibles.slice(0, 5).map(p => `${p.codigo} (${p.nombre})`).join(', ') : '—' },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'disponibilidad-alternativas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Disponibilidad y alternativas" flush>
          <DataTable keyOf={p => p.id} filas={disponibilidadAlternativas(o)} columnas={[
            { titulo: 'Producto', render: p => <b>{p.codigo} · {p.nombre}</b> },
            { titulo: 'Disponible', derecha: true, render: p => fmt(p.disponible) },
            { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{p.semaforo}</Etiqueta> },
            { titulo: 'Alternativas disponibles', derecha: true, render: p => fmt(p.alternativas) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'costeo-precio') {
    const nivel = NIVEL_AUTORIZACION.precio_definitivo;
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Precios y totales se calculan con reglas y listas autorizadas, nunca por la IA. Nivel: <Etiqueta tono={tonoNivel(nivel)}>{LABEL_AUTORIZACION[nivel]}</Etiqueta></Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Costeo y precio" flush>
            <DataTable keyOf={c => c.id} filas={cotizaciones} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
              { titulo: 'Total s/IVA', derecha: true, render: c => fmtMXNCorto(c.total) },
              ...(puedeVerCostos(rol) ? [{ titulo: 'Margen previsto', derecha: true, render: (c: (typeof cotizaciones)[number]) => `${c.margenPrevistoPct}%` }] : []),
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'generador-cotizacion') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Generador de cotización — mover de estatus" flush>
          <DataTable keyOf={c => c.id} filas={cotizaciones} columnas={[
            { titulo: 'Cotización', render: c => c.id },
            { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
            { titulo: 'Total s/IVA', derecha: true, render: c => fmtMXNCorto(c.total) },
            { titulo: 'Estatus', render: c => (
              <div className="chips">
                {ESTATUS.map(e => (
                  <button key={e} className={`chip ${c.estatus === e ? 'is-on' : ''}`} onClick={() => avanzarEstatusCotizacion(c.id, e)}>{e}</button>
                ))}
              </div>
            ) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'control-versiones') {
    const versiones = listaVersiones(o).filter(v => v.contratoId?.startsWith('COT'));
    return (
      <>
        {cabecera}
        <BentoItem size="strip"><Aviso tipo="info">Toda cotización que no valida inventario antes de confirmarse queda marcada para revisión antes de convertirse en orden.</Aviso></BentoItem>
        <BentoItem size="full"><Card titulo="Control de versiones y autorizaciones"><LineaTiempo versiones={versiones} /></Card></BentoItem>
        <BentoItem size="full">
          <Card titulo="Cotizaciones sin validar inventario" flush>
            <DataTable keyOf={c => c.id} vacio="Todas las cotizaciones validaron inventario." filas={cotizaciones.filter(c => !c.validaInventario)} columnas={[
              { titulo: 'Cliente', render: c => <b>{c.cliente}</b> },
              { titulo: 'Total s/IVA', derecha: true, render: c => fmtMXNCorto(c.total) },
              { titulo: 'Estatus', render: c => <Etiqueta tono="alerta">{c.estatus}</Etiqueta> },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  // registro de solicitud (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Registro de solicitud" flush>
          <DataTable keyOf={s => s.id} filas={solicitudesConDetalle()} columnas={[
            { titulo: 'Cliente', render: s => <b>{s.cliente}</b> },
            { titulo: 'Tipo de operación', render: s => s.tipoOperacion },
            { titulo: 'Descripción', render: s => s.descripcion },
            { titulo: 'Estatus', render: s => <Etiqueta tono={s.estatus === 'Cerrada' ? 'ok' : 'pend'}>{s.estatus}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
