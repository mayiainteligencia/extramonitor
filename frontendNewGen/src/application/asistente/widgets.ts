// Widgets de cada respuesta. El modelo solo propone qué medir, cómo agrupar y con qué forma, usando ids de esta lista;
// aquí se valida la propuesta, se calcula con todas las filas de la consulta y se escriben títulos y cifras.
import { fmt, fmtMXNExacto } from '../../domain/comun/formato';
import type { CampoWidget, Fila, PropuestaWidget } from '../../infrastructure/ia/clienteIA';
import { mock } from '../../infrastructure/planeacion/store';
import type { ResultadoConsulta } from './catalogoConsultas';

type TipoWidget = PropuestaWidget['tipo'];
type Operacion = PropuestaWidget['operacion'];
type Unidad = 'dinero' | 'cantidad' | 'porcentaje';
export interface Punto { label: string; valor: number; texto: string }
export interface Widget { tipo: TipoWidget; titulo: string; nota: string; unidad: Unidad; puntos: Punto[] }

interface Dimension {
  id: string; etiqueta: string; campo: string;
  /** Grupo al que pertenece la fila; null la deja fuera. */
  de: (f: Fila) => string | null;
  /** Las fechas se agrupan por AAAA-MM o AAAA-MM-DD y se muestran en orden. */
  tiempo?: 'mes' | 'dia';
  /** Identifica un solo renglón: contarlo daría siempre 1. */
  unica?: boolean;
}
interface Medida { id: string; etiqueta: string; unidad: Unidad; campo: string; de: (f: Fila) => number | null; sumable: boolean }
interface CamposConsulta {
  registros: [uno: string, varios: string];
  dimensiones: Dimension[];
  medidas: Medida[];
  defecto: PropuestaWidget[];
  /** La consulta junta cosas que no deben leerse como un solo total (facturas pagadas y pendientes, entradas y salidas).
   * Un total se muestra desglosado por `dimension`; lo demás lleva `aviso` en el título. */
  mezcla?: { dimension: string; aviso: string };
  /** Filas que existen para avisar algo y no son un registro. */
  cuenta?: (f: Fila) => boolean;
}

export const MAX_GRUPOS = 8;
const MAX_DONA = 6;
const MAX_WIDGETS = 3;
const MAX_DIAS = 62;
const LARGO_BARRAS = 14;

