// Capa de datos única del front: mock.json + los cambios del usuario, guardados
// en localStorage. Ningún componente importa mock.json directo — todos pasan
// por los selectores de aquí, para que "Restablecer datos" se vea consistente
// en toda la plataforma. Listo para swap a SGI/Auditor Legajo/Odoo/CONTPAQi real
// sin tocar domain/ ni features/. El SGI nacional sigue siendo el sistema oficial
// de horas — esta plataforma lo complementa, no lo sustituye.
import { useSyncExternalStore } from 'react';
import mockRaw from './mock.json';
import type { MockData, Version, EstadoVersion, Rol, BitacoraEntry, EstadoTecnico } from '../../domain/planeacion/types';
import { ACTOR_POR_ROL } from '../../domain/planeacion/types';

const mock = mockRaw as unknown as MockData;
export { mock };

const STORAGE_KEY = 'crowe:overrides';

export interface OverridesState {
  rol: Rol;
  bitacora: BitacoraEntry[];
  versionesExtra: Version[];
  versionEstados: Record<string, { estado: EstadoVersion; comentario?: string }>;
  rubroEstadoOverrides: Record<string, EstadoTecnico>;
}

const ESTADO_INICIAL: OverridesState = {
  rol: 'socia',
  bitacora: [],
  versionesExtra: [],
  versionEstados: {},
  rubroEstadoOverrides: {},
};

import { ROLES } from '../../domain/auth/types';

function cargar(): OverridesState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return ESTADO_INICIAL;
    const data = { ...ESTADO_INICIAL, ...JSON.parse(raw) };
    if (!ROLES.includes(data.rol)) data.rol = 'socia';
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

// ── Versiones (papeles de trabajo / aprobaciones) — registro versionable genérico ──
// Regla de control: la IA nunca aprueba conclusión técnica ni declara una revisión
// concluida — toda versión requiere esta llamada explícita, hecha por una persona.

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

// ── Rubros: avance de estado técnico ──
// Rojo del control de IA: declarar un rubro revisado/supervisado/cerrado es una
// conclusión técnica — siempre requiere esta llamada explícita hecha por una persona.

export function getRubros(o: OverridesState) {
  return mock.rubros.map(r => ({ ...r, estadoTecnico: o.rubroEstadoOverrides[r.id] ?? r.estadoTecnico }));
}

export function avanzarEstadoRubro(rubroId: string, nuevoEstado: EstadoTecnico) {
  const r = mock.rubros.find(x => x.id === rubroId);
  registrar(`${ACTOR_POR_ROL[estado.rol]} marcó "${r?.nombre ?? rubroId}" como ${nuevoEstado}, ${horaActual()}`);
  set({ rubroEstadoOverrides: { ...estado.rubroEstadoOverrides, [rubroId]: nuevoEstado } });
}
