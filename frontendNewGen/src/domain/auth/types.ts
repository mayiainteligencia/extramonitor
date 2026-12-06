export type Rol = 'direccion' | 'produccion' | 'operaciones' | 'compras' | 'ventas' | 'finanzas' | 'calidad' | 'tecnologia';
export const ROLES: Rol[] = ['direccion', 'produccion', 'operaciones', 'compras', 'ventas', 'finanzas', 'calidad', 'tecnologia'];
export const NOMBRE_ROL: Record<Rol, string> = {
  direccion: 'Dirección General', produccion: 'Producción', operaciones: 'Operaciones', compras: 'Compras y almacén', ventas: 'Ventas', finanzas: 'Finanzas', calidad: 'Calidad', tecnologia: 'Tecnología',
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
