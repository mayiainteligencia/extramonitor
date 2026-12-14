import { describe, expect, it } from 'vitest';
import { cifrasRespaldadas } from '../../domain/asistente/cifras';
import { responder } from '../../domain/asistente/responder';
import { ROLES } from '../../domain/auth/types';
import { destinosDe, SECCIONES_POR_ROL } from '../../domain/navegacion/secciones';
import { clienteIA } from '../../infrastructure/ia/clienteIA';
import { getOverridesSnapshot, mock } from '../../infrastructure/planeacion/store';
import { CONSULTAS, consultasPermitidas, ejecutarConsulta, interpretarSinIA, plazo } from './catalogoConsultas';
import { consultar, explicar } from './responderPregunta';

const ia = (parcial: Partial<typeof clienteIA>) => ({ ...clienteIA, ...parcial });

describe('permisos', () => {
  it('cada rol solo consulta secciones de su menú y costos autorizados', () => {
    for (const rol of ROLES) {
      const secciones = SECCIONES_POR_ROL[rol].map(s => s.id);
      for (const c of consultasPermitidas(rol)) expect(secciones).toContain(c.destino.split(':')[0]);
    }
    expect(ejecutarConsulta('cobranza', '', 'servicio')).toBeNull();
    expect(ejecutarConsulta('margenes', '', 'comercial')).toBeNull();
    expect(ejecutarConsulta('margenes', '', 'direccion')).not.toBeNull();
  });

  it('aunque el modelo elija algo no permitido, no se ejecuta', async () => {
    const r = await consultar('¿quién debe?', 'servicio', ia({ interpretar: async () => ({ consulta: 'cobranza', termino: '' }) }));
    expect(r.resultado).toBeNull();
  });

  it('los destinos existen y los datos no incluyen contactos', () => {
    const destinos = destinosDe(SECCIONES_POR_ROL.direccion).map(d => d.id);
    const salida = JSON.stringify(CONSULTAS.map(c => c.filas(getOverridesSnapshot(), 'direccion')));
    for (const c of CONSULTAS) expect(destinos).toContain(c.destino);
    for (const p of mock.pedidosSeguimiento) {
      expect(salida).not.toContain(p.telefonoCorreo);
      // Un cliente persona física puede ser su propio contacto: su nombre sí aparece, como cliente.
      if (!mock.clientes.some(c => c.nombre === p.contacto)) expect(salida).not.toContain(p.contacto);
    }
  });
});

