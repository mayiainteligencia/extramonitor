import { describe, expect, it } from 'vitest';
import { ROLES, type Rol } from '../../domain/auth/types';
import { clienteIA, type PropuestaWidget } from '../../infrastructure/ia/clienteIA';
import { CONSULTAS, consultasPermitidas, ejecutarConsulta, MAX_FILAS, type ResultadoConsulta } from './catalogoConsultas';
import { consultar, proponerWidgets } from './responderPregunta';
import { calcularWidgets, CAMPOS, camposDisponibles, MAX_GRUPOS, widgetsPorDefecto } from './widgets';

const r = (id: string, termino = '', rol: Rol = 'direccion') => ejecutarConsulta(id, termino, rol)!;
const p = (x: Partial<PropuestaWidget>): PropuestaWidget => ({ tipo: 'lista', medida: 'conteo', operacion: 'suma', agrupar: 'ninguna', orden: 'mayor', ...x });
const uno = (x: Partial<PropuestaWidget>, res: ResultadoConsulta) => calcularWidgets([p(x)], res)[0];
const inventado = (id: string, todas: ResultadoConsulta['todas']): ResultadoConsulta => ({ id, destino: 'x', resumen: 'x', filas: todas, todas, total: todas.length, sinCoincidencia: false });
const factura = (n: number, cliente: string, emision: string, importe = '$10.10') => ({ factura: `F${n}`, cliente, emision, mes: '', concepto: '—', importe, estatus: 'Pagada' });

describe('campos de cada consulta', () => {
  it('las 19 consultas declaran campos que existen en sus filas y un widget por defecto que se puede calcular', () => {
    expect(Object.keys(CAMPOS).sort()).toEqual(CONSULTAS.map(c => c.id).sort());
    for (const { id } of CONSULTAS) {
      const campos = camposDisponibles(r(id));
      expect([id, campos.dimensiones.length, campos.medidas.length]).toEqual([id, CAMPOS[id].dimensiones.length, CAMPOS[id].medidas.length]);
      const ids = [...campos.dimensiones, ...campos.medidas].map(c => c.id);
      expect([id, new Set(ids).size]).toEqual([id, ids.length]);
      expect([id, ids.some(x => x === 'conteo' || x === 'ninguna')]).toEqual([id, false]);
      expect([id, widgetsPorDefecto(r(id)).length]).toEqual([id, CAMPOS[id].defecto.length]);
    }
  });

  it('caben en los límites que valida el backend', () => {
    for (const c of CONSULTAS) {
      const { dimensiones, medidas } = camposDisponibles(r(c.id));
      expect(c.descripcion.length).toBeLessThanOrEqual(300);
      for (const lista of [dimensiones, medidas]) expect(lista.length).toBeLessThanOrEqual(15);
      for (const x of [...dimensiones, ...medidas]) expect(x.descripcion.length).toBeLessThanOrEqual(120);
    }
  });

  it('un perfil sin permiso no recibe el margen ni la ubicación, aunque el modelo los pida', () => {
    expect(camposDisponibles(r('cotizaciones')).medidas.map(m => m.id)).toContain('margen_previsto');
    expect(camposDisponibles(r('cotizaciones', '', 'comercial')).medidas.map(m => m.id)).not.toContain('margen_previsto');
    expect(uno({ tipo: 'indicador', medida: 'margen_previsto', operacion: 'maximo' }, r('cotizaciones', '', 'comercial'))).toBeUndefined();
    expect(uno({ agrupar: 'ubicacion' }, r('existencias', '', 'comercial'))).toBeUndefined();
    for (const rol of ROLES) for (const c of consultasPermitidas(rol)) expect([rol, c.id, widgetsPorDefecto(r(c.id, '', rol)).length > 0]).toEqual([rol, c.id, true]);
  });
});

