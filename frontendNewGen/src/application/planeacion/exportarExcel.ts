// Arma el libro Excel con el estado actual del sistema (datos base + cambios del usuario),
// con las mismas hojas y columnas de la base de muestra.
import { getOverridesSnapshot, mock, type OverridesState } from '../../infrastructure/planeacion/store';
import { catalogoProductos, movimientosConDetalle, pedidosSeguimientoConDetalle } from './consultas';

type Celda = string | number | null | { value: number; type: NumberConstructor; format: string };
type Encabezado = { value: string; fontWeight: 'bold' };
export interface Hoja {
  sheet: string;
  data: (Celda | Encabezado)[][];
  columns: { width: number }[];
  stickyRowsCount: number;
}

const dinero = (value: number): Celda => ({ value, type: Number, format: '#,##0.00' });
const siNo = (v: boolean) => (v ? 'Sí' : 'No');

function hoja(sheet: string, titulos: string[], filas: Celda[][]): Hoja {
  return {
    sheet,
    data: [titulos.map(value => ({ value, fontWeight: 'bold' as const })), ...filas],
    columns: titulos.map(t => ({ width: Math.max(14, t.length + 2) })),
    stickyRowsCount: 1,
  };
}

export function hojasExportacion(o: OverridesState = getOverridesSnapshot()): Hoja[] {
  const productos = catalogoProductos(o);
  const existencia = new Map(productos.map(p => [p.id, p.stock]));
  const { tarifarioRenta: renta, tarifarioPrensado: prensado, parametros } = mock;

  const tarifas: Celda[][] = Array.from({ length: Math.max(renta.length, prensado.length) }, (_, i) => {
    const r = renta[i];
    const p = prensado[i];
    return [
      ...(r ? [r.modelo, r.capacidadLb, r.combustible, dinero(r.tarifaDia), dinero(r.tarifaSemana), dinero(r.tarifaMes)] : Array<Celda>(6).fill(null)),
      ...(p ? [p.medida, p.tipoLlanta, dinero(p.precioSinIva), p.notas] : Array<Celda>(4).fill(null)),
    ];
  });

  const valores: [string, number][] = [
    ['Margen de venta (%)', parametros.margenVentaPct],
    ['IVA (%)', parametros.ivaPct],
    ['Tipo de cambio USD/MXN', parametros.tipoCambioUsd],
  ];
  const listas: Celda[][] = Array.from(
    { length: Math.max(valores.length, parametros.familiasPrefijo.length, parametros.reglasEstatusPedido.length) },
    (_, i) => {
      const f = parametros.familiasPrefijo[i];
      const r = parametros.reglasEstatusPedido[i];
      return [
        valores[i]?.[0] ?? null, valores[i]?.[1] ?? null,
        f?.prefijo ?? null, f?.categoria ?? null, f?.zona ?? null,
        r?.estatus ?? null, r ? siNo(r.apartaStock) : null,
      ];
    },
  );

  const cliente = (id: string) => mock.clientes.find(c => c.id === id)?.nombre ?? id;

  return [
    hoja('CATALOGO_INVENTARIO',
      ['CÓDIGO', 'FAMILIA', 'DESCRIPCIÓN', 'REF. EQUIVALENTE', 'APLICACIÓN TÉCNICA', 'UBICACIÓN', 'UNIDAD', 'EXIST. INICIAL', 'ENTRADAS', 'SALIDAS', 'EXISTENCIA ACTUAL', 'APARTADO PEDIDOS', 'DISPONIBLE', 'STOCK MÍNIMO', 'ESTATUS', 'COSTO UNIT. (MXN)', 'PRECIO VENTA S/IVA', 'PRECIO VENTA C/IVA', 'VALOR INVENTARIO (COSTO)'],
      productos.map(p => [p.codigo, p.familia, p.nombre, p.referenciaParte, p.aplicacionTecnica, p.ubicacion, p.unidad, p.existenciaInicial, p.entradas, p.salidas, p.stock, p.apartadoPedidos, p.disponible, p.stockMinimo, p.estatusExcel, dinero(p.costoUnitario), dinero(p.precio), dinero(p.precioConIva), dinero(p.valorInventarioCosto)])),
    hoja('SEGUIMIENTO_PEDIDOS',
      ['N° PEDIDO', 'FECHA', 'CLIENTE', 'CONTACTO', 'TELÉFONO / CORREO', 'TIPO DE VENTA', 'CÓDIGO', 'REQUERIMIENTO', 'CANTIDAD', 'SURTIMIENTO', 'PROVEEDOR', 'PRECIO LISTA S/IVA', 'PRECIO PACTADO S/IVA', 'SUBTOTAL', 'IVA', 'TOTAL', 'ANTICIPO', 'SALDO', 'FECHA COMPROMISO', 'ESTATUS', 'APARTA STOCK', 'OBSERVACIONES'],
      pedidosSeguimientoConDetalle(o).map(p => [p.folio, p.fechaPedido, p.cliente, p.contacto, p.telefonoCorreo, p.tipoVenta, p.productoId, p.requerimiento, p.cantidad, p.surtimiento, p.proveedor, dinero(p.precioListaSinIva), dinero(p.precioPactadoSinIva), dinero(p.subtotal), dinero(p.iva), dinero(p.total), dinero(p.anticipo), dinero(p.saldo), p.fechaCompromiso, p.estatus, siNo(p.apartaStock), p.observaciones])),
    hoja('MOVIMIENTOS',
      ['FOLIO VALE', 'FECHA', 'TIPO', 'CÓDIGO', 'REFERENCIA', 'CANTIDAD', 'PROVEEDOR / CLIENTE', 'RESPONSABLE', 'EXISTENCIA ACTUAL', 'NOTAS'],
      movimientosConDetalle(o).map(m => [m.folioVale, m.fecha, m.tipoMovimiento, m.productoId, m.referencia, m.cantidad, m.contraparte, m.responsable, existencia.get(m.productoId) ?? null, m.notas])),
    hoja('TARIFARIO RENTAS Y PRENSADO',
      ['MODELO MONTACARGAS', 'CAPACIDAD', 'COMBUSTIBLE', 'TARIFA DÍA', 'TARIFA SEMANA', 'TARIFA MES', 'MEDIDA LLANTA', 'TIPO LLANTA', 'PRECIO PRENSADO S/IVA', 'NOTAS'],
      tarifas),
    hoja('LISTAS',
      ['PARÁMETRO', 'VALOR', 'PREFIJO', 'FAMILIA', 'ZONA', 'ESTATUS PEDIDO', 'APARTA STOCK'],
      listas),
    hoja('FLOTA_Y_EQUIPOS',
      ['ID UNIDAD', 'TIPO', 'MARCA', 'MODELO', 'SERIE', 'ESTADO / CLIENTE', 'OBSERVACIONES'],
      [
        ...mock.montacargasRenta.map((m): Celda[] => [m.id, 'Flota Renta GID', m.marca, m.modelo, m.serie, m.estado, null]),
        ...mock.equipos.map((e): Celda[] => [e.id, 'Equipo de cliente', e.marca, e.modelo, e.serie, cliente(e.clienteId), `${e.tipoCombustible} · ${e.horasUso} h de uso`]),
      ]),
  ];
}
