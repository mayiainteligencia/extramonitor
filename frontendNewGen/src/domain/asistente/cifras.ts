// Control de cifras: todo número escrito por el modelo debe existir en los datos que recibió.
import { norm } from '../comun/texto';

const EN_LETRA: Record<string, number> = { dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, quince: 15, veinte: 20 };

// Numerales en letra que no se comparan: si el modelo los usa, su texto se descarta.
const NO_VERIFICABLES = /\b(dieci\w+|veinti\w+|trece|catorce|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa|cien|cientos?|\w+cient[oa]s|quinient[oa]s|mil|miles|millon(es)?|docenas?|mitad|dobles?|triples?)\b/;
// La compatibilidad la confirma una persona; el modelo no puede afirmarla ni aunque no use cifras.
const AFIRMACION_PROHIBIDA = /compatib|garantiz|\bles? queda (a|al|bien)\b|sirven? para/;

export function numerosDe(texto: string): number[] {
  const digitos = (texto.match(/\d+(?:,\d{3})*(?:\.\d+)?/g) ?? []).map(n => Number(n.replace(/,/g, '')));
  const letras = norm(texto).split(/[^a-z]+/).filter(p => Object.hasOwn(EN_LETRA, p)).map(p => EN_LETRA[p]);
  return [...digitos, ...letras];
}

/** ¿Se puede mostrar el texto del modelo? Solo si sus cifras tienen respaldo y no afirma compatibilidad. */
export function textoAceptable(texto: string, ...fuentes: string[]): boolean {
  const t = norm(texto);
  return !NO_VERIFICABLES.test(t) && !AFIRMACION_PROHIBIDA.test(t) && cifrasRespaldadas(texto, ...fuentes) && plazosRespaldados(texto, ...fuentes);
}

/** Las filas llegan ordenadas por urgencia: si el comentario señala «lo más urgente», debe incluir la primera. */
export function urgenciaRespaldada(texto: string, primera: string): boolean {
  return !/\bmas (urgentes?|importantes?|atrasad[oa]s?)\b|\bprioridad\b/.test(norm(texto)) || norm(texto).includes(norm(primera));
}

/** «Hace N días» y «en N días» deben aparecer con el mismo sentido en los datos: vencido no es lo mismo que por vencer. */
export function plazosRespaldados(texto: string, ...fuentes: string[]): boolean {
  const plazos = (t: string) => [...norm(t).matchAll(/\b(hace|en|dentro de|faltan?|quedan?)\s+(\d+)\s+dias?\b/g)].map(m => `${m[1] === 'hace' ? 'hace' : 'en'} ${m[2]}`);
  const validos = new Set(fuentes.flatMap(plazos));
  return plazos(texto).every(p => validos.has(p));
}

/** Detecta cifras que no están en la fuente. No detecta una cifra correcta atribuida al renglón equivocado:
 * por eso la respuesta siempre muestra también los renglones calculados por código. */
export function cifrasRespaldadas(texto: string, ...fuentes: string[]): boolean {
  const validas = new Set(fuentes.flatMap(numerosDe));
  return numerosDe(texto).every(n => validas.has(n));
}
