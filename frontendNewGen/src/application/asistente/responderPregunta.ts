import type { Rol } from '../../domain/auth/types';
import { textoAceptable, urgenciaRespaldada } from '../../domain/asistente/cifras';
import { clienteIA } from '../../infrastructure/ia/clienteIA';
import { CONSULTAS, consultasPermitidas, ejecutarConsulta, interpretarSinIA, type ResultadoConsulta } from './catalogoConsultas';
import { calcularWidgets, camposDisponibles, describirPropuesta, sePuedeGraficar, widgetsPorDefecto, type Widget } from './widgets';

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

export interface WidgetsRespuesta { widgets: Widget[]; origen: 'ia' | 'defecto'; propuestas: string[] }

/** Paso 2: el modelo propone los widgets con los nombres de los campos, sin ver los datos, y el código los calcula.
 * Si no contesta o ninguna propuesta sirve, se usan los de la consulta. */
export async function proponerWidgets(pregunta: string, r: ResultadoConsulta, ia = clienteIA): Promise<WidgetsRespuesta> {
  // Si no hay nada que graficar, no se gasta una llamada al modelo.
  if (!sePuedeGraficar(r)) return { widgets: [], origen: 'defecto', propuestas: [] };
  const consulta = CONSULTAS.find(c => c.id === r.id)?.descripcion ?? r.id;
  const propuestas = (await ia.widgets(pregunta, consulta, camposDisponibles(r)))?.widgets ?? [];
  const widgets = calcularWidgets(propuestas, r);
  if (!widgets.length) console.info('[MAYIA] Widgets por defecto:', propuestas.length ? 'ninguna propuesta del modelo se pudo usar.' : 'el backend no devolvió propuestas.');
  return { widgets: widgets.length ? widgets : widgetsPorDefecto(r), origen: widgets.length ? 'ia' : 'defecto', propuestas: propuestas.map(describirPropuesta) };
}

/** Paso 3: el modelo comenta lo ya calculado. Si no pasa el control de texto, o no hubo coincidencias, no se muestra. */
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
