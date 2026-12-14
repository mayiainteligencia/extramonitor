// Lo que el asistente puede consultar. El modelo solo elige un id de esta lista; los datos, los permisos
// y las cifras los resuelve este código. No se incluyen contactos, teléfonos ni correos.
import type { Rol } from '../../domain/auth/types';
import { fmtMXNExacto } from '../../domain/comun/formato';
import { norm } from '../../domain/comun/texto';
import { diasEntre } from '../../domain/planeacion/metricas';
import { SECCIONES_POR_ROL } from '../../domain/navegacion/secciones';
import type { Fila } from '../../infrastructure/ia/clienteIA';
import { getOverridesSnapshot, type OverridesState } from '../../infrastructure/planeacion/store';
import {
  alertasCalendario, alertasSeguimiento, catalogoMontacargas, cobranza, contratosConSemaforo, existenciasConSemaforo,
  margenesPorServicioLinea, ordenesConDetalle, pedidosSeguimientoConDetalle, puedeVerCostos, recomendacionesReposicion,
} from '../planeacion/consultas';

export interface Consulta {
  id: string;
  descripcion: string;
  ejemplo: string;
  /** Sección (y pestaña) que debe poder ver el rol; también es el enlace de la respuesta. */
  destino: string;
  claves: string[];
  requiereCostos?: boolean;
  /** Ordenadas: primero lo más urgente o importante. El comentario de la IA se apoya en ese orden. */
  filas: (o: OverridesState, rol: Rol) => Fila[];
  resumen: (filas: Fila[], todas: Fila[]) => string;
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Plazo en palabras: con un número negativo el modelo confundía «venció hace 14 días» con «vence en 14 días». */
export function plazo(diasRestantes: number): string {
  if (diasRestantes === 0) return 'Vence hoy';
  const dias = plural(Math.abs(diasRestantes), 'día', 'días');
  return diasRestantes < 0 ? `Venció hace ${dias}` : `Vence en ${dias}`;
}
const plazoHasta = (fecha: string) => plazo(diasEntre(new Date().toISOString().slice(0, 10), fecha));
const vencidos = (filas: Fila[]) => filas.filter(f => String(f.situacion).startsWith('Venció')).length;

/** Suma en centavos para no arrastrar error de punto flotante. */
const sumaMXN = (valores: number[]) => fmtMXNExacto(valores.reduce((s, v) => s + Math.round(v * 100), 0) / 100);

export const CONSULTAS: Consulta[] = [
  {
    id: 'stock-bajo', ejemplo: '¿Qué está por agotarse?', destino: 'inventarios:reposicion',
    descripcion: 'Productos, refacciones o llantas por agotarse, faltantes o que hay que reponer o comprar',
    claves: ['agotar', 'faltante', 'falta', 'reponer', 'reposicion', 'reordenar', 'comprar', 'minimo', 'stock bajo', 'sin existencia'],
    filas: o => recomendacionesReposicion(o).sort((a, b) => a.stock / a.minimo - b.stock / b.minimo)
      .map(p => ({ producto: p.producto, disponible: p.stock, minimo: p.minimo, sugerido_comprar: p.cantidadSugerida })),
    resumen: f => `${plural(f.length, 'producto está', 'productos están')} por debajo o cerca de su mínimo; ${f.filter(x => x.disponible === 0).length} sin existencia.`,
  },
  {
    id: 'existencias', ejemplo: '¿Hay filtros de aire?', destino: 'cotizador:disponibilidad-alternativas',
    descripcion: 'Existencia, disponibilidad, precio o ubicación de una pieza, llanta o producto específico del catálogo',
    claves: ['existencia', 'hay', 'tenemos', 'disponible', 'precio', 'cuesta', 'ubicacion', 'donde esta', 'catalogo'],
    filas: (o, rol) => existenciasConSemaforo(o).filter(p => p.activo).map(p => ({
      producto: `${p.codigo} · ${p.nombre}`, disponible: p.disponible, precio_sin_iva: fmtMXNExacto(p.precio), aplicacion: p.aplicacionTecnica,
      // La ubicación en almacén solo la ven los perfiles con acceso a Inventarios.
      ...(SECCIONES_POR_ROL[rol].some(s => s.id === 'inventarios') ? { ubicacion: p.ubicacion } : {}),
    })),
    resumen: f => `${plural(f.length, 'producto encontrado', 'productos encontrados')} en el catálogo.`,
  },
  {
    id: 'pedidos-espera', ejemplo: '¿Qué pedidos esperan proveedor?', destino: 'cotizador:seguimiento-pedidos',
    descripcion: 'Pedidos detenidos en espera de proveedor',
    claves: ['proveedor', 'esperan', 'en espera', 'detenido', 'atorado'],
    filas: o => pedidos(o).filter(p => p.estatus === 'En espera de proveedor'),
    resumen: f => `${plural(f.length, 'pedido está', 'pedidos están')} en espera de proveedor.`,
  },
  {
    id: 'pedidos-abiertos', ejemplo: '¿Qué pedidos siguen abiertos?', destino: 'cotizador:seguimiento-pedidos',
    descripcion: 'Pedidos abiertos de clientes, su estatus, fecha de compromiso y saldo',
    claves: ['pedido', 'anticipo', 'compromiso', 'entrega', 'surtir'],
    filas: o => pedidos(o).filter(p => !['Entregado', 'Facturado', 'Cancelado', 'Cotización'].includes(String(p.estatus))),
    resumen: f => `${plural(f.length, 'pedido abierto', 'pedidos abiertos')}; ${f.filter(x => x.estatus === 'Listo para entrega').length} listos para entrega y ${vencidos(f)} con compromiso vencido.`,
  },
  {
    id: 'ordenes-taller', ejemplo: '¿Qué órdenes hay en el taller?', destino: 'ordenes:ordenes-abiertas-concluidas',
    descripcion: 'Órdenes de trabajo del taller que siguen sin facturar: estatus, equipo y responsable',
    claves: ['orden', 'ordenes', 'taller', 'servicio', 'diagnostico', 'reparacion', 'tecnico'],
    filas: o => ordenesConDetalle(o).filter(x => x.estatus !== 'Facturada')
      .sort((a, b) => Number(a.estatus === 'Concluida') - Number(b.estatus === 'Concluida') || a.fechaCierreEstimada.localeCompare(b.fechaCierreEstimada)).map(x => ({
      orden: x.id, cliente: x.cliente, equipo: x.equipo ? `${x.equipo.marca} ${x.equipo.modelo}` : 'Sin equipo', tipo: x.tipoOperacion,
      estatus: x.estatus, responsable: x.responsable, cierre_estimado: x.fechaCierreEstimada,
      situacion: x.estatus === 'Concluida' ? 'Concluida, falta facturar' : plazoHasta(x.fechaCierreEstimada),
    })),
    resumen: f => `${plural(f.length, 'orden de trabajo sin facturar', 'órdenes de trabajo sin facturar')}; ${vencidos(f)} con cierre estimado vencido.`,
  },
  {
    id: 'rentas-por-vencer', ejemplo: '¿Qué rentas están por vencer?', destino: 'renta:contratos-periodos',
    descripcion: 'Contratos de renta de montacargas vencidos o próximos a vencer',
    claves: ['renta', 'rentas', 'contrato', 'vence', 'vencer', 'renovar'],
    filas: () => contratosConSemaforo().filter(c => c.estatus !== 'Cerrado' && (c.semaforo !== 'verde' || c.estatus !== 'Activo')).sort((a, b) => a.diasParaVencer - b.diasParaVencer)
      .map(c => ({ contrato: c.id, cliente: c.cliente, montacargas: c.montacargas, fecha_fin: c.fechaFin, situacion: plazo(c.diasParaVencer) })),
    resumen: f => `${plural(f.length, 'contrato de renta vencido o por vencer', 'contratos de renta vencidos o por vencer')}; ${vencidos(f)} ya con fecha vencida.`,
  },
  {
    id: 'montacargas-disponibles', ejemplo: '¿Qué montacargas están disponibles?', destino: 'renta:disponibilidad-reservaciones',
    descripcion: 'Montacargas de la flota de renta y cuáles están disponibles, rentados o en mantenimiento',
    claves: ['montacargas disponible', 'flota', 'rentar', 'equipos disponibles', 'montacargas'],
    filas: () => [...catalogoMontacargas()].sort((a, b) => Number(b.estado === 'Disponible') - Number(a.estado === 'Disponible'))
      .map(m => ({ montacargas: `${m.marca} ${m.modelo}`, serie: m.serie, estado: m.estado })),
    resumen: (f, todas) => `${plural(f.filter(x => x.estado === 'Disponible').length, 'montacargas disponible', 'montacargas disponibles')}; la flota completa tiene ${todas.length}.`,
  },
  {
    id: 'mantenimientos', ejemplo: '¿Qué mantenimientos están pendientes?', destino: 'renta:alertas-calendario',
    descripcion: 'Mantenimientos pendientes, programados o vencidos y sus fechas',
    claves: ['mantenimiento', 'preventivo', 'programado'],
    filas: () => alertasCalendario().sort((a, b) => a.diasParaVencer - b.diasParaVencer)
      .map(m => ({ mantenimiento: m.id, unidad: m.montacargasId ?? m.equipoId ?? '—', tipo: m.tipo, fecha: m.fechaProgramada, situacion: plazo(m.diasParaVencer), estatus: m.estatus })),
    resumen: f => `${plural(f.length, 'mantenimiento pendiente', 'mantenimientos pendientes')}; ${vencidos(f)} con fecha vencida.`,
  },
  {
    id: 'cobranza', ejemplo: '¿Qué clientes nos deben?', destino: 'facturacion:cobranza',
    descripcion: 'Facturas por cobrar, clientes que deben y días de vencimiento',
    claves: ['cobrar', 'cobranza', 'debe', 'deben', 'adeudo', 'factura', 'vencida'],
    filas: () => cobranza().sort((a, b) => b.diasVencido - a.diasVencido)
      .map(f => ({ factura: f.id, cliente: f.cliente, importe: fmtMXNExacto(f.importe), vencimiento: f.fechaVencimiento, situacion: plazo(-f.diasVencido) })),
    resumen: f => `${plural(f.length, 'factura por cobrar', 'facturas por cobrar')}: ${sumaMXN(f.map(x => Number(String(x.importe).replace(/[$,]/g, ''))))} en total; ${vencidos(f)} con fecha vencida.`,
  },
  {
    id: 'prospectos', ejemplo: '¿Qué prospectos siguen abiertos?', destino: 'crm:alertas-seguimiento',
    descripcion: 'Prospectos o leads abiertos o sin seguimiento, días que llevan abiertos y su próxima actividad',
    claves: ['prospecto', 'lead', 'seguimiento', 'cliente nuevo', 'contactar'],
    filas: () => alertasSeguimiento().sort((a, b) => b.diasSinCierre - a.diasSinCierre)
      .map(l => ({ prospecto: l.cliente, canal: l.canalOrigen, abierto: `Hace ${plural(l.diasSinCierre, 'día', 'días')}`, proxima_actividad: l.proximaActividad ?? 'Sin definir' })),
    resumen: f => `${plural(f.length, 'prospecto abierto', 'prospectos abiertos')}.`,
  },
  {
    id: 'margenes', ejemplo: '¿Qué línea deja más margen?', destino: 'facturacion:margenes-servicio-linea', requiereCostos: true,
    descripcion: 'Margen, utilidad o rentabilidad por línea de negocio o servicio',
    claves: ['margen', 'utilidad', 'rentabilidad', 'ganancia', 'rentable'],
    filas: o => margenesPorServicioLinea(o).sort((a, b) => b.margenPct - a.margenPct)
      .map(m => ({ linea: m.tipoOperacion, ingreso: fmtMXNExacto(m.ingreso), margen: fmtMXNExacto(m.margen), margen_pct: `${m.margenPct.toFixed(1)}%` })),
    // «Más margen» puede ser en porcentaje o en importe, y no siempre gana la misma línea: se dicen las dos.
    resumen: f => {
      const importe = (x: Fila) => Number(String(x.margen).replace(/[$,]/g, ''));
      const mayor = [...f].sort((a, b) => importe(b) - importe(a))[0];
      return `Mayor margen en porcentaje: ${f[0].linea} (${f[0].margen_pct}). Mayor margen en importe: ${mayor.linea} (${mayor.margen}).`;
    },
  },
];

function pedidos(o: OverridesState): Fila[] {
  return pedidosSeguimientoConDetalle(o).sort((a, b) => a.fechaCompromiso.localeCompare(b.fechaCompromiso)).map(p => ({
    pedido: p.folio, cliente: p.cliente, producto: p.productoNombre, cantidad: p.cantidad, estatus: p.estatus,
    compromiso: p.fechaCompromiso, situacion: plazoHasta(p.fechaCompromiso), saldo: fmtMXNExacto(p.saldo),
  }));
}

/** Consultas que el rol puede hacer: mismas reglas que el menú, aplicadas por código y no por el modelo. */
export function consultasPermitidas(rol: Rol): Consulta[] {
  const visibles = new Set(SECCIONES_POR_ROL[rol].map(s => s.id));
  return CONSULTAS.filter(c => visibles.has(c.destino.split(':')[0]) && (!c.requiereCostos || puedeVerCostos(rol)));
}

const raiz = (t: string) => (t.length > 4 ? t.replace(/e?s$/, '') : t);

export interface ResultadoConsulta { id: string; destino: string; resumen: string; filas: Fila[]; total: number; sinCoincidencia: boolean }

const palabras = (t: string) => norm(t).split(/[^a-z0-9./-]+/).filter(p => p.length > 2 || /\d/.test(p)).map(raiz);

export const MAX_FILAS = 15;

export function ejecutarConsulta(id: string, termino: string, rol: Rol, o: OverridesState = getOverridesSnapshot(), ignoradas: string[] = []): ResultadoConsulta | null {
  const c = consultasPermitidas(rol).find(x => x.id === id);
  if (!c) return null;
  const todas = c.filas(o, rol);
  // El modelo a veces devuelve como filtro una palabra genérica («refacciones», «clientes»). Se ignora si no
  // aparece en los datos; un nombre, medida o código que no aparezca sí se conserva y se avisa.
  const datos = [...new Set(palabras(todas.map(f => Object.values(f).join(' ')).join(' ')))];
  const claves = palabras(`${c.claves.join(' ')} ${c.descripcion}`);
  const buscadas = palabras(termino).filter(p => {
    const generica = COMUNES_RAIZ.has(p) || claves.some(k => k.length > 3 && p.startsWith(k));
    // Palabra completa, salvo la última letra del plural: «renta» no debe coincidir con «rentado».
    return !generica || (p.length > 3 && datos.some(d => d.startsWith(p) && d.length - p.length <= 1));
  });
  const filtradas = buscadas.length
    ? todas.filter(f => { const t = norm(Object.values(f).join(' ')); return buscadas.every(p => t.includes(p)); })
    : todas;
  const sinCoincidencia = buscadas.length > 0 && filtradas.length === 0;
  const filas = sinCoincidencia ? todas : filtradas;
  // Sin coincidencias se dice explícitamente: nunca se presenta el total como si fuera lo que se buscó.
  const resumen = `${sinCoincidencia ? `No encontré coincidencias con «${termino}». En general: ` : ignoradas.length ? `Sin filtrar por «${ignoradas.join(' ')}»: ` : ''}${c.resumen(filas, todas)}`;
  return { id: c.id, destino: c.destino, resumen, filas: filas.slice(0, MAX_FILAS), total: filas.length, sinCoincidencia };
}

const COMUNES = new Set(['para', 'por', 'los', 'las', 'del', 'que', 'cual', 'cuales', 'cuanto', 'cuanta', 'cuantos', 'cuantas', 'tiene', 'tienen', 'una', 'uno', 'con', 'estan', 'esta', 'son', 'hay', 'tenemos', 'precio', 'cuesta', 'existencia', 'existencias', 'disponible', 'disponibles', 'donde', 'ubicacion', 'catalogo', 'pieza', 'piezas', 'producto', 'productos', 'dime', 'quiero', 'saber', 'mis', 'nos', 'hoy', 'mayor', 'mayores', 'menor', 'menores', 'mejor', 'mejores', 'alto', 'alta', 'bajo', 'baja', 'agotarse', 'agotado', 'agotados', 'agotadas', 'urge', 'urgente', 'urgentes', 'surtir', 'resurtir', 'llevan', 'pedido', 'pedidos', 'refaccion', 'refacciones', 'cliente', 'clientes', 'siguen', 'sigue', 'pendiente', 'pendientes', 'abierto', 'abiertos', 'abierta', 'abiertas', 'muestrame', 'dame', 'lista', 'mas', 'muy', 'linea', 'deja', 'como', 'cuando', 'quien', 'quienes', 'proximo', 'proximos', 'proximas', 'total', 'todo', 'todos', 'todas', 'sin', 'nuestro', 'nuestros', 'ahora', 'actualmente', 'ver', 'necesito', 'favor']);
const COMUNES_RAIZ = new Set([...COMUNES].map(raiz));

/** Modo básico, sin modelo: elige la consulta por palabras clave. */
export function interpretarSinIA(pregunta: string, rol: Rol, o: OverridesState = getOverridesSnapshot()): { consulta: string; termino: string; ignoradas: string[] } | null {
  const t = norm(pregunta);
  const mejor = consultasPermitidas(rol)
    .map(c => ({ c, puntos: c.claves.reduce((s, k) => s + (new RegExp(`\\b${k}`).test(t) ? k.length : 0), 0) }))
    .sort((a, b) => b.puntos - a.puntos)[0];
  if (!mejor || mejor.puntos === 0) return null;
  const claves = mejor.c.claves.flatMap(k => k.split(' '));
  const concretas = t.split(/[^a-z0-9./-]+/).map(p => p.replace(/^[./-]+|[./-]+$/g, ''))
    .filter(p => (p.length > 2 || /\d/.test(p)) && !COMUNES.has(p) && !claves.some(k => k.length > 3 && p.startsWith(k)));
  if (mejor.c.id === 'existencias') return { consulta: mejor.c.id, termino: concretas.join(' '), ignoradas: [] };
  // Se filtra por lo que sí aparece en los datos y se avisa de lo que no se pudo usar.
  const datos = norm(mejor.c.filas(o, rol).map(f => Object.values(f).join(' ')).join(' '));
  const sirven = concretas.filter(p => datos.includes(raiz(p)));
  return { consulta: mejor.c.id, termino: sirven.join(' '), ignoradas: concretas.filter(p => !sirven.includes(p)) };
}
