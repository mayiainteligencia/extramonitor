export type Rol = 'direccion' | 'comercial' | 'servicio' | 'contabilidad';
export const ROLES: Rol[] = ['direccion', 'comercial', 'servicio', 'contabilidad'];
export const NOMBRE_ROL: Record<Rol, string> = {
  direccion: 'Dirección', comercial: 'Comercial', servicio: 'Servicio y entregables', contabilidad: 'Contabilidad externa',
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
