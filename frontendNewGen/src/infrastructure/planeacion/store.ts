// Capa de datos única del front: mock.json + los cambios del usuario, guardados
// en localStorage. Ningún componente importa mock.json directo — todos pasan
// por los selectores de aquí, para que "Restablecer datos" se vea consistente
// en toda la plataforma. Listo para swap a Aspel/Excel/bases de datos reales
// sin tocar domain/ ni features/.
import { useSyncExternalStore } from 'react';
import mockRaw from './mock.json';
import type { MockData, Version, EstadoVersion, Rol, BitacoraEntry, EstadoOrdenProduccion, EstadoCompra, EstadoCotizacion } from '../../domain/planeacion/types';
import { ACTOR_POR_ROL } from '../../domain/planeacion/types';

const mock = mockRaw as unknown as MockData;
export { mock };

const STORAGE_KEY = 'temaplax:overrides';

export interface OverridesState {
  rol: Rol;
  bitacora: BitacoraEntry[];
  versionesExtra: Version[];
  versionEstados: Record<string, { estado: EstadoVersion; comentario?: string }>;
  ordenEstadoOverrides: Record<string, EstadoOrdenProduccion>;
  compraEstadoOverrides: Record<string, EstadoCompra>;
  cotizacionEstadoOverrides: Record<string, EstadoCotizacion>;
}

const ESTADO_INICIAL: OverridesState = {
  rol: 'direccion',
  bitacora: [],
  versionesExtra: [],
  versionEstados: {},
  ordenEstadoOverrides: {},
  compraEstadoOverrides: {},
  cotizacionEstadoOverrides: {},
};

import { ROLES } from '../../domain/auth/types';

function cargar(): OverridesState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return ESTADO_INICIAL;
    const data = { ...ESTADO_INICIAL, ...JSON.parse(raw) };
    if (!ROLES.includes(data.rol)) data.rol = 'direccion';
    return data;
  } catch {
    return ESTADO_INICIAL; // localStorage bloqueado o dato corrupto: arranca limpio
  }
}

function guardar(s: OverridesState) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch { /* ventana privada / cuota llena: solo memoria de esta sesión */ }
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

/** Hook de lectura: cualquier componente que llame esto se vuelve a pintar en cada cambio del store. */
export function useOverrides(): OverridesState {
  return useSyncExternalStore(subscribe, () => estado, () => estado);
}

export function resetearDatos() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
  estado = ESTADO_INICIAL;
  notificar();
}

const horaActual = () => new Date().toTimeString().slice(0, 5);

/** Escribe una línea en la bitácora de actividad, firmada por el rol activo. */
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

// ── Autorizaciones / decisiones (registro versionable genérico) ──
// Regla de control: la IA no libera programas ni autoriza compras o cotizaciones por su cuenta —
// toda versión requiere esta llamada explícita, hecha por una persona autorizada.

export function listaVersiones(o: OverridesState): Version[] {
  return [...mock.versiones, ...o.versionesExtra].map(v => {
    const ov = o.versionEstados[v.id];
    return ov ? { ...v, estado: ov.estado, comentarioResolucion: ov.comentario ?? v.comentarioResolucion } : v;
  });
}

export function crearPropuesta(input: { etiqueta: string; motivo: string; monto: number; contratoId?: string }): Version {
  const version: Version = {
    id: `v-${Date.now()}`,
    origen: 'mock',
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

/** "Restaurar": crea una versión NUEVA con el mismo contenido — nunca borra ni pisa la anterior. */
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

// ── Órdenes de producción: avance de etapa ──

export function getOrdenes(o: OverridesState) {
  return mock.ordenes.map(ord => ({ ...ord, estado: o.ordenEstadoOverrides[ord.id] ?? ord.estado }));
}

export function avanzarEstadoOrden(ordenId: string, nuevoEstado: EstadoOrdenProduccion) {
  registrar(`${ACTOR_POR_ROL[estado.rol]} movió la orden ${ordenId} a ${nuevoEstado}, ${horaActual()}`);
  set({ ordenEstadoOverrides: { ...estado.ordenEstadoOverrides, [ordenId]: nuevoEstado } });
}

// ── Compras: avance de estado ──

export function getCompras(o: OverridesState) {
  return mock.compras.map(c => ({ ...c, estado: o.compraEstadoOverrides[c.id] ?? c.estado }));
}

export function avanzarEstadoCompra(compraId: string, nuevoEstado: EstadoCompra) {
  registrar(`${ACTOR_POR_ROL[estado.rol]} movió la compra ${compraId} a ${nuevoEstado}, ${horaActual()}`);
  set({ compraEstadoOverrides: { ...estado.compraEstadoOverrides, [compraId]: nuevoEstado } });
}

// ── Cotizaciones: avance de estado ──

export function getCotizaciones(o: OverridesState) {
  return mock.cotizaciones.map(c => ({ ...c, estado: o.cotizacionEstadoOverrides[c.id] ?? c.estado }));
}

export function avanzarEstadoCotizacion(cotizacionId: string, nuevoEstado: EstadoCotizacion) {
  registrar(`${ACTOR_POR_ROL[estado.rol]} movió la cotización ${cotizacionId} a ${nuevoEstado}, ${horaActual()}`);
  set({ cotizacionEstadoOverrides: { ...estado.cotizacionEstadoOverrides, [cotizacionId]: nuevoEstado } });
}
