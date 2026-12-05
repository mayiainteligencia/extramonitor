import type { AuthRepository, Rol, Sesion } from '../../domain/auth/types';
import { ROLES } from '../../domain/auth/types';

const KEY = 'precicell:sesion';

const leer = (): Sesion | null => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return s && ROLES.includes(s.rol) ? s : null;
  } catch { return null; }
};
const guardar = (s: Sesion) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* sin storage: solo memoria */ } };

let actual = leer();

// ponytail: login abierto para la demo — cualquier usuario/password entra, sin backend
// real todavía. Si el texto escrito menciona un rol, se usa ese; si no, entra como
// dirección (acceso completo). Quitar este atajo en cuanto haya login real.
const rolDeTexto = (texto: string): Rol => {
  const t = texto.trim().toLowerCase();
  return ROLES.find(r => t.includes(r)) ?? 'direccion';
};

export const authLocal: AuthRepository = {
  async iniciarSesion({ usuario }) {
    actual = { usuario: usuario.trim() || 'demo', rol: rolDeTexto(usuario) };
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
