import type { Rol } from '../../domain/auth/types';
import { textoAceptable, urgenciaRespaldada } from '../../domain/asistente/cifras';
import { clienteIA } from '../../infrastructure/ia/clienteIA';
import { consultasPermitidas, ejecutarConsulta, interpretarSinIA, type ResultadoConsulta } from './catalogoConsultas';

export interface RespuestaDatos { resultado: ResultadoConsulta | null; modoBasico: boolean; termino: string }

/** Paso 1: el modelo elige la consulta y el código la ejecuta. Sin modelo, se elige por palabras clave. */
export async function consultar(pregunta: string, rol: Rol, ia = clienteIA): Promise<RespuestaDatos> {
  const opciones = consultasPermitidas(rol).map(({ id, descripcion }) => ({ id, descripcion }));
  const r = opciones.length ? await ia.interpretar(pregunta, opciones) : null;
  const basica = r ? null : interpretarSinIA(pregunta, rol);
  const eleccion = r ?? basica;
  return {
    resultado: eleccion?.consulta ? ejecutarConsulta(eleccion.consulta, eleccion.termino, rol, undefined, basica?.ignoradas) : null,
    modoBasico: r === null,
    termino: eleccion?.termino ?? '',
  };
}

/** Paso 2: el modelo comenta lo ya calculado. Si no pasa el control de texto, o no hubo coincidencias, no se muestra. */
/** `descartados` recibe los textos que no pasaron el control, para el registro de conversaciones. */
export async function explicar(pregunta: string, r: ResultadoConsulta, ia = clienteIA, descartados: string[] = []): Promise<string | null> {
  if (r.sinCoincidencia || r.filas.length === 0) {
    console.info('[MAYIA] Sin comentario: la consulta no tuvo coincidencias.');
    return null;
  }
  // Si el primer texto no pasa el control, se pide uno sin cifras. El control es el mismo en ambos intentos.
  const primera = String(Object.values(r.filas[0])[0]).split(' · ')[0];
  for (const sinCifras of [false, true]) {
    const texto = (await ia.redactar(pregunta, r.resumen, r.filas, sinCifras))?.texto;
    if (!texto) {
      console.info('[MAYIA] Sin comentario: el backend no devolvió texto.');
      return null;
    }
    if (textoAceptable(texto, r.resumen, JSON.stringify(r.filas)) && urgenciaRespaldada(texto, primera)) return texto;
    console.info('[MAYIA] Comentario descartado por el control:', texto);
    descartados.push(texto.slice(0, 700));
  }
  return null;
}
