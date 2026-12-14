// Capa de datos única del front: mock.json + los cambios del usuario, guardados
// en localStorage. Ningún componente importa mock.json directo — todos pasan
// por los selectores de aquí, para que "Restablecer datos" se vea consistente
// en toda la plataforma.
import { useSyncExternalStore } from 'react';
import mockRaw from './mock.json';
import type {
  BitacoraEntry,
  Cotizacion,
  EstadoVersion,
  EstatusCotizacion,
  EstatusInventarioExcel,
  EstatusOrden,
  EstatusPedidoSeguimiento,
  MockData,
  MovimientoInventario,
  PedidoSeguimiento,
  Producto,
  Rol,
  Version,
} from '../../domain/planeacion/types';
import { calcularImportes } from '../../domain/planeacion/cotizacion';
import { ACTOR_POR_ROL } from '../../domain/planeacion/types';
import { ROLES } from '../../domain/auth/types';

const mock = mockRaw as unknown as MockData;
export { mock };

const STORAGE_KEY = 'gid:overrides:v2';

export interface OverridesState {
  rol: Rol;
  bitacora: BitacoraEntry[];
  versionesExtra: Version[];
  versionEstados: Record<string, { estado: EstadoVersion; comentario?: string }>;
  ordenEstadoOverrides: Record<string, EstatusOrden>;
  cotizacionEstadoOverrides: Record<string, EstatusCotizacion>;
  pedidoEstadoOverrides: Record<string, EstatusPedidoSeguimiento>;
  valesExtra: MovimientoInventario[];
  productosExtra: Producto[];
  cotizacionesExtra: Cotizacion[];
}

const ESTADO_INICIAL: OverridesState = {
  rol: 'direccion',
  bitacora: [],
  versionesExtra: [],
  versionEstados: {},
  ordenEstadoOverrides: {},
  cotizacionEstadoOverrides: {},
  pedidoEstadoOverrides: {},
  valesExtra: [],
  productosExtra: [],
  cotizacionesExtra: [],
};

function cargar(): OverridesState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return ESTADO_INICIAL;
    const data = { ...ESTADO_INICIAL, ...JSON.parse(raw) };
    if (!ROLES.includes(data.rol)) data.rol = 'direccion';
    return data;
  } catch {
    return ESTADO_INICIAL;
  }
}

function guardar(s: OverridesState) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch { /* noop */ }
}

let estado = cargar();
const listeners = new Set<() => void>();
const notificar = () => listeners.forEach(l => l());

function set(patch: Partial<OverridesState>) {
  estado = { ...estado, ...patch };
  guardar(estado);
  notificar();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useOverrides(): OverridesState {
  return useSyncExternalStore(subscribe, () => estado, () => estado);
}

export function getOverridesSnapshot(): OverridesState {
  return estado;
}

export function resetearDatos() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
  estado = ESTADO_INICIAL;
  notificar();
}

const horaActual = () => new Date().toTimeString().slice(0, 5);

function registrar(mensaje: string) {
  const entry: BitacoraEntry = {
    id: `bit-${Date.now()}-${Math.round(Math.random() * 1e4)}`,
    fecha: new Date().toISOString(),
    autor: ACTOR_POR_ROL[estado.rol],
    rol: estado.rol,
    mensaje,
  };
  estado = { ...estado, bitacora: [entry, ...estado.bitacora].slice(0, 200) };
}

export function getBitacora(o: OverridesState, limite = 50): BitacoraEntry[] {
  return o.bitacora.slice(0, limite);
}

export function setRol(rol: Rol) {
  set({ rol });
}

export function listaVersiones(o: OverridesState): Version[] {
  return [...mock.versiones, ...o.versionesExtra].map(v => {
    const ov = o.versionEstados[v.id];
    return ov ? { ...v, estado: ov.estado, comentarioResolucion: ov.comentario ?? v.comentarioResolucion } : v;
  });
}

export function crearPropuesta(input: { etiqueta: string; motivo: string; monto: number; contratoId?: string }): Version {
  const version: Version = {
    id: `v-${Date.now()}`,
    origen: 'simulado',
    contratoId: input.contratoId,
    etiqueta: input.etiqueta,
    motivo: input.motivo,
    autor: ACTOR_POR_ROL[estado.rol],
    rol: estado.rol,
    fecha: new Date().toISOString().slice(0, 10),
    hora: horaActual(),
    estado: 'pendiente',
    delta_inversion: input.monto,
  };
  registrar(`${ACTOR_POR_ROL[estado.rol]} registró "${input.etiqueta}", ${horaActual()}`);
  set({ versionesExtra: [...estado.versionesExtra, version] });
  return version;
}

export function setEstadoVersion(id: string, nuevoEstado: EstadoVersion, comentario?: string) {
  const v = listaVersiones(estado).find(x => x.id === id);
  registrar(`${ACTOR_POR_ROL[estado.rol]} ${nuevoEstado === 'aprobada' ? 'aprobó' : 'rechazó'} "${v?.etiqueta ?? id}"${comentario ? ` — "${comentario}"` : ''}, ${horaActual()}`);
  set({ versionEstados: { ...estado.versionEstados, [id]: { estado: nuevoEstado, comentario } } });
}