describe('cálculo', () => {
  it('los totales coinciden con los del resumen', () => {
    expect(r('cobranza').resumen).toContain(uno({ tipo: 'indicador', medida: 'importe' }, r('cobranza')).puntos[0].texto);
    const lista = uno({ medida: 'importe', agrupar: 'cliente' }, r('facturacion'));
    expect(lista.titulo).toBe('Importe por cliente · todos los estatus');
    expect(lista.puntos.reduce((s, x) => s + Math.round(x.valor * 100), 0)).toBe(7_632_800);
    expect(lista.puntos.find(x => x.label.startsWith('Logística'))!.texto).toBe('$27,250.00');
  });

  it('suma en centavos, sin error de punto flotante', () => {
    const res = inventado('facturacion', [factura(1, 'A', '2026-11-01'), factura(2, 'A', '2026-11-02', '$20.20'), factura(3, 'B', '2026-11-03')]);
    expect(uno({ medida: 'importe', agrupar: 'cliente' }, res).puntos.map(x => [x.label, x.valor, x.texto])).toEqual([['A', 30.3, '$30.30'], ['B', 10.1, '$10.10']]);
  });

  it('usa todas las filas, no solo las que caben en la tabla', () => {
    const mov = r('movimientos');
    expect(mov.filas.length).toBe(MAX_FILAS);
    expect(uno({ tipo: 'indicador' }, r('existencias')).puntos[0].valor).toBe(r('existencias').total);
    expect(uno({ tipo: 'dona', agrupar: 'tipo' }, mov).puntos.reduce((s, x) => s + x.valor, 0)).toBe(mov.total);
  });

  it('respeta el filtro de la pregunta y no grafica cuando no hubo coincidencias', () => {
    expect(uno({ tipo: 'indicador', medida: 'importe' }, r('cobranza', 'Logística Industrial')).puntos[0].texto).toBe('$23,000.00');
    expect(widgetsPorDefecto(r('cobranza', 'Zapatería López'))).toEqual([]);
  });

  it('ordena de menor a mayor cuando se pide y corta en 8 avisándolo', () => {
    const asc = uno({ medida: 'margen_pct', agrupar: 'linea', operacion: 'minimo', orden: 'menor' }, r('margenes'));
    expect(asc.puntos.map(x => x.valor)).toEqual([...asc.puntos.map(x => x.valor)].sort((a, b) => a - b));
    expect(asc.titulo).toBe('Margen en porcentaje por línea');
    const corte = uno({ medida: 'disponible', agrupar: 'producto' }, r('existencias'));
    expect([corte.puntos.length, corte.nota]).toEqual([MAX_GRUPOS, `${MAX_GRUPOS} de ${r('existencias').total}, de mayor a menor`]);
  });

  it('un máximo dice de quién es, salvo que haya empate', () => {
    const max = uno({ tipo: 'indicador', medida: 'margen_pct', operacion: 'maximo' }, r('margenes'));
    expect([max.puntos[0].texto, max.nota, max.titulo]).toEqual(['52%', 'Renta', 'Margen en porcentaje (máximo)']);
    const empate = inventado('facturacion', [factura(1, 'A', '2026-11-01'), factura(2, 'B', '2026-11-02')]);
    expect(uno({ tipo: 'indicador', medida: 'importe', operacion: 'maximo' }, empate).nota).toBe('entre 2 facturas');
  });

  it('un equipo sin servicios no cuenta como evento', () => {
    expect(uno({ tipo: 'indicador' }, r('historial-equipo', 'HY-19822'))).toBeUndefined();
  });
});

