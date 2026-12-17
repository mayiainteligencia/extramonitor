import { describe, expect, it } from 'vitest';
import { cifrasRespaldadas } from '../../domain/asistente/cifras';
import { responder } from '../../domain/asistente/responder';
import { ROLES, type Rol } from '../../domain/auth/types';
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
    const r = { id: 'x', destino: 'x', resumen: '1 contrato.', filas: [{ contrato: 'CR4', situacion: plazo(-14) }], todas: [], total: 1, sinCoincidencia: false };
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

describe('consultas nuevas', () => {
  const r = (id: string, t = '', rol: Rol = 'direccion') => ejecutarConsulta(id, t, rol);
  it('filtran por serie, cliente, modelo, medida y mes', () => {
    expect(r('historial-equipo', 'TY-88214')!.filas.every(f => String(f.equipo).includes('TY-88214'))).toBe(true);
    expect(r('equipos-cliente', 'Logística Industrial')!.resumen).toMatch(/^Logística Industrial del Bajío S\.A\. tiene 2 equipos/);
    expect(r('tarifas-renta', 'Caterpillar P5000')!.resumen).toBe('Renta de Caterpillar P5000: $1,950.00 por día, $7,800.00 por semana o $21,500.00 por mes.');
    expect(r('precio-prensado', '6.50-10')!.resumen).toContain('$480.00 sin IVA');
    expect(r('facturacion', 'noviembre')!.sinCoincidencia).toBe(false);
    expect(r('facturacion', 'marzo')!.sinCoincidencia).toBe(true);
  });
  it('los totales se suman en centavos y dicen el periodo', () => {
    expect(r('facturacion')!.resumen).toBe('5 facturas registradas del 2026-11-01 al 2026-11-13 por $76,328.00. Pagada: 2 por $14,018.00; Pendiente: 2 por $48,900.00; Validada: 1 por $13,410.00.');
    expect(r('trabajos-adicionales')!.resumen).toBe('3 trabajos adicionales; 2 pendientes de autorizar por $2,600.00.');
    expect(r('movimientos')!.resumen).toMatch(/^\d+ movimientos del 2026-10-10 al 2026-11-26: \d+ entradas y \d+ salidas\.$/);
  });
  it('el historial no presenta lo programado como lo último hecho, y avisa si un equipo no tiene eventos', () => {
    const rt = r('historial-equipo', 'GID-RT-102')!;
    expect(rt.resumen).toMatch(/Próximo: MT5 · Mantenimiento preventivo el 2026-12-28\.$/);
    expect(rt.filas.at(-1)!.estado).toMatch(/\(próximo\)$/);
    expect(r('historial-equipo', 'HY-19822')!.resumen).toMatch(/no tiene servicios registrados\.$/);
  });
  it('un periodo que no se puede filtrar se avisa, no se ignora', async () => {
    expect(r('rentas-por-vencer', 'esta semana')!.sinCoincidencia).toBe(true);
    const sinIA = ia({ interpretar: async () => null });
    expect((await consultar('¿Qué rentas vencen esta semana?', 'direccion', sinIA)).resultado!.resumen).toMatch(/^Sin filtrar por «semana»/);
    expect(interpretarSinIA('¿Cuánto cuesta rentar un Toyota 8FGU25 por semana?', 'direccion')).toEqual({ consulta: 'tarifas-renta', termino: 'toyota 8fgu25', ignoradas: [] });
  });
  it('respetan el perfil: margen previsto y facturación', () => {
    expect(r('cotizaciones')!.filas[0]).toHaveProperty('margen_previsto');
    expect(r('cotizaciones', '', 'comercial')!.filas[0]).not.toHaveProperty('margen_previsto');
    expect(r('facturacion', '', 'comercial')).toBeNull();
    expect(r('movimientos', '', 'servicio')).toBeNull();
  });
  it('el modo básico las reconoce y no las confunde con navegación', () => {
    const d = destinosDe(SECCIONES_POR_ROL.direccion);
    const casos: [string, string, string][] = [
      ['¿Qué servicios se le han hecho al TY-88214?', 'historial-equipo', 'ty-88214'],
      ['¿Qué equipos tiene Logística Industrial?', 'equipos-cliente', 'logistica industrial'],
      ['¿Qué salió del almacén?', 'movimientos', ''],
      ['¿Qué trabajos adicionales faltan por autorizar?', 'trabajos-adicionales', ''],
      ['¿Cuánto cuesta rentar un Caterpillar P5000 por semana?', 'tarifas-renta', 'caterpillar p5000'],
      ['¿Cuánto cuesta prensar una llanta 5.00-8?', 'precio-prensado', 'llanta 5.00-8'],
      ['¿Qué cotizaciones siguen sin cerrar?', 'cotizaciones', ''],
      ['¿Cuánto facturamos en noviembre?', 'facturacion', 'noviembre'],
    ];
    expect(interpretarSinIA('¿Cuánto vale el filtro de aire?', 'direccion')?.consulta).not.toBe('movimientos');
    expect(interpretarSinIA('¿Hay llantas extra anchas?', 'direccion')?.consulta).not.toBe('trabajos-adicionales');
    expect(interpretarSinIA('historial del montacargas Toyota', 'direccion')!.consulta).toBe('historial-equipo');
    for (const [pregunta, consulta, termino] of casos) {
      expect([pregunta, responder(pregunta, d).irA]).toEqual([pregunta, undefined]);
      expect([pregunta, interpretarSinIA(pregunta, 'direccion')]).toEqual([pregunta, { consulta, termino, ignoradas: [] }]);
    }
  });
});

describe('registro de conversaciones', () => {
  it('explicar entrega los textos descartados por el control', async () => {
    const r = { id: 'x', destino: 'x', resumen: '2 productos.', filas: [{ producto: 'FIL-0001', disponible: 3 }], todas: [], total: 1, sinCoincidencia: false };
    const descartados: string[] = [];
    const texto = await explicar('p', r, ia({ redactar: async (_p, _r, _f, sinCifras) => ({ texto: sinCifras ? 'Conviene resurtir.' : 'Hay 9 piezas.' }) }), descartados);
    expect([texto, descartados]).toEqual(['Conviene resurtir.', ['Hay 9 piezas.']]);
  });
});

describe('control de cifras', () => {
  const r = { id: 'x', destino: 'x', resumen: '2 productos.', filas: [{ producto: 'FIL-0001', disponible: 3, precio: '$1,234.50' }], todas: [], total: 1, sinCoincidencia: false };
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