export function restaurarVersion(id: string): Version {
  const v = listaVersiones(estado).find(x => x.id === id)!;
  const version: Version = {
    ...v,
    id: `v-${Date.now()}`,
    etiqueta: `${v.etiqueta} (restaurada)`,
    motivo: `Restaurada desde "${v.etiqueta}"`,
    autor: ACTOR_POR_ROL[estado.rol],
    rol: estado.rol,
    fecha: new Date().toISOString().slice(0, 10),
    hora: horaActual(),
    estado: 'pendiente',
    comentarioResolucion: undefined,
    restaurada_de: v.id,
  };
  registrar(`${ACTOR_POR_ROL[estado.rol]} restauró "${v.etiqueta}", ${horaActual()}`);
  set({ versionesExtra: [...estado.versionesExtra, version] });
  return version;
}

export function getOrdenes(o: OverridesState) {
  return mock.ordenes.map(op => ({ ...op, estatus: o.ordenEstadoOverrides[op.id] ?? op.estatus }));
}

export function avanzarEstatusOrden(ordenId: string, nuevoEstatus: EstatusOrden) {
  registrar(`${ACTOR_POR_ROL[estado.rol]} movió la orden ${ordenId} a ${nuevoEstatus}, ${horaActual()}`);
  set({ ordenEstadoOverrides: { ...estado.ordenEstadoOverrides, [ordenId]: nuevoEstatus } });
}

export function getCotizaciones(o: OverridesState) {
  return [...o.cotizacionesExtra, ...mock.cotizaciones].map(c => ({ ...c, estatus: o.cotizacionEstadoOverrides[c.id] ?? c.estatus }));
}

export function avanzarEstatusCotizacion(cotizacionId: string, nuevoEstatus: EstatusCotizacion) {
  registrar(`${ACTOR_POR_ROL[estado.rol]} movió la cotización ${cotizacionId} a ${nuevoEstatus}, ${horaActual()}`);
  set({ cotizacionEstadoOverrides: { ...estado.cotizacionEstadoOverrides, [cotizacionId]: nuevoEstatus } });
}

/** Borrador desde el cotizador visual. Precio, IVA, margen y existencia salen del catálogo; exige que una persona
 * haya revisado la compatibilidad. Siempre nace como Borrador. */
export function crearCotizacionBorrador(input: { productoId: string; clienteId: string; cantidad: number; compatibilidadRevisada: boolean }): Cotizacion {
  if (!input.compatibilidadRevisada) throw new Error('Falta la revisión de compatibilidad por una persona');
  if (!mock.clientes.some(c => c.id === input.clienteId)) throw new Error('Selecciona un cliente');
  const prod = getProductos(estado).find(p => p.id === input.productoId && p.activo);
  if (!prod) throw new Error('El producto no existe en el catálogo');
  // `total` se guarda sin IVA, igual que las demás cotizaciones de la muestra.
  const { subtotal } = calcularImportes(prod.precio, input.cantidad, mock.parametros.ivaPct);
  const cotizacion: Cotizacion = {
    id: `COT${mock.cotizaciones.length + estado.cotizacionesExtra.length + 1}`,
    solicitudId: null,
    clienteId: input.clienteId,
    items: [{ productoId: prod.id, cantidad: input.cantidad, precioUnitario: prod.precio }],
    total: subtotal,
    margenPrevistoPct: Math.round(((prod.precio - prod.costoUnitario) / prod.precio) * 100),
    validaInventario: prod.disponible >= input.cantidad,
    fecha: new Date().toISOString().slice(0, 10),
    estatus: 'Borrador',
    origen: 'simulado',
  };
  registrar(`${ACTOR_POR_ROL[estado.rol]} creó el borrador ${cotizacion.id} (${input.cantidad} × ${prod.codigo}) con compatibilidad revisada, ${horaActual()}`);
  set({ cotizacionesExtra: [cotizacion, ...estado.cotizacionesExtra] });
  return cotizacion;
}

// ── Seguimiento de pedidos (SEGUIMIENTO_PEDIDOS) ──

const APARTA_POR_ESTATUS = new Map(mock.parametros.reglasEstatusPedido.map(r => [r.estatus, r.apartaStock]));

export function getPedidosSeguimiento(o: OverridesState): PedidoSeguimiento[] {
  return mock.pedidosSeguimiento.map(p => {
    const estatus = o.pedidoEstadoOverrides[p.id] ?? p.estatus;
    const apartaStock = APARTA_POR_ESTATUS.get(estatus) ?? false;
    return { ...p, estatus, apartaStock };
  });
}