describe('cifras correctas del conjunto equivocado', () => {
  const sinIA = { ...clienteIA, interpretar: async () => null };
  it('si el modo básico no pudo filtrar por lo que se buscaba, no grafica el total general', async () => {
    for (const q of ['¿Cuánto nos debe Zapatería López?', '¿Cuánto facturamos en marzo?']) {
      const { resultado } = await consultar(q, 'direccion', sinIA);
      expect([q, resultado!.resumen.startsWith('Sin filtrar por'), widgetsPorDefecto(resultado!)]).toEqual([q, true, []]);
    }
  });

  it('«qué cliente más» se contesta con el total de cada cliente, no con el renglón más grande', () => {
    const top = uno({ tipo: 'indicador', medida: 'importe', operacion: 'maximo', agrupar: 'cliente' }, r('facturacion'));
    expect([top.titulo, top.nota, top.puntos[0].texto]).toEqual(['Importe por cliente (máximo) · todos los estatus', 'Logística Industrial del Bajío S.A.', '$27,250.00']);
    expect(uno({ medida: 'importe', operacion: 'maximo', agrupar: 'cliente' }, r('facturacion')).puntos[0].texto).toBe('$27,250.00');
    expect(uno({ medida: 'importe', operacion: 'minimo', agrupar: 'cliente' }, r('facturacion')).puntos[0].texto).toBe('$9,768.00');
    const empate = inventado('cobranza', [factura(1, 'A', '2026-11-01'), factura(2, 'B', '2026-11-01')]);
    expect(uno({ tipo: 'indicador', medida: 'importe', operacion: 'maximo', agrupar: 'cliente' }, empate).nota).toBe('empate entre 2');
  });

  it('un total que junta estatus distintos se desglosa, y sus partes coinciden con el resumen', () => {
    const casos: [string, string, string][] = [
      ['facturacion', 'importe', 'Pendiente'], ['trabajos-adicionales', 'monto', 'Pendiente'], ['montacargas-disponibles', 'conteo', 'Disponible'], ['cotizaciones', 'total_sin_iva', 'Enviada'],
    ];
    for (const [id, medida, parte] of casos) {
      const w = uno({ tipo: 'indicador', medida }, r(id));
      expect([id, w.tipo]).toEqual([id, 'dona']);
      expect(r(id).resumen).toContain(w.puntos.find(x => x.label === parte)!.texto);
    }
    // Ya filtrado a un solo estado, el total sí es un solo número.
    expect(uno({ tipo: 'indicador' }, r('montacargas-disponibles', 'disponibles'))).toMatchObject({ tipo: 'indicador', titulo: 'Montacargas' });
  });

  it('lo demás que mezcla estatus, o entradas con salidas, lo dice en el título', () => {
    expect(uno({ medida: 'cantidad', agrupar: 'producto' }, r('movimientos')).titulo).toBe('Piezas movidas por producto · entradas y salidas');
    expect(uno({ medida: 'cantidad', agrupar: 'producto' }, r('movimientos', 'salidas')).titulo).toBe('Piezas movidas por producto');
    expect(uno({ medida: 'cantidad', agrupar: 'tipo' }, r('movimientos')).titulo).toBe('Piezas movidas por tipo');
  });

  it('una factura que aún no vence no cuenta como 0 días de vencida', () => {
    const filas = ['Venció hace 40 días', 'Vence en 3 días', 'Vence hoy'].map((situacion, i) => ({ ...factura(i, `C${i}`, '2026-11-01'), situacion }));
    expect(uno({ tipo: 'indicador', medida: 'dias_vencida', operacion: 'promedio' }, inventado('cobranza', filas)).puntos[0].texto).toBe('40');
  });
});

describe('propuestas sin sentido', () => {
  it('descarta campos inventados y repetidos', () => {
    const f = r('facturacion');
    expect(calcularWidgets([p({ medida: 'utilidad' }), p({ agrupar: 'vendedor' })], f)).toEqual([]);
    const [a, ...resto] = calcularWidgets([p({ medida: 'importe', agrupar: 'cliente' }), p({ tipo: 'dona', medida: 'importe', agrupar: 'cliente' })], f);
    expect([a.tipo, resto]).toEqual(['lista', []]);
  });

  it('no suma ni promedia porcentajes, y promedia los precios en vez de sumarlos', () => {
    expect(uno({ tipo: 'indicador', medida: 'margen_pct' }, r('margenes'))).toBeUndefined();
    expect(uno({ tipo: 'indicador', medida: 'margen_pct', operacion: 'promedio' }, r('margenes'))).toBeUndefined();
    expect(uno({ medida: 'margen_previsto', agrupar: 'estatus' }, r('cotizaciones'))).toBeUndefined();
    expect(uno({ medida: 'por_mes', agrupar: 'combustible' }, r('tarifas-renta')).titulo).toBe('Tarifa por mes (promedio) por combustible');
  });

  it('contar por un identificador, o graficar ceros, no dice nada', () => {
    expect(uno({ agrupar: 'factura' }, r('facturacion'))).toBeUndefined();
    expect(uno({ medida: 'importe', agrupar: 'cliente' }, inventado('facturacion', [factura(1, 'A', '2026-11-01', '$0.00'), factura(2, 'B', '2026-11-01', '$0.00')]))).toBeUndefined();
  });

  it('lo negativo se muestra, siempre como lista', () => {
    const res = inventado('facturacion', [factura(1, 'A', '2026-11-01', '$5.00'), factura(2, 'B', '2026-11-01', '-$3.00')]);
    for (const tipo of ['dona', 'barras', 'lista'] as const)
      expect(uno({ tipo, medida: 'importe', agrupar: 'cliente' }, res)).toMatchObject({ tipo: 'lista', puntos: [{ texto: '$5.00' }, { valor: -3, texto: '-$3.00' }] });
  });

  it('un solo grupo se muestra como indicador', () => {
    expect(uno({ tipo: 'linea', medida: 'importe', agrupar: 'mes' }, r('facturacion'))).toMatchObject({ tipo: 'indicador', titulo: 'Importe · todos los estatus', puntos: [{ texto: '$76,328.00' }] });
    expect(uno({ medida: 'por_semana', agrupar: 'modelo' }, r('tarifas-renta', 'Caterpillar P5000'))).toMatchObject({ tipo: 'indicador', titulo: 'Tarifa por semana', nota: 'Caterpillar P5000' });
  });

  it('cambia la forma cuando no corresponde al dato', () => {
    expect(uno({ tipo: 'linea', agrupar: 'estatus' }, r('ordenes-taller')).tipo).not.toBe('linea');
    expect(uno({ tipo: 'dona', agrupar: 'producto' }, r('movimientos')).tipo).toBe('lista');
    expect(uno({ tipo: 'dona', medida: 'por_mes', agrupar: 'combustible' }, r('tarifas-renta')).tipo).not.toBe('dona');
    // Nombres largos no caben bajo una barra vertical.
    expect(uno({ tipo: 'barras', medida: 'importe', agrupar: 'cliente' }, r('facturacion')).tipo).toBe('lista');
  });
});

