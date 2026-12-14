import type { Rol } from '../../domain/auth/types';
import { textoAceptable } from '../../domain/asistente/cifras';
import { clienteIA } from '../../infrastructure/ia/clienteIA';
import { consultasPermitidas, ejecutarConsulta, interpretarSinIA, type ResultadoConsulta } from './catalogoConsultas';

export interface RespuestaDatos { resultado: ResultadoConsulta | null; modoBasico: boolean }

/** Paso 1: el modelo elige la consulta y el código la ejecuta. Sin modelo, se elige por palabras clave. */
export async function consultar(pregunta: string, rol: Rol, ia = clienteIA): Promise<RespuestaDatos> {
  const opciones = consultasPermitidas(rol).map(({ id, descripcion }) => ({ id, descripcion }));
  const r = opciones.length ? await ia.interpretar(pregunta, opciones) : null;
  const basica = r ? null : interpretarSinIA(pregunta, rol);
  const eleccion = r ?? basica;
  return {
    resultado: eleccion?.consulta ? ejecutarConsulta(eleccion.consulta, eleccion.termino, rol, undefined, basica?.ignoradas) : null,
    modoBasico: r === null,
  };
}

/** Paso 2: el modelo comenta lo ya calculado. Si no pasa el control de texto, o no hubo coincidencias, no se muestra. */
export async function explicar(pregunta: string, r: ResultadoConsulta, ia = clienteIA): Promise<string | null> {
  if (r.sinCoincidencia || r.filas.length === 0) return null;
  const texto = (await ia.redactar(pregunta, r.resumen, r.filas))?.texto;
  return texto && textoAceptable(texto, r.resumen, JSON.stringify(r.filas)) ? texto : null;
}