export function avanzarEstatusPedido(pedidoId: string, nuevoEstatus: EstatusPedidoSeguimiento) {
  registrar(`${ACTOR_POR_ROL[estado.rol]} movió el pedido ${pedidoId} a ${nuevoEstatus}, ${horaActual()}`);
  set({ pedidoEstadoOverrides: { ...estado.pedidoEstadoOverrides, [pedidoId]: nuevoEstatus } });
}

// ── Movimientos / Vales de almacén y Catálogo reactivo ──

export function getMovimientos(o: OverridesState): MovimientoInventario[] {
  return [...o.valesExtra, ...mock.movimientosInventario];
}

export function getProductos(o: OverridesState): Producto[] {
  const baseMap = new Map<string, Producto>();
  mock.productos.forEach(p => baseMap.set(p.codigo, p));
  o.productosExtra.forEach(p => baseMap.set(p.codigo, p));

  const extraEntradas = new Map<string, number>();
  const extraSalidas = new Map<string, number>();
  o.valesExtra.forEach(m => {
    if (m.tipoMovimiento === 'Entrada') extraEntradas.set(m.productoId, (extraEntradas.get(m.productoId) ?? 0) + m.cantidad);
    if (m.tipoMovimiento === 'Salida') extraSalidas.set(m.productoId, (extraSalidas.get(m.productoId) ?? 0) + m.cantidad);
  });

  const apartados = new Map<string, number>();
  getPedidosSeguimiento(o).forEach(p => {
    if (p.apartaStock && p.tipoVenta !== 'Prensado de llantas' && p.tipoVenta !== 'Renta') {
      apartados.set(p.productoId, (apartados.get(p.productoId) ?? 0) + p.cantidad);
    }
  });

  return Array.from(baseMap.values()).map(p => {
    const ent = p.entradas + (extraEntradas.get(p.id) ?? 0);
    const sal = p.salidas + (extraSalidas.get(p.id) ?? 0);
    const stock = Math.max(0, p.existenciaInicial + ent - sal);
    const apartadoPedidos = apartados.get(p.id) ?? 0;
    const disponible = Math.max(0, stock - apartadoPedidos);
    const estatusExcel: EstatusInventarioExcel = disponible === 0 ? 'SIN EXISTENCIA' : disponible <= p.stockMinimo ? 'REORDENAR' : 'OK';
    return {
      ...p,
      entradas: ent,
      salidas: sal,
      stock,
      apartadoPedidos,
      disponible,
      estatusExcel,
      valorInventarioCosto: Math.round(stock * p.costoUnitario * 100) / 100,
    };
  });
}

export function registrarValeAlmacen(input: {
  productoId: string;
  tipoMovimiento: 'Entrada' | 'Salida';
  cantidad: number;
  referencia: string;
  contraparte: string;
  recibidoPor: string;
  notas?: string;
}): MovimientoInventario {
  const consecutivo = mock.movimientosInventario.length + estado.valesExtra.length + 1;
  const folioVale = `VALE-${String(consecutivo).padStart(4, '0')}`;
  const prod = getProductos(estado).find(p => p.id === input.productoId);
  const stockAntes = prod?.stock ?? 0;
  const existenciaResultante = input.tipoMovimiento === 'Entrada'
    ? stockAntes + input.cantidad
    : Math.max(0, stockAntes - input.cantidad);

  const nuevo: MovimientoInventario = {
    id: `MOV-${String(consecutivo).padStart(4, '0')}`,
    folioVale,
    productoId: input.productoId,
    tipoMovimiento: input.tipoMovimiento,
    cantidad: input.cantidad,
    fecha: new Date().toISOString().slice(0, 10),
    referencia: input.referencia.trim() || folioVale,
    contraparte: input.contraparte.trim() || 'Mostrador GID',
    responsable: ACTOR_POR_ROL[estado.rol],
    entregadoPor: input.tipoMovimiento === 'Salida' ? ACTOR_POR_ROL[estado.rol] : (input.contraparte.trim() || 'Proveedor'),
    recibidoPor: input.recibidoPor.trim() || ACTOR_POR_ROL[estado.rol],
    ordenId: input.referencia.startsWith('OT-') ? input.referencia : null,
    existenciaResultante,
    notas: input.notas?.trim() || `${input.tipoMovimiento} registrada en vivo`,
    origen: 'simulado',
  };

  registrar(`${ACTOR_POR_ROL[estado.rol]} emitió ${folioVale} (${input.tipoMovimiento} de ${input.cantidad} × ${input.productoId}), ${horaActual()}`);
  set({ valesExtra: [nuevo, ...estado.valesExtra] });
  return nuevo;
}

export function importarProductosDemo(nuevos: Producto[]) {
  if (!nuevos.length) return;
  registrar(`${ACTOR_POR_ROL[estado.rol]} importó ${nuevos.length} producto(s) desde plantilla CSV/Excel, ${horaActual()}`);
  const map = new Map<string, Producto>();
  estado.productosExtra.forEach(p => map.set(p.codigo, p));
  nuevos.forEach(p => map.set(p.codigo, p));
  set({ productosExtra: Array.from(map.values()) });
}
