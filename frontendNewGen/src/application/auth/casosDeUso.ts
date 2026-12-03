import type { AuthRepository, Credenciales } from '../../domain/auth/types';

export const crearCasosDeUsoAuth = (repo: AuthRepository) => ({
  // ponytail: sin validación — login abierto para la demo, igual que authLocal.
  iniciarSesion: (c: Credenciales) => repo.iniciarSesion(c),
  cambiarRol: repo.cambiarRol,
  sesionActual: repo.sesionActual,
  cerrarSesion: repo.cerrarSesion,
});