describe('tiempo', () => {
  const por = (...dias: string[]) => inventado('facturacion', dias.map((d, i) => factura(i, 'A', d)));
  it('la línea va en orden e incluye los periodos sin registros', () => {
    const w = uno({ tipo: 'linea', medida: 'importe', agrupar: 'mes' }, por('2027-02-01', '2026-11-05', '2026-12-09'));
    expect(w.puntos.map(x => [x.label, x.valor])).toEqual([['nov 2026', 10.1], ['dic 2026', 10.1], ['ene 2027', 0], ['feb 2027', 10.1]]);
    const d = uno({ tipo: 'linea', agrupar: 'dia' }, por('2026-11-29', '2026-12-01', '2026-12-02'));
    expect(d.puntos.map(x => [x.label, x.valor])).toEqual([['29 nov', 1], ['30 nov', 0], ['1 dic', 1], ['2 dic', 1]]);
  });
  it('las barras también muestran los periodos vacíos, y las fechas muy separadas van en lista', () => {
    expect(uno({ tipo: 'barras', medida: 'importe', agrupar: 'mes' }, por('2026-11-05', '2027-01-09')).puntos.map(x => [x.label, x.valor])).toEqual([['nov 2026', 10.1], ['dic 2026', 0], ['ene 2027', 10.1]]);
    expect(uno({ tipo: 'barras', medida: 'importe', agrupar: 'mes' }, por('2026-01-05', '2026-11-09'))).toMatchObject({ tipo: 'lista', puntos: [{ label: 'ene 2026' }, { label: 'nov 2026' }] });
  });
  it('con muchas fechas usa una línea en vez de esconder las primeras', () => {
    const dias = Array.from({ length: 10 }, (_, i) => `2026-11-${String(i + 10)}`);
    const w = uno({ tipo: 'barras', medida: 'importe', agrupar: 'dia' }, por(...dias));
    expect([w.tipo, w.puntos.length, w.puntos[0].label]).toEqual(['linea', 10, '10 nov']);
  });
  it('un periodo largo por día se agrupa por mes', () => {
    expect(uno({ tipo: 'linea', agrupar: 'dia' }, por('2026-08-01', '2026-10-03', '2026-12-02')).titulo).toBe('Facturas por mes de emisión');
  });
});

describe('propuesta del modelo', () => {
  const con = (widgets: PropuestaWidget[] | null) => ({ ...clienteIA, widgets: async () => (widgets ? { widgets } : null) });
  it('usa lo que propone y, si nada sirve o no contesta, los widgets de la consulta', async () => {
    const f = r('facturacion');
    const bien = await proponerWidgets('¿cómo va la facturación?', f, con([p({ tipo: 'dona', agrupar: 'estatus' })]));
    expect([bien.origen, bien.widgets.map(w => w.titulo), bien.propuestas]).toEqual(['ia', ['Facturas por estatus'], ['dona conteo por estatus']]);
    for (const mala of [null, [p({ medida: 'utilidad' })]]) {
      const x = await proponerWidgets('p', f, con(mala));
      expect([x.origen, x.widgets]).toEqual(['defecto', widgetsPorDefecto(f)]);
    }
  });
  it('el modelo recibe campos, nunca renglones, y no se le llama sin coincidencias', async () => {
    const recibido: unknown[] = [];
    const espia = { ...clienteIA, widgets: async (...a: unknown[]) => { recibido.push(a); return null; } };
    await proponerWidgets('¿quién debe?', r('cobranza'), espia);
    for (const f of r('cobranza').filas) expect(JSON.stringify(recibido)).not.toContain(String(f.cliente));
    await proponerWidgets('¿cuánto debe Zapatería López?', r('cobranza', 'Zapatería López'), espia);
    expect(recibido.length).toBe(1);
  });
});
