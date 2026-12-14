import { useMemo, useState } from 'react';
import { AlertTriangle, Boxes, ClipboardCheck, History, PackageSearch, Printer } from 'lucide-react';
import {
  alertasInventario,
  catalogoProductos,
  existenciasConSemaforo,
  faltantes,
  historialCronologicoPieza,
  movimientosConDetalle,
  productosComprometidos,
  puedeVerCostos,
  recomendacionesReposicion,
  rotacionYValorInventario,
  valorInventarioPorFamilia,
} from '../../application/planeacion/consultas';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { LABEL_SEMAFORO } from '../../domain/planeacion/metricas';
import { mock, registrarValeAlmacen, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { BarList } from '../../ui/charts/charts';
import { Aviso, Card, DataTable, Etiqueta, Select, useToast } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const tonoNivel = (n: 'verde' | 'amarillo' | 'rojo') => (n === 'verde' ? 'ok' : n === 'amarillo' ? 'pend' : 'alerta');
const tonoExcel = (e: string) => (e === 'OK' ? 'ok' : e === 'REORDENAR' ? 'pend' : 'alerta');

export function InventariosVista({ subId, rol }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const verCostos = puedeVerCostos(rol);

  const productos = catalogoProductos(o);
  const existencias = existenciasConSemaforo(o);
  const movimientos = movimientosConDetalle(o);
  const faltanteList = faltantes(o);
  const comprometidosList = productosComprometidos(o);

  const [filtroPrefijo, setFiltroPrefijo] = useState('TODOS');
  const [filtroZona, setFiltroZona] = useState('TODAS');
  const [busqueda, setBusqueda] = useState('');

  // Estado para Vale de entrada / salida
  const [valeTipo, setValeTipo] = useState<'Salida' | 'Entrada'>('Salida');
  const [valeSku, setValeSku] = useState(productos[0]?.id ?? 'FIL-0001');
  const [valeCant, setValeCant] = useState(1);
  const [valeRef, setValeRef] = useState('OT-2026-04');
  const [valeContra, setValeContra] = useState('Taller Celaya');
  const [valeRecibe, setValeRecibe] = useState('Raúl Salazar');
  const [valeNotas, setValeNotas] = useState('');
  const [valePreviewId, setValePreviewId] = useState<string | null>(null);

  // Estado para Historial por pieza
  const [piezaId, setPiezaId] = useState(productos[0]?.id ?? 'FIL-0001');

  const zonasUnicas = useMemo(
    () => Array.from(new Set(productos.map(p => p.ubicacion))).sort(),
    [productos],
  );

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return existencias.filter(p => {
      if (filtroPrefijo !== 'TODOS' && p.prefijo !== filtroPrefijo) return false;
      if (filtroZona !== 'TODAS' && p.ubicacion !== filtroZona) return false;
      if (q && !`${p.codigo} ${p.nombre} ${p.referenciaParte} ${p.aplicacionTecnica}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [existencias, filtroPrefijo, filtroZona, busqueda]);

  const barraFiltros = (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
      <Select value={filtroPrefijo} onChange={e => setFiltroPrefijo(e.target.value)} aria-label="Filtrar por familia">
        <option value="TODOS">Todas las familias (13)</option>
        {mock.parametros.familiasPrefijo.map(f => (
          <option key={f.prefijo} value={f.prefijo}>{f.prefijo} · {f.categoria}</option>
        ))}
      </Select>
      <Select value={filtroZona} onChange={e => setFiltroZona(e.target.value)} aria-label="Filtrar por zona">
        <option value="TODAS">Todas las zonas</option>
        {zonasUnicas.map(z => <option key={z} value={z}>{z}</option>)}
      </Select>
      <input
        type="search"
        className="sel"
        style={{ minWidth: 200 }}
        placeholder="Buscar código, parte o equipo…"
        value={busqueda}
        onChange={e => setBusqueda(e.target.value)}
      />
    </div>
  );

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'SKUs activos (13 familias)', valor: fmt(productos.filter(p => p.activo).length), icono: <Boxes size={20} /> },
      { etiqueta: 'Apartado en pedidos', valor: fmt(comprometidosList.reduce((s, c) => s + c.cantidad, 0)) },
      { etiqueta: 'En reorden / sin stock', valor: fmt(faltanteList.length), icono: <AlertTriangle size={20} /> },
      { etiqueta: 'Sin fotografía válida', valor: fmt(existencias.filter(p => !p.fotografiaValida).length), icono: <PackageSearch size={20} /> },
    ]} />
  );

  if (subId === 'existencias') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Existencias (Inicial + Entradas − Salidas − Apartado = Disponible)" derecha={barraFiltros} flush>
          <DataTable keyOf={p => p.id} filas={filtrados} columnas={[
            { titulo: 'Código', render: p => <b>{p.codigo}</b> },
            { titulo: 'Producto', render: p => <>{p.nombre} <small style={{ color: 'var(--text-muted)' }}>({p.ubicacion})</small></> },
            { titulo: 'Inicial', derecha: true, render: p => fmt(p.existenciaInicial) },
            { titulo: 'Entradas', derecha: true, render: p => fmt(p.entradas) },
            { titulo: 'Salidas', derecha: true, render: p => fmt(p.salidas) },
            { titulo: 'Actual', derecha: true, render: p => <b>{fmt(p.stock)}</b> },
            { titulo: 'Apartado', derecha: true, render: p => fmt(p.apartadoPedidos) },
            { titulo: 'Disponible', derecha: true, render: p => <b>{fmt(p.disponible)}</b> },
            { titulo: 'Mín.', derecha: true, render: p => fmt(p.stockMinimo) },
            { titulo: 'Estatus', render: p => <Etiqueta tono={tonoExcel(p.estatusExcel)}>{p.estatusExcel}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'vale-almacen') {
    const valeActual = movimientos.find(m => m.id === valePreviewId) ?? movimientos[0];
    const prodVale = productos.find(p => p.id === (valeActual?.productoId ?? valeSku));

    const emitirVale = (e: React.FormEvent) => {
      e.preventDefault();
      if (valeCant <= 0) return;
      const nuevo = registrarValeAlmacen({
        productoId: valeSku,
        tipoMovimiento: valeTipo,
        cantidad: valeCant,
        referencia: valeRef,
        contraparte: valeContra,
        recibidoPor: valeRecibe,
        notas: valeNotas,
      });
      setValePreviewId(nuevo.id);
      setValeNotas('');
      toast({ titulo: `${nuevo.folioVale} registrado`, msg: `${valeTipo} de ${valeCant} × ${valeSku} aplicada al inventario.` });
    };

    return (
      <>
        {cabecera}
        <BentoItem size="lg">
          <Card titulo="Emitir vale de entrada / salida">
            <form onSubmit={emitirVale} className="form-grid">
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <span>Tipo de movimiento</span>
                <Select value={valeTipo} onChange={e => setValeTipo(e.target.value as 'Entrada' | 'Salida')}>
                  <option value="Salida">Salida de almacén</option>
                  <option value="Entrada">Entrada a almacén</option>
                </Select>
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <span>Producto (SKU)</span>
                <Select value={valeSku} onChange={e => setValeSku(e.target.value)}>
                  {productos.filter(p => p.activo).map(p => (
                    <option key={p.id} value={p.id}>{p.codigo} · {p.nombre} (Disp: {p.disponible})</option>
                  ))}
                </Select>
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <span>Cantidad</span>
                <input type="number" min={1} max={100} className="sel" value={valeCant} onChange={e => setValeCant(Number(e.target.value) || 1)} />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <span>Referencia (Pedido / OT / Factura)</span>
                <input type="text" className="sel" value={valeRef} onChange={e => setValeRef(e.target.value)} />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <span>Proveedor / Cliente</span>
                <input type="text" className="sel" value={valeContra} onChange={e => setValeContra(e.target.value)} />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <span>Recibido por</span>
                <input type="text" className="sel" value={valeRecibe} onChange={e => setValeRecibe(e.target.value)} />
              </label>
              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 }}>
                <button type="submit" className="btn btn--solido"><ClipboardCheck size={15} /> Emitir vale y actualizar inventario</button>
              </div>
            </form>
          </Card>
        </BentoItem>

        <BentoItem size="lg">
          <Card
            titulo="Formato oficial · Vale de Entrada / Salida"
            derecha={<button type="button" className="btn btn--borde" onClick={() => window.print()}><Printer size={14} /> Imprimir vale</button>}
          >
            {valeActual ? (
              <div style={{ border: '1px dashed var(--border)', borderRadius: 12, padding: 14, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
                  <div>
                    <strong>GID INDUSTRIES · MONTACARGAS STORE</strong>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>VALE DE ENTRADA / SALIDA DE MATERIAL</div>
                  </div>
                  <Etiqueta tono={valeActual.tipoMovimiento === 'Entrada' ? 'ok' : 'pend'}>{valeActual.folioVale}</Etiqueta>
                </div>
                <div className="stats">
                  <div className="stat"><span>Fecha</span><strong>{valeActual.fecha}</strong></div>
                  <div className="stat"><span>Movimiento</span><strong>{valeActual.tipoMovimiento}</strong></div>
                  <div className="stat"><span>Cantidad</span><strong>{fmt(valeActual.cantidad)} {prodVale?.unidad ?? 'PZA'}</strong></div>
                  <div className="stat"><span>Exist. resultante</span><strong>{fmt(valeActual.existenciaResultante)}</strong></div>
                </div>
                <div><b>Material:</b> {valeActual.productoId} — {valeActual.producto} ({prodVale?.ubicacion ?? 'Almacén'})</div>
                <div><b>Referencia:</b> {valeActual.referencia} · <b>Contraparte:</b> {valeActual.contraparte}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, color: 'var(--text-muted)', fontSize: 12 }}>
                  <span>Entregó: <b>{valeActual.entregadoPor}</b></span>
                  <span>Recibió: <b>{valeActual.recibidoPor}</b></span>
                </div>
              </div>
            ) : <Aviso tipo="info">Sin vales registrados.</Aviso>}
          </Card>
        </BentoItem>

        <BentoItem size="full">
          <Card titulo="Últimos vales registrados (clic en fila para previsualizar)" flush>
            <DataTable keyOf={m => m.id} filas={movimientos.slice(0, 15)} columnas={[
              { titulo: 'Folio', render: m => <button type="button" className="chip" onClick={() => setValePreviewId(m.id)}>{m.folioVale}</button> },
              { titulo: 'Fecha', render: m => m.fecha },
              { titulo: 'Tipo', render: m => <Etiqueta tono={m.tipoMovimiento === 'Entrada' ? 'ok' : 'pend'}>{m.tipoMovimiento}</Etiqueta> },
              { titulo: 'Código', render: m => <b>{m.productoId}</b> },
              { titulo: 'Producto', render: m => m.producto },
              { titulo: 'Cant.', derecha: true, render: m => fmt(m.cantidad) },
              { titulo: 'Referencia', render: m => m.referencia },
              { titulo: 'Recibió', render: m => m.recibidoPor },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'trazabilidad-pieza') {
    const prod = productos.find(p => p.id === piezaId) ?? productos[0];
    const eventos = prod ? historialCronologicoPieza(prod.id, o) : [];

    return (
      <>
        {cabecera}
        <BentoItem size="full">
          <Card
            titulo="Historial cronológico por pieza (Kárdex + Pedidos + Cotizaciones)"
            derecha={
              <Select value={piezaId} onChange={e => setPiezaId(e.target.value)} aria-label="Seleccionar pieza">
                {productos.map(p => <option key={p.id} value={p.id}>{p.codigo} · {p.nombre}</option>)}
              </Select>
            }
          >
            {prod && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="stats">
                  <div className="stat"><span>Código / Zona</span><strong>{prod.codigo} · {prod.ubicacion}</strong></div>
                  <div className="stat"><span>Existencia actual</span><strong>{fmt(prod.stock)} {prod.unidad}</strong></div>
                  <div className="stat"><span>Apartado pedidos</span><strong>{fmt(prod.apartadoPedidos)}</strong></div>
                  <div className="stat"><span>Disponible real</span><strong>{fmt(prod.disponible)}</strong></div>
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  <b>Familia:</b> {prod.familia} · <b>Ref. equivalente:</b> {prod.referenciaParte} · <b>Aplicación:</b> {prod.aplicacionTecnica}
                </div>
                {eventos.length > 0 ? (
                  <ol className="timeline">
                    {eventos.map(ev => (
                      <li key={ev.id}>
                        <span className="timeline__av"><History size={14} /></span>
                        <div>
                          <div className="timeline__top">
                            <b>{ev.titulo}</b>
                            <small>{ev.fecha} · {ev.tipo}</small>
                            <Etiqueta tono={ev.tono}>{ev.estado}</Etiqueta>
                          </div>
                          <p>{ev.detalle} · <i>Responsable: {ev.actor}</i></p>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : <Aviso tipo="info">Sin movimientos o pedidos registrados aún para {prod.codigo}.</Aviso>}
              </div>
            )}
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'comprometidos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Productos apartados en pedidos activos" flush>
          <DataTable keyOf={m => m.id} vacio="Sin productos apartados." filas={comprometidosList} columnas={[
            { titulo: 'Pedido', render: m => <b>{m.ordenId}</b> },
            { titulo: 'Producto', render: m => m.producto },
            { titulo: 'Estatus', render: m => <Etiqueta tono="pend">{m.estatus}</Etiqueta> },
            { titulo: 'Cantidad', derecha: true, render: m => fmt(m.cantidad) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'faltantes') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Faltantes y puntos de reorden" flush>
          <DataTable keyOf={p => p.id} vacio="Sin faltantes." filas={faltanteList} columnas={[
            { titulo: 'Código', render: p => <b>{p.codigo}</b> },
            { titulo: 'Producto', render: p => p.nombre },
            { titulo: 'Ubicación', render: p => p.ubicacion },
            { titulo: 'Disponible', derecha: true, render: p => fmt(p.disponible) },
            { titulo: 'Mínimo', derecha: true, render: p => fmt(p.stockMinimo) },
            { titulo: 'Estatus', render: p => <Etiqueta tono={tonoExcel(p.estatusExcel)}>{p.estatusExcel}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'movimientos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Movimientos de almacén (Kárdex)" flush>
          <DataTable keyOf={m => m.id} filas={movimientos} columnas={[
            { titulo: 'Folio', render: m => <b>{m.folioVale}</b> },
            { titulo: 'Producto', render: m => m.producto },
            { titulo: 'Tipo', render: m => <Etiqueta tono={m.tipoMovimiento === 'Entrada' ? 'ok' : 'pend'}>{m.tipoMovimiento}</Etiqueta> },
            { titulo: 'Cant.', derecha: true, render: m => fmt(m.cantidad) },
            { titulo: 'Referencia', render: m => m.referencia },
            { titulo: 'Fecha', render: m => m.fecha },
            { titulo: 'Responsable', render: m => m.responsable },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'reposicion') {
    const recomendaciones = recomendacionesReposicion(o);
    return (
      <>
        {cabecera}
        <BentoItem size="strip">
          <Aviso tipo="alerta">Las cantidades sugeridas son un borrador: requieren validación antes de convertirse en una orden de compra.</Aviso>
        </BentoItem>
        <BentoItem size="full">
          <Card titulo="Reposición sugerida" flush>
            <DataTable keyOf={r => r.producto} vacio="Sin reposición sugerida por el momento." filas={recomendaciones} columnas={[
              { titulo: 'Producto', render: r => <b>{r.producto}</b> },
              { titulo: 'Disponible', derecha: true, render: r => fmt(r.stock) },
              { titulo: 'Mínimo', derecha: true, render: r => fmt(r.minimo) },
              { titulo: 'Cantidad sugerida', derecha: true, render: r => fmt(r.cantidadSugerida) },
            ]} />
          </Card>
        </BentoItem>
      </>
    );
  }

  if (subId === 'alertas') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Alertas de inventario" flush>
          <DataTable keyOf={p => p.id} vacio="Sin alertas de inventario." filas={alertasInventario(o)} columnas={[
            { titulo: 'Código', render: p => <b>{p.codigo}</b> },
            { titulo: 'Producto', render: p => p.nombre },
            { titulo: 'Disponible', derecha: true, render: p => fmt(p.disponible) },
            { titulo: 'Semáforo', render: p => <Etiqueta tono={tonoNivel(p.semaforo)}>{LABEL_SEMAFORO[p.semaforo]}</Etiqueta> },
            { titulo: 'Fotografía válida', render: p => <Etiqueta tono={p.fotografiaValida ? 'ok' : 'alerta'}>{p.fotografiaValida ? 'Sí' : 'No'}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'rotacion-valor') {
    const { valorTotal, valorVentaLista, rotacion, diasInventario } = rotacionYValorInventario(o);
    const porFamilia = valorInventarioPorFamilia(o).sort((a, b) => b.valorCosto - a.valorCosto);
    return (
      <>
        <Kpis items={[
          { etiqueta: verCostos ? 'Valor inventario (costo)' : 'Valor lista (s/IVA)', valor: fmtMXNCorto(verCostos ? valorTotal : valorVentaLista), icono: <Boxes size={20} /> },
          { etiqueta: 'Valor venta s/IVA', valor: fmtMXNCorto(valorVentaLista) },
          { etiqueta: 'Rotación anual est.', valor: rotacion.toFixed(2) },
          { etiqueta: 'Días de inventario', valor: fmt(Math.round(diasInventario)) },
        ]} />
        <BentoItem size="full">
          <Card titulo="Valor de inventario por familia (13 prefijos PREFIJO-####)">
            <BarList
              items={porFamilia.map(f => ({
                label: `${f.prefijo} · ${f.familia.split('(')[0].trim()}`,
                valor: f.valorCosto,
                texto: `${fmtMXNCorto(f.valorCosto)} (${f.unidades} u.)`,
              }))}
              formato={fmtMXNCorto}
            />
          </Card>
        </BentoItem>
      </>
    );
  }

  // catálogo de productos (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Catálogo de productos (Base Excel Homologada)" derecha={barraFiltros} flush>
          <DataTable keyOf={p => p.id} filas={filtrados} columnas={[
            { titulo: 'Código', render: p => <b>{p.codigo}</b> },
            { titulo: 'Familia', render: p => <Etiqueta tono="pend">{p.prefijo}</Etiqueta> },
            { titulo: 'Producto y aplicación', render: p => <><b>{p.nombre}</b><div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{p.aplicacionTecnica}</div></> },
            { titulo: 'Zona', render: p => p.ubicacion },
            { titulo: 'Disp.', derecha: true, render: p => <b>{fmt(p.disponible)}</b> },
            ...(verCostos ? [{ titulo: 'Costo s/IVA', derecha: true, render: (p: typeof filtrados[number]) => fmtMXNCorto(p.costoUnitario) }] : []),
            { titulo: 'Precio s/IVA', derecha: true, render: p => fmtMXNCorto(p.precio) },
            { titulo: 'Estatus', render: p => <Etiqueta tono={tonoExcel(p.estatusExcel)}>{p.estatusExcel}</Etiqueta> },
          ]} />
        </Card>
      </BentoItem>
    </>
  );
}
