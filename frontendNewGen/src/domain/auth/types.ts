export type Rol = 'direccion' | 'comercial' | 'operaciones' | 'administracion';
export const ROLES: Rol[] = ['direccion', 'comercial', 'operaciones', 'administracion'];
export const NOMBRE_ROL: Record<Rol, string> = {
  direccion: 'Dirección', comercial: 'Comercial', operaciones: 'Operaciones', administracion: 'Administración',
};

export interface Sesion { usuario: string; rol: Rol }

export interface Credenciales { usuario: string; password: string }

/** Puerto: la UI y los casos de uso solo conocen esto, no cómo se guarda la sesión. */
export interface AuthRepository {
  iniciarSesion(c: Credenciales): Promise<Sesion>;
  cambiarRol(rol: Rol): Sesion | null;
  sesionActual(): Sesion | null;
  cerrarSesion(): void;
}
