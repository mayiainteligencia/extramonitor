import { useMemo, useState } from 'react';
import { Database, Download, FileSpreadsheet, RotateCcw, ShieldAlert, ShieldCheck, Upload } from 'lucide-react';
import {
  calidadDatos,
  catalogosDatosMaestros,
  catalogoProductos,
  fuentesDatos,
  hojasExcelHomologadas,
  movimientosConDetalle,
  pedidosSeguimientoConDetalle,
} from '../../application/planeacion/consultas';
import { hojasExportacion } from '../../application/planeacion/exportarExcel';
import { fmt, fmtMXNCorto } from '../../domain/comun/formato';
import { NOMBRE_ROL, ROLES } from '../../domain/auth/types';
import { SECCIONES_POR_ROL } from '../../domain/navegacion/secciones';
import type { PrefijoSKU, Producto } from '../../domain/planeacion/types';
import { importarProductosDemo, mock, resetearDatos, useOverrides } from '../../infrastructure/planeacion/store';
import { BentoItem } from '../../ui/layouts/BentoGrid';
import { Aviso, Card, DataTable, Etiqueta, useToast } from '../../ui/widgets';
import { Kpis, type VistaProps } from './compartido/util';

const safeCsvCell = (v: unknown) => {
  const s = String(v ?? '').replace(/"/g, '""');
  const guarded = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${guarded}"`;
};

function descargarCsv(nombre: string, headers: string[], rows: unknown[][]) {
  const bom = '\uFEFF';
  const body = [headers.map(safeCsvCell).join(','), ...rows.map(r => r.map(safeCsvCell).join(','))].join('\n');
  const blob = new Blob([bom + body], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

async function descargarCopiaExcel() {
  // La librería se carga solo al descargar, para no engordar la carga inicial.
  const { default: writeExcelFile } = await import('write-excel-file/browser');
  const hoy = new Date().toLocaleDateString('sv-SE');
  await writeExcelFile(hojasExportacion()).toFile(`gid_muestra_sistema_${hoy}.xlsx`);
}

const EJEMPLO_CSV = `FIL-0099,FIL,Filtro hidráulico alta presión demo,Zona 1,8,2,310
GAS-0099,GAS,Regulador compacto LP demo,Zona 0,4,2,1250
LLA-0099,LLA,Llanta sólida 6.00-9 demo,Zona 5,6,2,2150`;

export function DatosIntegracionVista({ subId }: VistaProps) {
  const o = useOverrides();
  const toast = useToast();
  const fuentes = fuentesDatos();
  const calidad = calidadDatos(o);
  const hojas = hojasExcelHomologadas(o);
  const [csvTexto, setCsvTexto] = useState(EJEMPLO_CSV);

  const previewFilas = useMemo(() => {
    return csvTexto
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean)
      .map(linea => {
        const [codigo, pref, nombre, ubicacion, stockStr, minStr, costoStr] = linea.split(',').map(x => x.trim());
        const stock = Math.max(0, Number(stockStr) || 0);
        const stockMinimo = Math.max(1, Number(minStr) || 1);
        const costoUnitario = Math.max(1, Number(costoStr) || 100);
        const precio = Math.round(costoUnitario * 1.32 * 100) / 100;
        const prefijo = (pref || 'GEN') as PrefijoSKU;
        const fam = mock.parametros.familiasPrefijo.find(f => f.prefijo === prefijo)?.categoria ?? 'Consumibles y uso general';
        const prod: Producto = {
          id: codigo || `GEN-${Date.now()}`,
          codigo: codigo || `GEN-${Date.now()}`,
          prefijo,
          familia: fam,
          nombre: nombre || 'Refacción importada',
          categoria: prefijo === 'LLA' ? 'Llanta' : prefijo === 'MON' ? 'Equipo' : 'Refacción',
          referenciaParte: `MP-${codigo || 'DEMO'}`,
          aplicacionTecnica: 'Carga rápida desde Excel',
          especificaciones: 'Importado desde plantilla CSV/Excel',
          ubicacion: ubicacion || 'Zona 1',
          unidad: 'PZA',
          existenciaInicial: stock,
          entradas: 0,
          salidas: 0,
          stock,
          apartadoPedidos: 0,
          disponible: stock,
          stockMinimo,
          estatusExcel: stock === 0 ? 'SIN EXISTENCIA' : stock <= stockMinimo ? 'REORDENAR' : 'OK',
          costoUnitario,
          costoUsd: null,
          precio,
          precioConIva: Math.round(precio * 1.16 * 100) / 100,
          valorInventarioCosto: Math.round(stock * costoUnitario * 100) / 100,
          fotografiaValida: true,
          activo: true,
          origen: 'importado',
        };
        return prod;
      });
  }, [csvTexto]);

  const cabecera = (
    <Kpis items={[
      { etiqueta: 'Hojas Excel homologadas', valor: fmt(hojas.length), icono: <FileSpreadsheet size={20} /> },
      { etiqueta: 'Catálogos maestros', valor: fmt(catalogosDatosMaestros(o).length), icono: <Database size={20} /> },
      { etiqueta: 'Discrepancias detectadas', valor: fmt(calidad.duplicados.length + calidad.sinFotografiaValida.length), icono: <ShieldAlert size={20} /> },
      { etiqueta: 'Roles con acceso', valor: fmt(ROLES.length), icono: <ShieldCheck size={20} /> },
    ]} />
  );

  if (subId === 'catalogos-datos-maestros') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Catálogos y datos maestros" flush>
          <DataTable keyOf={c => c.nombre} filas={catalogosDatosMaestros(o)} columnas={[
            { titulo: 'Catálogo', render: c => <b>{c.nombre}</b> },
            { titulo: 'Registros', derecha: true, render: c => fmt(c.registros) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'calidad-datos') return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="alerta">Identificadores únicos, catálogos, fotografías válidas, productos activos, precios autorizados y registros completos se muestran como alertas, sin resolverlos automáticamente.</Aviso>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Productos sin fotografía válida" flush>
          <DataTable keyOf={p => p.id} vacio="Todos los productos tienen fotografía válida." filas={calidad.sinFotografiaValida} columnas={[
            { titulo: 'Código', render: p => <b>{p.codigo}</b> },
            { titulo: 'Producto', render: p => p.nombre },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="lg">
        <Card titulo="Clientes duplicados entre fuentes" flush>
          <DataTable keyOf={d => d.nombre} vacio="Sin duplicados detectados por el momento." filas={calidad.duplicados} columnas={[
            { titulo: 'Cliente', render: d => <b>{d.nombre}</b> },
            { titulo: 'Veces encontrado', derecha: true, render: d => fmt(d.veces) },
          ]} />
        </Card>
      </BentoItem>
      <BentoItem size="full">
        <Card titulo="Productos inactivos en catálogo" flush>
          <DataTable keyOf={p => p.id} vacio="Sin productos inactivos." filas={calidad.productosInactivos} columnas={[
            { titulo: 'Código', render: p => <b>{p.codigo}</b> },
            { titulo: 'Producto', render: p => p.nombre },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  if (subId === 'seguridad-accesos') return (
    <>
      {cabecera}
      <BentoItem size="full">
        <Card titulo="Seguridad y accesos por rol" flush>
          <DataTable keyOf={r => r} filas={ROLES} columnas={[
            { titulo: 'Rol', render: r => <b>{NOMBRE_ROL[r]}</b> },
            { titulo: 'Secciones visibles', derecha: true, render: r => fmt(SECCIONES_POR_ROL[r].length) },
          ]} />
        </Card>
      </BentoItem>
    </>
  );

  // fuentes (por defecto)
  return (
    <>
      {cabecera}
      <BentoItem size="strip">
        <Aviso tipo="info">
          <strong>Proyecto Muestra Homologado con Base Excel:</strong> todas las cifras comerciales, costos, existencias, proveedores y clientes han sido anonimizados y sintetizados para demostración segura ante terceros. Parámetros activos: Margen <b>{mock.parametros.margenVentaPct}%</b> · IVA <b>{mock.parametros.ivaPct}%</b> · TC <b>${mock.parametros.tipoCambioUsd.toFixed(2)} MXN/USD</b>.
        </Aviso>
      </BentoItem>

      <BentoItem size="full">
        <Card
          titulo="Hojas homologadas del libro Excel (GID_INDUSTRIES_Base_Muestra_Anonimizada.xlsx)"
          derecha={
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="btn btn--solido"
                onClick={() => descargarCopiaExcel().catch(() => toast({ titulo: 'No se pudo generar el Excel', msg: 'Intenta de nuevo.' }))}
              >
                <Download size={14} /> Descargar copia del sistema (.xlsx)
              </button>
              <a className="btn btn--borde" href="/GID_INDUSTRIES_Base_Muestra_Anonimizada.xlsx" download>
                <FileSpreadsheet size={14} /> Descargar Base Excel Muestra (.xlsx)
              </a>
              <button
                type="button"
                className="btn btn--borde"
                onClick={() => descargarCsv(
                  'gid_catalogo_muestra.csv',
                  ['Código', 'Familia', 'Producto', 'Zona', 'Disponible', 'Costo', 'Precio s/IVA', 'Estatus'],
                  catalogoProductos(o).map(p => [p.codigo, p.prefijo, p.nombre, p.ubicacion, p.disponible, p.costoUnitario, p.precio, p.estatusExcel]),
                )}
              >
                <Download size={14} /> Catálogo CSV
              </button>
              <button
                type="button"
                className="btn btn--borde"
                onClick={() => descargarCsv(
                  'gid_pedidos_muestra.csv',
                  ['Pedido', 'Fecha', 'Cliente', 'Línea', 'SKU', 'Cantidad', 'Total', 'Anticipo', 'Saldo', 'Estatus'],
                  pedidosSeguimientoConDetalle(o).map(p => [p.folio, p.fechaPedido, p.cliente, p.tipoVenta, p.productoId, p.cantidad, p.total, p.anticipo, p.saldo, p.estatus]),
                )}
              >
                <Download size={14} /> Pedidos CSV
              </button>
              <button
                type="button"
                className="btn btn--borde"
                onClick={() => descargarCsv(
                  'gid_kardex_muestra.csv',
                  ['Folio Vale', 'Fecha', 'Tipo', 'SKU', 'Cantidad', 'Referencia', 'Contraparte', 'Responsable'],
                  movimientosConDetalle(o).map(m => [m.folioVale, m.fecha, m.tipoMovimiento, m.productoId, m.cantidad, m.referencia, m.contraparte, m.responsable]),
                )}
              >
                <Download size={14} /> Kárdex CSV
              </button>
              <button
                type="button"
                className="btn btn--borde"
                onClick={() => { resetearDatos(); toast({ titulo: 'Datos muestra restablecidos', msg: 'Se restauró el estado inicial del Proyecto Muestra.' }); }}
              >
                <RotateCcw size={14} /> Restablecer demo
              </button>
            </div>
          }
          flush
        >
          <DataTable keyOf={h => h.hoja} filas={hojas} columnas={[
            { titulo: 'Hoja Excel', render: h => <b>{h.hoja}</b> },
            { titulo: 'Contenido homologado', render: h => h.descripcion },
            { titulo: 'Registros', derecha: true, render: h => fmt(h.registros) },
          ]} />
        </Card>
      </BentoItem>

      <BentoItem size="lg">
        <Card titulo="Carga rápida desde Excel (CSV con vista previa)">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <small style={{ color: 'var(--text-muted)' }}>Formato: <code>CÓDIGO,PREFIJO,DESCRIPCIÓN,ZONA,EXISTENCIA,MÍNIMO,COSTO</code></small>
            <textarea
              className="sel"
              style={{ borderRadius: 12, padding: 10, height: 92, fontFamily: 'monospace', fontSize: 12 }}
              value={csvTexto}
              onChange={e => setCsvTexto(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn--solido"
                onClick={() => {
                  importarProductosDemo(previewFilas);
                  toast({ titulo: 'Importación aplicada', msg: `Se agregaron/actualizaron ${previewFilas.length} productos en el catálogo.` });
                }}
              >
                <Upload size={14} /> Importar {previewFilas.length} filas al catálogo
              </button>
            </div>
          </div>
        </Card>
      </BentoItem>

      <BentoItem size="lg">
        <Card titulo="Fuentes y vista previa de importación" flush>
          <DataTable keyOf={p => p.codigo} filas={previewFilas} columnas={[
            { titulo: 'Código', render: p => <b>{p.codigo}</b> },
            { titulo: 'Producto', render: p => p.nombre },
            { titulo: 'Disp.', derecha: true, render: p => fmt(p.disponible) },
            { titulo: 'Precio s/IVA', derecha: true, render: p => fmtMXNCorto(p.precio) },
          ]} />
          <div style={{ padding: '10px 14px', borderTop: '1px solid var(--border)', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {fuentes.map(f => <Etiqueta key={f.nombre} tono={f.estado.startsWith('Conectada') ? 'ok' : 'pend'}>{f.nombre}: {f.estado}</Etiqueta>)}
          </div>
        </Card>
      </BentoItem>
    </>
  );
}
