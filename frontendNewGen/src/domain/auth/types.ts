export type Rol = 'direccion' | 'comercial' | 'almacen' | 'operaciones' | 'tecnicos' | 'administracion';
export const ROLES: Rol[] = ['direccion', 'comercial', 'almacen', 'operaciones', 'tecnicos', 'administracion'];
export const NOMBRE_ROL: Record<Rol, string> = {
  direccion: 'Dirección', comercial: 'Comercial', almacen: 'Almacén e inventario', operaciones: 'Operaciones', tecnicos: 'Técnicos', administracion: 'Administración',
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