// ── Constructores de campos ──
const numero = (v: unknown) => {
  const t = String(v ?? '').replace(/[$,%\s]/g, '');
  return t === '' || Number.isNaN(Number(t)) ? null : Number(t);
};
const dim = (campo: string, etiqueta: string, extra: Partial<Dimension> = {}): Dimension => ({
  id: campo, etiqueta, campo, de: f => (['', '—', 'undefined'].includes(String(f[campo])) ? 'Sin dato' : String(f[campo])), ...extra,
});
const unica = (campo: string, etiqueta: string) => dim(campo, etiqueta, { unica: true });
const esFecha = (v: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(String(v)) && !Number.isNaN(Date.parse(String(v)));
/** `de` aclara de qué fecha se trata: «mes de compromiso» no es «mes de emisión». */
const fechas = (campo: string, de = ''): Dimension[] => [
  { id: 'mes', etiqueta: `mes${de && ` de ${de}`}`, campo, tiempo: 'mes', de: f => (esFecha(f[campo]) ? String(f[campo]).slice(0, 7) : null) },
  { id: 'dia', etiqueta: `día${de && ` de ${de}`}`, campo, tiempo: 'dia', de: f => (esFecha(f[campo]) ? String(f[campo]) : null) },
];
const vencimiento: Dimension = {
  id: 'vencimiento', etiqueta: 'vencimiento', campo: 'situacion',
  de: f => (String(f.situacion).startsWith('Venció') ? 'Vencido' : String(f.situacion).startsWith('Vence') ? 'Por vencer' : String(f.situacion)),
};
const familia: Dimension = {
  id: 'familia', etiqueta: 'familia', campo: 'producto',
  de: f => mock.parametros.familiasPrefijo.find(x => x.prefijo === String(f.producto).slice(0, 3))?.categoria.replace(/ \(.*\)$/, '') ?? 'Otra',
};
const medida = (unidad: Unidad, sumable: boolean) => (campo: string, etiqueta: string, de = (f: Fila) => numero(f[campo]), id = campo): Medida =>
  ({ id, etiqueta, unidad, campo, de, sumable });
const dinero = medida('dinero', true);
/** Un precio o una tarifa no se suman entre renglones. */
const precio = medida('dinero', false);
const cantidad = medida('cantidad', true);
const dias = medida('cantidad', false);
const porcentaje = medida('porcentaje', false);
/** null si todavía no vence: contarla como 0 días bajaría el promedio. */
const diasHace = (campo: string) => (f: Fila) => numero(/[Hh]ace (\d+) día/.exec(String(f[campo]))?.[1]);

const w = (tipo: TipoWidget, medidaId: string, agrupar = 'ninguna', operacion: Operacion = 'suma'): PropuestaWidget => ({ tipo, medida: medidaId, operacion, agrupar, orden: 'mayor' });

const PEDIDOS: CamposConsulta = {
  registros: ['pedido', 'pedidos'],
  dimensiones: [dim('estatus', 'estatus'), dim('cliente', 'cliente'), dim('producto', 'producto'), vencimiento, unica('pedido', 'pedido'), ...fechas('compromiso', 'compromiso')],
  medidas: [dinero('saldo', 'Saldo'), cantidad('cantidad', 'Piezas pedidas')],
  defecto: [w('indicador', 'saldo'), w('barras', 'conteo', 'estatus')],
};

/** Qué se puede medir y agrupar en cada consulta, y qué se muestra si el modelo no propone algo válido. */
export const CAMPOS: Record<string, CamposConsulta> = {
  'stock-bajo': {
    registros: ['producto', 'productos'],
    dimensiones: [unica('producto', 'producto'), familia],
    medidas: [cantidad('sugerido_comprar', 'Piezas sugeridas a comprar'), cantidad('disponible', 'Piezas disponibles'), cantidad('minimo', 'Mínimo en piezas')],
    defecto: [w('lista', 'sugerido_comprar', 'producto'), w('lista', 'conteo', 'familia')],
  },
  existencias: {
    registros: ['producto', 'productos'],
    dimensiones: [unica('producto', 'producto'), familia, dim('ubicacion', 'ubicación'), dim('aplicacion', 'aplicación')],
    medidas: [cantidad('disponible', 'Piezas disponibles'), precio('precio_sin_iva', 'Precio sin IVA')],
    defecto: [w('lista', 'disponible', 'producto')],
  },
  'pedidos-espera': { ...PEDIDOS, defecto: [w('indicador', 'saldo'), w('lista', 'saldo', 'cliente')] },
  'pedidos-abiertos': PEDIDOS,
  'ordenes-taller': {
    registros: ['orden', 'órdenes'],
    dimensiones: [dim('estatus', 'estatus'), dim('tipo', 'tipo de servicio'), dim('responsable', 'responsable'), dim('cliente', 'cliente'), dim('equipo', 'equipo'), vencimiento],
    medidas: [],
    defecto: [w('dona', 'conteo', 'vencimiento'), w('lista', 'conteo', 'responsable')],
  },
  'rentas-por-vencer': {
    registros: ['contrato', 'contratos'],
    dimensiones: [vencimiento, dim('cliente', 'cliente'), ...fechas('fecha_fin', 'fin de contrato')],
    medidas: [],
    defecto: [w('dona', 'conteo', 'vencimiento')],
  },
  'montacargas-disponibles': {
    registros: ['montacargas', 'montacargas'],
    dimensiones: [dim('estado', 'estado'), dim('montacargas', 'modelo')],
    medidas: [],
    mezcla: { dimension: 'estado', aviso: 'todos los estados' },
    defecto: [w('dona', 'conteo', 'estado')],
  },
  mantenimientos: {
    registros: ['mantenimiento', 'mantenimientos'],
    dimensiones: [vencimiento, dim('tipo', 'tipo'), dim('estatus', 'estatus'), dim('unidad', 'unidad'), ...fechas('fecha', 'programación')],
    medidas: [],
    defecto: [w('dona', 'conteo', 'vencimiento')],
  },
  cobranza: {
    registros: ['factura', 'facturas'],
    dimensiones: [dim('cliente', 'cliente'), unica('factura', 'factura'), vencimiento, ...fechas('vencimiento', 'vencimiento')],
    medidas: [dinero('importe', 'Importe por cobrar'), dias('situacion', 'Días de vencida', diasHace('situacion'), 'dias_vencida')],
    defecto: [w('indicador', 'importe'), w('lista', 'importe', 'cliente')],
  },
  prospectos: {
    registros: ['prospecto', 'prospectos'],
    dimensiones: [unica('prospecto', 'prospecto'), dim('canal', 'canal')],
    medidas: [dias('abierto', 'Días abierto', diasHace('abierto'), 'dias_abierto')],
    defecto: [w('lista', 'dias_abierto', 'prospecto', 'maximo')],
  },
  margenes: {
    registros: ['línea', 'líneas'],
    dimensiones: [unica('linea', 'línea')],
    medidas: [porcentaje('margen_pct', 'Margen en porcentaje'), dinero('margen', 'Margen en importe'), dinero('ingreso', 'Ingreso')],
    defecto: [w('lista', 'margen_pct', 'linea', 'maximo'), w('lista', 'margen', 'linea')],
  },
  'historial-equipo': {
    registros: ['evento', 'eventos'],
    dimensiones: [
      dim('equipo', 'equipo'), dim('estado', 'estado'), dim('propietario', 'propietario'), ...fechas('fecha'),
      { id: 'momento', etiqueta: 'momento', campo: 'estado', de: f => (String(f.estado).endsWith('(próximo)') ? 'Próximo' : 'Registrado') },
    ],
    medidas: [],
    mezcla: { dimension: 'momento', aviso: 'registrados y próximos' },
    defecto: [w('linea', 'conteo', 'mes')],
    cuenta: f => esFecha(f.fecha),
  },
  'equipos-cliente': {
    registros: ['equipo', 'equipos'],
    dimensiones: [dim('cliente', 'cliente'), dim('equipo', 'modelo'), unica('serie', 'serie'), dim('combustible', 'combustible')],
    medidas: [cantidad('horas_uso', 'Horas de uso')],
    defecto: [w('lista', 'horas_uso', 'cliente'), w('dona', 'conteo', 'combustible')],
  },
  movimientos: {
    registros: ['movimiento', 'movimientos'],
    dimensiones: [unica('vale', 'vale'), dim('tipo', 'tipo'), dim('producto', 'producto'), dim('contraparte', 'contraparte'), dim('responsable', 'responsable'), ...fechas('fecha')],
    medidas: [cantidad('cantidad', 'Piezas movidas')],
    mezcla: { dimension: 'tipo', aviso: 'entradas y salidas' },
    defecto: [w('dona', 'cantidad', 'tipo'), w('lista', 'cantidad', 'producto')],
  },
  'trabajos-adicionales': {
    registros: ['trabajo', 'trabajos'],
    dimensiones: [dim('estatus', 'estatus'), dim('cliente', 'cliente'), unica('trabajo', 'trabajo'), dim('orden', 'orden')],
    medidas: [dinero('monto', 'Monto')],
    mezcla: { dimension: 'estatus', aviso: 'todos los estatus' },
    defecto: [w('dona', 'monto', 'estatus'), w('lista', 'monto', 'cliente')],
  },
  'tarifas-renta': {
    registros: ['modelo', 'modelos'],
    dimensiones: [unica('modelo', 'modelo'), dim('combustible', 'combustible'), dim('capacidad', 'capacidad')],
    medidas: [precio('por_dia', 'Tarifa por día'), precio('por_semana', 'Tarifa por semana'), precio('por_mes', 'Tarifa por mes')],
    defecto: [w('lista', 'por_mes', 'modelo', 'maximo')],
  },
  'precio-prensado': {
    registros: ['medida', 'medidas'],
    dimensiones: [unica('medida', 'medida de llanta'), dim('tipo', 'tipo de llanta')],
    medidas: [precio('precio_sin_iva', 'Precio sin IVA')],
    defecto: [w('lista', 'precio_sin_iva', 'medida', 'maximo')],
  },
  cotizaciones: {
    registros: ['cotización', 'cotizaciones'],
    dimensiones: [dim('estatus', 'estatus'), dim('cliente', 'cliente'), unica('cotizacion', 'cotización'), ...fechas('fecha')],
    medidas: [dinero('total_sin_iva', 'Total sin IVA'), porcentaje('margen_previsto', 'Margen previsto')],
    mezcla: { dimension: 'estatus', aviso: 'todos los estatus' },
    defecto: [w('dona', 'total_sin_iva', 'estatus'), w('lista', 'total_sin_iva', 'cliente')],
  },
  facturacion: {
    registros: ['factura', 'facturas'],
    dimensiones: [dim('cliente', 'cliente'), dim('estatus', 'estatus'), unica('factura', 'factura'), ...fechas('emision', 'emisión')],
    medidas: [dinero('importe', 'Importe')],
    // «Pendiente» significa por facturar: el total no se presenta como facturado.
    mezcla: { dimension: 'estatus', aviso: 'todos los estatus' },
    defecto: [w('dona', 'importe', 'estatus'), w('lista', 'importe', 'cliente')],
  },
};

// ── Qué se le ofrece al modelo ──
const UNIDAD: Record<Unidad, string> = { dinero: 'pesos', cantidad: 'cantidad', porcentaje: 'porcentaje' };

/** Solo se ofrecen campos que vienen en las filas: lo que el perfil no puede ver no está ahí, así que tampoco se propone. */
export function camposDisponibles(r: ResultadoConsulta): { dimensiones: CampoWidget[]; medidas: CampoWidget[] } {
  const c = CAMPOS[r.id];
  const presente = (campo: string) => r.todas.some(f => campo in f);
  if (!c) return { dimensiones: [], medidas: [] };
  return {
    dimensiones: c.dimensiones.filter(d => presente(d.campo)).map(d => ({ id: d.id, descripcion: `por ${d.etiqueta}` })),
    medidas: c.medidas.filter(m => presente(m.campo)).map(m => ({ id: m.id, descripcion: `${m.etiqueta} (${UNIDAD[m.unidad]})` })),
  };
}

// ── Cálculo ──
/** Todo se opera en centésimas enteras (centavos, si es dinero) para no arrastrar error de punto flotante. */
const aCentesimas = (v: number) => Math.round(v * 100);
const escribir = (centesimas: number, u: Unidad) =>
  u === 'dinero' ? fmtMXNExacto(centesimas / 100) : `${fmt(Math.round(centesimas / 10) / 10)}${u === 'porcentaje' ? '%' : ''}`;

const OPERAR: Record<Operacion, (v: number[]) => number> = {
  suma: v => v.reduce((s, x) => s + x, 0),
  promedio: v => Math.round(v.reduce((s, x) => s + x, 0) / v.length),
  maximo: v => v.reduce((a, b) => Math.max(a, b)),
  minimo: v => v.reduce((a, b) => Math.min(a, b)),
};
const NOMBRE_OP: Record<Operacion, string> = { suma: '', promedio: ' (promedio)', maximo: ' (máximo)', minimo: ' (mínimo)' };

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const nombreFecha = (clave: string, t: 'mes' | 'dia') =>
  t === 'mes' ? `${MESES[Number(clave.slice(5, 7)) - 1]} ${clave.slice(0, 4)}` : `${Number(clave.slice(8))} ${MESES[Number(clave.slice(5, 7)) - 1]}`;

/** Todos los días o meses entre dos claves: un periodo sin registros vale 0 y no debe desaparecer de la línea. */
function periodos(desde: string, hasta: string, t: 'mes' | 'dia'): string[] {
  const largo = t === 'mes' ? 7 : 10;
  const d = new Date(`${desde.slice(0, 10).padEnd(10, '-01')}T00:00:00Z`);
  const claves: string[] = [];
  for (let k = d.toISOString().slice(0, largo); k <= hasta; k = d.toISOString().slice(0, largo)) {
    claves.push(k);
    if (t === 'mes') d.setUTCMonth(d.getUTCMonth() + 1); else d.setUTCDate(d.getUTCDate() + 1);
  }
  return claves;
}

interface Calculado extends Widget { clave: string }

function calcular(propuesta: PropuestaWidget, r: ResultadoConsulta): Calculado | null {
  const c = CAMPOS[r.id];
  if (!c) return null;
  let p = propuesta;
  const disponibles = camposDisponibles(r);
  const dimension = (id: string) => c.dimensiones.find(x => x.id === id && disponibles.dimensiones.some(y => y.id === id));
  const conteo = p.medida === 'conteo';
  const m = conteo ? null : c.medidas.find(x => x.id === p.medida && disponibles.medidas.some(d => d.id === x.id));
  if (m === undefined || (p.agrupar !== 'ninguna' && !dimension(p.agrupar))) return null;

  const unidad: Unidad = m?.unidad ?? 'cantidad';
  const etiqueta = m?.etiqueta ?? c.registros[1].replace(/^./, x => x.toUpperCase());
  const registros = r.todas.filter(f => c.cuenta?.(f) ?? true)
    .map(f => ({ f, v: m ? m.de(f) : 1 })).filter((x): x is { f: Fila; v: number } => x.v !== null).map(x => ({ f: x.f, v: aCentesimas(x.v) }));
  if (!registros.length) return null;
  const cuantos = (n: number) => `${fmt(n)} ${c.registros[n === 1 ? 0 : 1]}`;

  const extremo = p.operacion === 'maximo' || p.operacion === 'minimo';
  // «¿Qué cliente…más?»: el indicador es el grupo con el mayor total, no el renglón más grande.
  const delGrupo = p.tipo === 'indicador' && p.agrupar !== 'ninguna' && extremo;
  // Un total que junta estatus distintos se desglosa: solo, parecería contestar por uno de ellos.
  const mezclado = !!c.mezcla && new Set(registros.map(x => dimension(c.mezcla!.dimension)?.de(x.f))).size > 1;
  if (p.tipo === 'indicador' && !delGrupo) {
    const esTotal = conteo || (m!.sumable && p.operacion === 'suma');
    p = mezclado && esTotal ? { ...p, tipo: 'dona', agrupar: c.mezcla!.dimension } : { ...p, agrupar: 'ninguna' };
  }
  let d = p.agrupar === 'ninguna' ? null : dimension(p.agrupar)!;
  const aviso = mezclado && d?.id !== c.mezcla!.dimension ? ` · ${c.mezcla!.aviso}` : '';

  // Un precio no se suma: se promedia. Un porcentaje tampoco se promedia, porque cada renglón pesa distinto.
  let op: Operacion = conteo ? 'suma' : p.operacion;
  if (m && !m.sumable && op === 'suma') op = 'promedio';
  // Entre grupos, lo que se puede sumar se compara por su total; «mínimo» pide empezar por el más bajo.
  let orden = p.orden;
  if (d && extremo) { orden = p.operacion === 'minimo' ? 'menor' : delGrupo ? 'mayor' : orden; if (m?.sumable) op = 'suma'; }

  const indicador = (): Calculado | null => {
    const solo = registros.length === 1;
    if (unidad === 'porcentaje' && !solo && !extremo) return null;
    const valor = OPERAR[op](registros.map(x => x.v));
    // En un máximo o mínimo se dice de quién es, salvo que haya empate.
    const iguales = registros.filter(x => x.v === valor);
    const principal = c.dimensiones.find(x => x.unica) ?? c.dimensiones[0];
    const nombrar = !conteo && (solo || ((op === 'maximo' || op === 'minimo') && iguales.length === 1));
    return {
      tipo: 'indicador', titulo: etiqueta + (solo || conteo ? '' : NOMBRE_OP[op]) + aviso, unidad,
      nota: nombrar ? principal.de(iguales[0].f) ?? cuantos(1) : conteo ? 'en total' : `${op === 'suma' ? 'suma de' : 'entre'} ${cuantos(registros.length)}`,
      puntos: [{ label: etiqueta, valor: valor / 100, texto: escribir(valor, unidad) }],
      clave: `${p.medida}|${solo ? '' : op}|`,
    };
  };
  if (!d) return indicador();
  if (conteo && d.unica) return null;

  const agruparPor = (x: Dimension) => {
    const g = new Map<string, number[]>();
    for (const { f, v } of registros) { const k = x.de(f); if (k !== null) g.set(k, [...(g.get(k) ?? []), v]); }
    return g;
  };
  let grupos = agruparPor(d);
  // Muchos días no caben en una gráfica: se agrupan por mes.
  if (d.tiempo === 'dia') {
    const k = [...grupos.keys()].sort();
    if (k.length && periodos(k[0], k.at(-1)!, 'dia').length > MAX_DIAS) { d = c.dimensiones.find(x => x.tiempo === 'mes')!; grupos = agruparPor(d); }
  }
  const unoPorGrupo = [...grupos.values()].every(v => v.length === 1);
  if (grupos.size < 2) return indicador();
  if (unidad === 'porcentaje' && !unoPorGrupo && !extremo) return null;

  const { tiempo } = d;
  const nombre = (clave: string) => (tiempo ? nombreFecha(clave, tiempo) : clave);
  let puntos = [...grupos].map(([clave, v]) => ({ clave, valor: OPERAR[op](v) }));
  // Una gráfica en ceros no dice nada.
  if (puntos.every(x => x.valor === 0)) return null;
  const total = puntos.length;
  const porValor = (a: { clave: string; valor: number }, b: { clave: string; valor: number }) => (orden === 'menor' ? a.valor - b.valor : b.valor - a.valor) || a.clave.localeCompare(b.clave, 'es');
  const titulo = `${etiqueta}${unoPorGrupo || conteo ? '' : NOMBRE_OP[op]} por ${d.etiqueta}`;

  if (delGrupo) {
    const [primero, ...resto] = puntos.sort(porValor);
    const empates = resto.filter(x => x.valor === primero.valor).length;
    return {
      tipo: 'indicador', unidad, titulo: `${titulo}${NOMBRE_OP[p.operacion]}${aviso}`, nota: empates ? `empate entre ${empates + 1}` : nombre(primero.clave),
      puntos: [{ label: nombre(primero.clave), valor: primero.valor / 100, texto: escribir(primero.valor, unidad) }],
      clave: `${p.medida}|${p.operacion} del grupo|${d.id}`,
    };
  }

  let tipo: TipoWidget = p.tipo;
  // Solo la lista dibuja negativos, a la izquierda del cero: un margen en pérdida no se esconde.
  const hayNegativos = puntos.some(x => x.valor < 0);
  if (hayNegativos) tipo = 'lista';
  puntos.sort(tiempo ? (a, b) => a.clave.localeCompare(b.clave) : porValor);
  if (tiempo && tipo !== 'lista') {
    // En un eje de tiempo los periodos sin registros valen 0 y se dibujan; un promedio no tiene ese 0, así que va en lista.
    const claves = periodos(puntos[0].clave, puntos.at(-1)!.clave, tiempo);
    tipo = op !== 'suma' ? 'lista' : total >= 3 && (tipo === 'linea' || claves.length > MAX_GRUPOS) ? 'linea' : claves.length <= MAX_GRUPOS ? 'barras' : 'lista';
    if (tipo !== 'lista') puntos = claves.map(clave => ({ clave, valor: OPERAR.suma(grupos.get(clave) ?? []) }));
  } else if (tipo === 'linea') tipo = 'barras';
  if (tipo === 'dona' && (op !== 'suma' || total > MAX_DONA)) tipo = 'lista';
  // Los nombres largos no caben bajo una barra vertical.
  if (tipo === 'barras' && puntos.some(x => nombre(x.clave).length > LARGO_BARRAS)) tipo = 'lista';

  const recortado = tipo !== 'linea' && puntos.length > MAX_GRUPOS;
  if (recortado) puntos = tiempo ? puntos.slice(-MAX_GRUPOS) : puntos.slice(0, MAX_GRUPOS);
  return {
    tipo, unidad, titulo: titulo + aviso,
    nota: recortado ? `${MAX_GRUPOS} de ${fmt(total)}${tiempo ? ', las últimas fechas' : orden === 'menor' ? ', de menor a mayor' : ', de mayor a menor'}` : cuantos(registros.length),
    puntos: puntos.map(x => ({ label: nombre(x.clave), valor: x.valor / 100, texto: escribir(x.valor, unidad) })),
    clave: `${p.medida}|${unoPorGrupo ? '' : op}|${d.id}`,
  };
}

/** Si no se encontró o no se pudo aplicar lo que se buscaba, las filas son «en general»: graficarlas parecería responder lo que se preguntó. */
export const sePuedeGraficar = (r: ResultadoConsulta) => !r.sinCoincidencia && !r.sinFiltrar && r.todas.length > 0;

/** Calcula las propuestas válidas y descarta las que no tienen sentido o repiten el mismo dato con otra forma. */
export function calcularWidgets(propuestas: PropuestaWidget[], r: ResultadoConsulta): Widget[] {
  if (!sePuedeGraficar(r)) return [];
  const vistas = new Set<string>();
  const widgets: Widget[] = [];
  for (const p of propuestas) {
    const calculado = calcular(p, r);
    if (!calculado || vistas.has(calculado.clave)) continue;
    const { clave, ...widget } = calculado;
    vistas.add(clave);
    widgets.push(widget);
  }
  return widgets.slice(0, MAX_WIDGETS);
}

export const widgetsPorDefecto = (r: ResultadoConsulta): Widget[] => calcularWidgets(CAMPOS[r.id]?.defecto ?? [], r);

/** Forma corta para el registro de conversaciones y el ensayo: «lista suma importe por cliente». */
export const describirPropuesta = (p: PropuestaWidget) =>
  `${p.tipo} ${p.medida === 'conteo' ? 'conteo' : `${p.operacion} ${p.medida}`}${p.agrupar === 'ninguna' ? '' : ` por ${p.agrupar}`}${p.orden === 'menor' ? ' (menor)' : ''}`;