describe('consultas', () => {
  it('filtra por término y avisa cuando no hay coincidencias', () => {
    const r = ejecutarConsulta('existencias', 'filtros de aire', 'direccion')!;
    expect(r.total).toBeGreaterThan(0);
    expect(r.filas.every(f => String(f.producto).toLowerCase().includes('aire'))).toBe(true);
    expect(ejecutarConsulta('existencias', 'zzz999', 'direccion')!.resumen).toContain('No encontré coincidencias');
  });

  it('modo básico elige la consulta correcta', () => {
    const casos: [string, string][] = [
      ['¿Qué refacciones están por agotarse?', 'stock-bajo'],
      ['¿Qué pedidos esperan proveedor?', 'pedidos-espera'],
      ['¿Qué clientes nos deben?', 'cobranza'],
      ['¿Qué contratos de renta están por vencer?', 'rentas-por-vencer'],
      ['¿Hay filtros de aire?', 'existencias'],
      ['¿Qué mantenimientos están pendientes?', 'mantenimientos'],
      ['¿Qué órdenes hay en el taller?', 'ordenes-taller'],
    ];
    for (const [pregunta, id] of casos) expect([pregunta, interpretarSinIA(pregunta, 'direccion')?.consulta]).toEqual([pregunta, id]);
    expect(interpretarSinIA('¿Cómo está el clima?', 'direccion')).toBeNull();
  });

  it('modo básico filtra por cliente o pieza, y avisa lo que no pudo usar', async () => {
    const sinIA = ia({ interpretar: async () => null });
    const debe = (await consultar('¿Cuánto nos debe Logística Industrial?', 'direccion', sinIA)).resultado!;
    expect(debe.filas.map(f => f.cliente)).toEqual(['Logística Industrial del Bajío S.A.']);
    const llantas = (await consultar('¿Qué llantas están por agotarse?', 'direccion', sinIA)).resultado!;
    expect(llantas.filas.every(f => String(f.producto).startsWith('LLA'))).toBe(true);
    expect((await consultar('¿Cuánto nos debe Zapatería López?', 'direccion', sinIA)).resultado!.resumen).toContain('Sin filtrar por');
    for (const c of CONSULTAS) expect([c.ejemplo, (await consultar(c.ejemplo, 'direccion', sinIA)).resultado?.id, (await consultar(c.ejemplo, 'direccion', sinIA)).resultado?.resumen.startsWith('Sin filtrar')]).toEqual([c.ejemplo, c.id, false]);
  });

  it('ignora filtros genéricos del modelo, pero no los nombres que no existen', () => {
    const casos: [string, string][] = [['stock-bajo', 'refacciones'], ['stock-bajo', 'piezas por agotarse'], ['stock-bajo', 'piezas urgentes'], ['cobranza', 'clientes'], ['rentas-por-vencer', 'rentas por vencer'], ['mantenimientos', 'mantenimientos pendientes'], ['margenes', 'línea de negocio'], ['margenes', 'línea'], ['margenes', 'más margen'], ['margenes', 'mayor rentabilidad'], ['montacargas-disponibles', 'flota de renta'], ['prospectos', 'prospectos sin seguimiento']];
    for (const [id, termino] of casos) {
      const r = ejecutarConsulta(id, termino, 'direccion')!;
      expect([termino, r.sinCoincidencia, r.total]).toEqual([termino, false, ejecutarConsulta(id, '', 'direccion')!.total]);
    }
    expect(ejecutarConsulta('cobranza', 'Zapatería López', 'direccion')!.sinCoincidencia).toBe(true);
    expect(ejecutarConsulta('margenes', 'línea de renta', 'direccion')!.filas.map(f => f.linea)).toEqual(['Renta']);
    expect(ejecutarConsulta('existencias', 'llanta 99.99-99', 'direccion')!.sinCoincidencia).toBe(true);
    expect(ejecutarConsulta('cobranza', 'cliente Logística Industrial', 'direccion')!.total).toBe(1);
    expect(ejecutarConsulta('montacargas-disponibles', 'disponibles', 'direccion')!.filas.every(f => f.estado === 'Disponible')).toBe(true);
  });

  it('la ubicación de almacén y el proveedor respetan el perfil', () => {
    expect(ejecutarConsulta('existencias', '', 'comercial')!.filas[0]).not.toHaveProperty('ubicacion');
    expect(ejecutarConsulta('existencias', '', 'inventarios')!.filas[0]).toHaveProperty('ubicacion');
    expect(ejecutarConsulta('pedidos-espera', '', 'comercial')!.filas[0]).not.toHaveProperty('proveedor');
  });

  it('sin modelo responde en modo básico con los mismos datos', async () => {
    const r = await consultar('¿Qué pedidos esperan proveedor?', 'direccion', ia({ interpretar: async () => null }));
    expect(r.modoBasico).toBe(true);
    expect(r.resultado!.total).toBe(mock.pedidosSeguimiento.filter(p => p.estatus === 'En espera de proveedor').length);
  });
});

