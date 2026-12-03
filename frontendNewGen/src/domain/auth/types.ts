export type Rol = 'socia' | 'supervisor' | 'auditor' | 'sistemas';
export const ROLES: Rol[] = ['socia', 'supervisor', 'auditor', 'sistemas'];
export const NOMBRE_ROL: Record<Rol, string> = {
  socia: 'Socia de oficina', supervisor: 'Supervisor/Gerente', auditor: 'Auditor', sistemas: 'Sistemas',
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
