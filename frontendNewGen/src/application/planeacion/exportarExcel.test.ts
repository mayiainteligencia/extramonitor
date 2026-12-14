import { describe, expect, it } from 'vitest';
import { getOverridesSnapshot, mock } from '../../infrastructure/planeacion/store';
import { hojasExportacion } from './exportarExcel';

const hoja = (nombre: string, o = getOverridesSnapshot()) => hojasExportacion(o).find(h => h.sheet === nombre)!;

describe('hojasExportacion', () => {
  it('cada fila tiene el mismo número de columnas que su encabezado', () => {
    for (const h of hojasExportacion()) {
      for (const fila of h.data) expect(fila, h.sheet).toHaveLength(h.data[0].length);
    }
  });

  it('incluye los vales capturados y refleja su efecto en la existencia', () => {
    const base = getOverridesSnapshot();
    const vale = { ...mock.movimientosInventario[0], id: 'T1', folioVale: 'VALE-TEST', productoId: 'FIL-0001', tipoMovimiento: 'Entrada' as const, cantidad: 5 };
    const conVale = { ...base, valesExtra: [vale] };
    const existencia = (o = base) => hoja('CATALOGO_INVENTARIO', o).data.find(f => f[0] === 'FIL-0001')![10] as number;

    expect(hoja('MOVIMIENTOS', conVale).data).toHaveLength(hoja('MOVIMIENTOS', base).data.length + 1);
    expect(existencia(conVale)).toBe(existencia(base) + 5);
  });
});
