import { describe, expect, it } from 'vitest';
import { calcularImportes } from '../../domain/planeacion/cotizacion';
import { crearCotizacionBorrador, getCotizaciones, getOverridesSnapshot, getProductos, mock, resetearDatos } from '../../infrastructure/planeacion/store';
import { buscarPiezas } from './buscarPiezas';

const catalogo = getProductos(getOverridesSnapshot());
const codigos = (d: string, ia?: Parameters<typeof buscarPiezas>[2]) => buscarPiezas(catalogo, d, ia).map(c => c.producto.codigo);

describe('buscarPiezas', () => {
  it('encuentra por descripción, medida y código', () => {
    expect(codigos('Necesito un filtro de aire para Toyota 8FGU25')[0]).toBe('FIL-0001');
    expect(codigos('llanta 7.00-12')[0]).toBe('LLA-0002');
    expect(codigos('HID-0001')[0]).toBe('HID-0001');
    expect(codigos('baleros de rueda')).toContain('ROD-0003');
  });
  it('no propone nada si la descripción no identifica una pieza', () => {
    expect(codigos('hola buenas tardes')).toEqual([]);
    expect(codigos('algo para mi Toyota')).toEqual([]);
  });
  it('usa las palabras de la IA sin salirse del catálogo', () => {
    expect(codigos('lo que hace la chispa', { terminos: ['bujía'], familia: 'Encendido', medida: '', marca: '', modelo: '' })).toContain('ENC-0006');
    expect(codigos('eso', { terminos: ['turbina espacial'], familia: 'desconocida', medida: '', marca: '', modelo: '' })).toEqual([]);
  });
});

describe('importes', () => {
  it('calcula en centavos con IVA redondeado', () => {
    expect(calcularImportes(290.4, 3, 16)).toEqual({ subtotal: 871.2, iva: 139.39, total: 1010.59 });
    expect(calcularImportes(0.1, 3, 16)).toEqual({ subtotal: 0.3, iva: 0.05, total: 0.35 });
  });
  it('rechaza cantidades y precios inválidos', () => {
    for (const c of [0, -1, 1.5, NaN]) expect(() => calcularImportes(10, c, 16)).toThrow();
    expect(() => calcularImportes(0, 1, 16)).toThrow();
  });
});

describe('borrador', () => {
  const p = catalogo.find(x => x.codigo === 'FIL-0001')!;
  const base = { productoId: p.id, clienteId: mock.clientes[0].id, cantidad: 1, compatibilidadRevisada: true };
  it('exige revisión humana, cliente y producto reales', () => {
    expect(() => crearCotizacionBorrador({ ...base, compatibilidadRevisada: false })).toThrow(/compatibilidad/);
    expect(() => crearCotizacionBorrador({ ...base, clienteId: 'X' })).toThrow();
    expect(() => crearCotizacionBorrador({ ...base, productoId: 'X' })).toThrow();
  });
  it('nace como Borrador y marca si no alcanza el inventario', () => {
    const antes = getCotizaciones(getOverridesSnapshot()).length;
    const c = crearCotizacionBorrador({ ...base, cantidad: p.disponible + 1 });
    expect(c).toMatchObject({ estatus: 'Borrador', validaInventario: false, origen: 'simulado' });
    expect(c.total).toBe(calcularImportes(p.precio, p.disponible + 1, 16).subtotal);
    const todas = getCotizaciones(getOverridesSnapshot());
    expect(todas).toHaveLength(antes + 1);
    expect(new Set(todas.map(x => x.id)).size).toBe(todas.length);
    resetearDatos();
    expect(getCotizaciones(getOverridesSnapshot())).toHaveLength(antes);
  });
});
