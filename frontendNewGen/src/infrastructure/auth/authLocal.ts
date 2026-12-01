import type { AuthRepository, Rol, Sesion } from '../../domain/auth/types';
import { ROLES } from '../../domain/auth/types';

const KEY = 'scandalo:sesion';

const leer = (): Sesion | null => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return s && ROLES.includes(s.rol) ? s : null;
  } catch { return null; }
};
const guardar = (s: Sesion) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* sin storage: solo memoria */ } };

let actual = leer();

// ponytail: usuarios mock hardcodeados, uno por rol — swap a backend real cuando exista.
const PASSWORD = '123456';
const USUARIOS: Record<string, Rol> = {
  'direccion@scandalo.mx': 'direccion',
  'comercial@scandalo.mx': 'comercial',
  'diseno@scandalo.mx': 'diseno',
  'operaciones@scandalo.mx': 'operaciones',
  'finanzas@scandalo.mx': 'finanzas',
};

export const authLocal: AuthRepository = {
  async iniciarSesion({ usuario, password }) {
    const email = usuario.trim().toLowerCase();
    const rol = USUARIOS[email];
    if (!rol || password !== PASSWORD) throw new Error('Usuario o contraseña incorrectos');
    actual = { usuario: email, rol };
    guardar(actual);
    return actual;
  },
  cambiarRol(rol: Rol) {
    if (!actual) return null;
    actual = { ...actual, rol };
    guardar(actual);
    return actual;
  },
  sesionActual: () => actual,
  cerrarSesion() { actual = null; try { localStorage.removeItem(KEY); } catch { /* noop */ } },
};