describe('plazos', () => {
  it('se escriben con sentido explícito', () => {
    expect([-14, -1, 0, 1, 6].map(plazo)).toEqual(['Venció hace 14 días', 'Venció hace 1 día', 'Vence hoy', 'Vence en 1 día', 'Vence en 6 días']);
  });
  it('descarta un comentario que presenta lo vencido como por vencer', async () => {
    const r = { id: 'x', destino: 'x', resumen: '1 contrato.', filas: [{ contrato: 'CR4', situacion: plazo(-14) }], total: 1, sinCoincidencia: false };
    const con = (texto: string) => explicar('p', r, ia({ redactar: async () => ({ texto }) }));
    expect(await con('El contrato CR4 vence en 14 días.')).toBeNull();
    expect(await con('El contrato CR4 venció hace 14 días.')).not.toBeNull();
  });
});

describe('correcciones del ensayo con el modelo real', () => {
  const resumen = (id: string, t = '') => ejecutarConsulta(id, t, 'direccion')!;
  it('la flota completa no cambia al filtrar por disponibles', () => {
    expect(resumen('montacargas-disponibles', 'disponibles').resumen).toContain(`la flota completa tiene ${mock.montacargasRenta.length}`);
  });
  it('margen distingue porcentaje de importe', () => {
    expect(resumen('margenes').resumen).toMatch(/porcentaje: Renta .*importe: Venta de montacargas/);
  });
  it('pedidos y órdenes dicen si la fecha ya pasó', () => {
    expect(resumen('pedidos-abiertos').filas.find(f => f.pedido === 'P-0004')!.situacion).toMatch(/^Venció hace/);
    const ordenes = resumen('ordenes-taller').filas;
    expect(ordenes[0].orden).toBe('OT-2026-04');
    expect(ordenes.at(-1)!.estatus).toBe('Concluida');
  });
  it('«lo más urgente» debe ser el primer renglón', async () => {
    const r = resumen('cobranza');
    const con = (texto: string) => explicar('p', r, ia({ redactar: async () => ({ texto }) }));
    expect(await con('La más urgente es FAC4.')).toBeNull();
    expect(await con('La más urgente es FAC5.')).not.toBeNull();
  });
});

describe('control de cifras', () => {
  const r = { id: 'x', destino: 'x', resumen: '2 productos.', filas: [{ producto: 'FIL-0001', disponible: 3, precio: '$1,234.50' }], total: 1, sinCoincidencia: false };
  it('acepta cifras de la fuente y descarta las inventadas', async () => {
    expect(await explicar('p', r, ia({ redactar: async () => ({ texto: 'Quedan 3 piezas de $1,234.50.' }) }))).not.toBeNull();
    expect(await explicar('p', r, ia({ redactar: async () => ({ texto: 'Quedan 4 piezas.' }) }))).toBeNull();
    for (const texto of ['Nos deben cien mil pesos.', 'Son treinta piezas.', 'Sí, es compatible con tu Hyster.'])
      expect([texto, await explicar('p', r, ia({ redactar: async () => ({ texto }) }))]).toEqual([texto, null]);
    expect(await explicar('p', { ...r, sinCoincidencia: true }, ia({ redactar: async () => ({ texto: 'Quedan 3 piezas.' }) }))).toBeNull();
    expect(await explicar('p', r, ia({ redactar: async () => ({ texto: 'Te quedan 3 piezas de FIL-0001.' }) }))).not.toBeNull();
    // Primer intento con un conteo propio; el segundo, sin cifras, sí se muestra.
    expect(await explicar('p', r, ia({ redactar: async (_p, _r, _f, sinCifras) => ({ texto: sinCifras ? 'Conviene resurtir FIL-0001.' : 'Hay 7 urgentes.' }) }))).toBe('Conviene resurtir FIL-0001.');
    expect(cifrasRespaldadas('Quedan siete piezas', '3 piezas')).toBe(false);
  });
});

it('navegar sigue funcionando y una pregunta no se confunde con navegación', () => {
  const d = destinosDe(SECCIONES_POR_ROL.direccion);
  expect(responder('ve a inventarios', d).irA).toBe('inventarios');
  expect(responder('muéstrame las refacciones por agotarse', d).irA).toBeUndefined();
  expect(responder('¿hay una llave a precio de refacciones?', d).irA).toBeUndefined();
});
