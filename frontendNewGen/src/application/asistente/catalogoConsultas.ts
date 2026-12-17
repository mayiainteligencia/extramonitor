// Lo que el asistente puede consultar. El modelo solo elige un id de esta lista; los datos, los permisos
// y las cifras los resuelve este código. No se incluyen contactos, teléfonos ni correos.
import type { Rol } from '../../domain/auth/types';
import { fmtMXNExacto } from '../../domain/comun/formato';
import { norm } from '../../domain/comun/texto';
import { diasEntre } from '../../domain/planeacion/metricas';
import { SECCIONES_POR_ROL } from '../../domain/navegacion/secciones';
import type { Fila } from '../../infrastructure/ia/clienteIA';
import { getOverridesSnapshot, mock, type OverridesState } from '../../infrastructure/planeacion/store';
import {
  alertasCalendario, alertasSeguimiento, catalogoMontacargas, cobranza, contratosConSemaforo, costeoPrecio, existenciasConSemaforo,
  facturasConDetalle, historialCronologicoEquipo, margenesPorServicioLinea, movimientosConDetalle, ordenesConDetalle,
  pedidosSeguimientoConDetalle, puedeVerCostos, recomendacionesReposicion, registroEquipoCliente, tarifariosRentaYPrensado,
  trabajosAdicionalesConDetalle,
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
const importeDe = (x: Fila, campo: string) => Number(String(x[campo]).replace(/[$,]/g, ''));

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
/** «noviembre 2026»: con la columna en palabras, «¿cuánto facturamos en noviembre?» se resuelve con el filtro normal. */
const mesDe = (fecha: string) => `${MESES[Number(fecha.slice(5, 7)) - 1]} ${fecha.slice(0, 4)}`;
/** El periodo se dice siempre: estas consultas no filtran por fecha y no deben parecer «de esta semana». */
const periodo = (filas: Fila[], campo: string) => {
  const f = filas.map(x => String(x[campo])).sort();
  return f.length ? (f[0] === f.at(-1) ? `del ${f[0]}` : `del ${f[0]} al ${f.at(-1)}`) : '';
};
const distintos = (filas: Fila[], campo: string) => new Set(filas.map(x => x[campo])).size;

/** Equipos de clientes y montacargas de la flota de renta, con su nombre para mostrar. */
const equiposConocidos = () => [
  ...mock.equipos.map(e => ({ id: e.id, nombre: `${e.marca} ${e.modelo} · ${e.serie}`, propietario: mock.clientes.find(c => c.id === e.clienteId)?.nombre ?? '—' })),
  ...mock.montacargasRenta.map(m => ({ id: m.id, nombre: `${m.marca} ${m.modelo} · ${m.serie}`, propietario: 'Flota de renta git' })),
];
const ABIERTAS = ['Borrador', 'Enviada'];
const SIN_EVENTOS = 'Sin servicios registrados';
const hoy = () => new Date().toISOString().slice(0, 10);
/** 0 = ya ocurrió, 1 = programado a futuro, 2 = equipo sin eventos. */
const orden = (x: Fila) => (x.evento === SIN_EVENTOS ? 2 : String(x.estado).endsWith('(próximo)') ? 1 : 0);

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
  {
    id: 'historial-equipo', ejemplo: '¿Qué servicios se le han hecho al TY-88214?', destino: 'ordenes:registro-equipo-cliente',
    descripcion: 'Historial de un montacargas o equipo por serie, marca o modelo: órdenes de servicio, hallazgos, mantenimientos y contratos de renta',
    claves: ['historial', 'historial del', 'historial de', 'bitacora', 'hoja de vida', 'se le ha hecho', 'se le han hecho', 'se le hizo', 'servicios del', 'servicios al'],
    // Primero lo ya ocurrido (lo más reciente arriba) y después lo programado; un equipo sin eventos sale con una fila
    // propia para no responder «no encontré» cuando la serie sí existe.
    filas: o => equiposConocidos().flatMap(e => {
      const eventos = historialCronologicoEquipo(e.id, o).map(ev => ({
        equipo: e.nombre, propietario: e.propietario, fecha: ev.fecha, evento: ev.titulo,
        estado: ev.fecha > hoy() ? `${ev.estado} (próximo)` : ev.estado,
      }));
      return eventos.length ? eventos : [{ equipo: e.nombre, propietario: e.propietario, fecha: '—', evento: SIN_EVENTOS, estado: '—' }];
    }).sort((a, b) => orden(a) - orden(b) || (orden(a) === 0 ? b.fecha.localeCompare(a.fecha) : a.fecha.localeCompare(b.fecha))),
    resumen: f => {
      const eventos = f.filter(x => x.evento !== SIN_EVENTOS);
      const pasados = eventos.filter(x => !String(x.estado).endsWith('(próximo)'));
      const proximos = eventos.filter(x => String(x.estado).endsWith('(próximo)'));
      if (distintos(f, 'equipo') > 1)
        return `${plural(eventos.length, 'evento', 'eventos')} de ${plural(distintos(eventos, 'equipo'), 'equipo', 'equipos')}: primero lo ya realizado, del más reciente al más antiguo, y al final lo programado. Indica la serie o el modelo para ver uno solo.`;
      if (!eventos.length) return `${f[0].equipo} (${f[0].propietario}) no tiene servicios registrados.`;
      return `${f[0].equipo} (${f[0].propietario}): ${plural(pasados.length, 'evento registrado', 'eventos registrados')}`
        + (pasados.length ? `; el más reciente es ${pasados[0].evento} (${pasados[0].fecha}, ${pasados[0].estado})` : '')
        + (proximos.length ? `. Próximo: ${proximos[0].evento} el ${proximos[0].fecha}` : '') + '.';
    },
  },
  {
    id: 'equipos-cliente', ejemplo: '¿Qué equipos tiene Logística Industrial?', destino: 'ordenes:registro-equipo-cliente',
    descripcion: 'Equipos o montacargas propiedad de cada cliente: marca, modelo, serie, combustible y horas de uso',
    claves: ['equipos tiene', 'equipos del cliente', 'equipos de', 'horas de uso', 'parque'],
    filas: () => registroEquipoCliente().sort((a, b) => a.cliente.localeCompare(b.cliente) || b.horasUso - a.horasUso)
      .map(e => ({ cliente: e.cliente, equipo: `${e.marca} ${e.modelo}`, serie: e.serie, combustible: e.tipoCombustible, horas_uso: e.horasUso })),
    resumen: f => distintos(f, 'cliente') === 1
      ? `${f[0].cliente} tiene ${plural(f.length, 'equipo registrado', 'equipos registrados')}.`
      : `${plural(f.length, 'equipo registrado', 'equipos registrados')} de ${plural(distintos(f, 'cliente'), 'cliente', 'clientes')}.`,
  },
  {
    id: 'movimientos', ejemplo: '¿Qué ha salido del almacén?', destino: 'inventarios:movimientos',
    descripcion: 'Movimientos de almacén: entradas y salidas de piezas, vales, qué entró o salió, cuándo y quién',
    claves: ['movimiento', 'entrada', 'salida', 'entro', 'salio', 'entrado', 'salido', 'vales', 'vale de', 'almacen', 'kardex'],
    filas: o => movimientosConDetalle(o).sort((a, b) => b.fecha.localeCompare(a.fecha)).map(m => ({
      vale: m.folioVale, fecha: m.fecha, tipo: m.tipoMovimiento, producto: `${m.productoId} · ${m.producto}`, cantidad: m.cantidad,
      referencia: m.referencia, contraparte: m.contraparte, responsable: m.responsable,
    })),
    resumen: f => `${plural(f.length, 'movimiento', 'movimientos')} ${periodo(f, 'fecha')}: ${f.filter(x => x.tipo === 'Entrada').length} entradas y ${f.filter(x => x.tipo === 'Salida').length} salidas.`,
  },
  {
    id: 'trabajos-adicionales', ejemplo: '¿Qué trabajos adicionales faltan por autorizar?', destino: 'ordenes:trabajos-adicionales',
    descripcion: 'Hallazgos del taller y trabajos adicionales que generan: monto y si están autorizados o pendientes de autorizar',
    claves: ['trabajo adicional', 'trabajos adicionales', 'trabajo extra', 'hallazgo', 'faltan por autorizar', 'autorizar', 'autorizacion'],
    filas: o => {
      const ordenes = ordenesConDetalle(o);
      return trabajosAdicionalesConDetalle().sort((a, b) => Number(b.estatus === 'Pendiente') - Number(a.estatus === 'Pendiente')).map(t => ({
        trabajo: t.descripcion, orden: t.ordenId, cliente: ordenes.find(x => x.id === t.ordenId)?.cliente ?? '—',
        hallazgo: mock.hallazgos.find(h => h.ordenId === t.ordenId)?.descripcion ?? '—', monto: fmtMXNExacto(t.monto), estatus: t.estatus,
      }));
    },
    resumen: f => {
      const pendientes = f.filter(x => x.estatus === 'Pendiente');
      return `${plural(f.length, 'trabajo adicional', 'trabajos adicionales')}; ${pendientes.length} pendientes de autorizar por ${sumaMXN(pendientes.map(x => importeDe(x, 'monto')))}.`;
    },
  },
  {
    id: 'tarifas-renta', ejemplo: '¿Cuánto cuesta rentar un Toyota 8FGU25?', destino: 'renta:tarifarios',
    descripcion: 'Tarifas o precios de renta de montacargas por día, semana o mes según el modelo',
    claves: ['tarifa', 'cuesta rentar', 'precio de renta', 'renta por', 'rentar un', 'por dia', 'por semana', 'por mes'],
    filas: () => [...tarifariosRentaYPrensado().renta].sort((a, b) => a.tarifaMes - b.tarifaMes).map(t => ({
      modelo: t.modelo, capacidad: t.capacidadLb, combustible: t.combustible,
      por_dia: fmtMXNExacto(t.tarifaDia), por_semana: fmtMXNExacto(t.tarifaSemana), por_mes: fmtMXNExacto(t.tarifaMes),
    })),
    resumen: f => (f.length === 1
      ? `Renta de ${f[0].modelo}: ${f[0].por_dia} por día, ${f[0].por_semana} por semana o ${f[0].por_mes} por mes.`
      : `Tarifas de renta de ${plural(f.length, 'modelo', 'modelos')}, de la más baja a la más alta por mes.`),
  },
  {
    id: 'precio-prensado', ejemplo: '¿Cuánto cuesta prensar una llanta 6.50-10?', destino: 'renta:tarifarios',
    descripcion: 'Precio del servicio de prensado de llantas según la medida',
    claves: ['prensado', 'prensar', 'prensa'],
    filas: () => tarifariosRentaYPrensado().prensado.map(t => ({
      medida: t.medida, tipo: `Llanta ${t.tipoLlanta.toLowerCase()}`, precio_sin_iva: fmtMXNExacto(t.precioSinIva), notas: t.notas,
    })),
    resumen: f => (f.length === 1
      ? `Prensado de llanta ${f[0].medida}: ${f[0].precio_sin_iva} sin IVA (${f[0].notas}).`
      : `Precios de prensado de ${plural(f.length, 'medida', 'medidas')}, sin IVA.`),
  },
  {
    id: 'cotizaciones', ejemplo: '¿Qué cotizaciones siguen sin cerrar?', destino: 'cotizador:generador-cotizacion',
    descripcion: 'Cotizaciones a clientes: productos, total, fecha y estatus (borrador, enviada, aceptada)',
    claves: ['cotizacion', 'cotizado', 'cotizamos', 'presupuesto', 'sin cerrar'],
    filas: (o, rol) => costeoPrecio(o)
      .sort((a, b) => Number(ABIERTAS.includes(b.estatus)) - Number(ABIERTAS.includes(a.estatus)) || b.fecha.localeCompare(a.fecha))
      .map(c => ({
        cotizacion: c.id, cliente: c.cliente, fecha: c.fecha, productos: c.items.map(i => `${i.cantidad} × ${i.productoId}`).join(', '),
        total_sin_iva: fmtMXNExacto(c.total), estatus: c.estatus,
        ...(puedeVerCostos(rol) ? { margen_previsto: `${c.margenPrevistoPct}%` } : {}),
      })),
    resumen: f => {
      const abiertas = f.filter(x => ABIERTAS.includes(String(x.estatus)));
      return `${plural(f.length, 'cotización', 'cotizaciones')}; ${abiertas.length} sin cerrar (borrador o enviada) por ${sumaMXN(abiertas.map(x => importeDe(x, 'total_sin_iva')))} sin IVA.`;
    },
  },
  {
    id: 'facturacion', ejemplo: '¿Cuánto facturamos en noviembre?', destino: 'facturacion:validacion-documental',
    descripcion: 'Facturas registradas: cuánto se facturó en un mes o periodo, a qué cliente y su estatus (pagada, validada o pendiente)',
    claves: ['facturamos', 'facturado', 'facturacion', 'facturas emitidas', 'vendimos', 'ventas'],
    filas: () => facturasConDetalle().filter(f => f.estatus !== 'Rechazada').sort((a, b) => b.fechaEmision.localeCompare(a.fechaEmision)).map(f => ({
      factura: f.id, cliente: f.cliente, emision: f.fechaEmision, mes: mesDe(f.fechaEmision),
      concepto: f.ordenId ? `Orden ${f.ordenId}` : f.contratoRentaId ? `Renta ${f.contratoRentaId}` : '—', importe: fmtMXNExacto(f.importe), estatus: f.estatus,
    })),
    resumen: f => {
      // Se desglosa con el estatus tal cual: «Pendiente» en la pantalla de Facturación significa por facturar,
      // así que no se presenta como facturado ni como cobrado.
      const porEstatus = [...new Set(f.map(x => String(x.estatus)))].sort()
        .map(e => { const g = f.filter(x => x.estatus === e); return `${e}: ${g.length} por ${sumaMXN(g.map(x => importeDe(x, 'importe')))}`; });
      return `${plural(f.length, 'factura registrada', 'facturas registradas')} ${periodo(f, 'emision')} por ${sumaMXN(f.map(x => importeDe(x, 'importe')))}. ${porEstatus.join('; ')}.`;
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

/** `filas` se recorta para la tabla y el comentario; `todas` son las mismas sin recortar, para calcular los widgets.
 * `sinFiltrar`: el modo básico no pudo usar parte de lo que se buscaba. */
export interface ResultadoConsulta { id: string; destino: string; resumen: string; filas: Fila[]; todas: Fila[]; total: number; sinCoincidencia: boolean; sinFiltrar?: boolean }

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
  return { id: c.id, destino: c.destino, resumen, filas: filas.slice(0, MAX_FILAS), todas: filas, total: filas.length, sinCoincidencia, sinFiltrar: ignoradas.length > 0 };
}

const COMUNES = new Set(['para', 'por', 'los', 'las', 'del', 'que', 'cual', 'cuales', 'cuanto', 'cuanta', 'cuantos', 'cuantas', 'tiene', 'tienen', 'una', 'uno', 'con', 'estan', 'esta', 'son', 'hay', 'tenemos', 'precio', 'cuesta', 'existencia', 'existencias', 'disponible', 'disponibles', 'donde', 'ubicacion', 'catalogo', 'pieza', 'piezas', 'producto', 'productos', 'dime', 'quiero', 'saber', 'mis', 'nos', 'hoy', 'mayor', 'mayores', 'menor', 'menores', 'mejor', 'mejores', 'alto', 'alta', 'bajo', 'baja', 'agotarse', 'agotado', 'agotados', 'agotadas', 'urge', 'urgente', 'urgentes', 'surtir', 'resurtir', 'llevan', 'pedido', 'pedidos', 'refaccion', 'refacciones', 'cliente', 'clientes', 'siguen', 'sigue', 'pendiente', 'pendientes', 'abierto', 'abiertos', 'abierta', 'abiertas', 'muestrame', 'dame', 'lista', 'mas', 'muy', 'linea', 'deja', 'como', 'cuando', 'quien', 'quienes', 'proximo', 'proximos', 'proximas', 'total', 'todo', 'todos', 'todas', 'sin', 'nuestro', 'nuestros', 'ahora', 'actualmente', 'ver', 'necesito', 'favor', 'servicios', 'equipo', 'equipos', 'montacargas', 'han', 'hizo']);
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
