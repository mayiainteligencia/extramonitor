import { norm } from '../comun/texto';
import type { Destino } from '../navegacion/secciones';

export interface Respuesta { texto: string; irA?: string }

const VERBOS_NAV = ['ve al', 've a', 'ir al', 'ir a', 'entra', 'llevame', 'vamos a', 'abre', 'abrir'];

// Solo navega y orienta. Las preguntas sobre datos las atiende application/asistente/responderPregunta.
export function responder(texto: string, secciones: Destino[]): Respuesta {
  const t = norm(texto);
  const sub = secciones.filter(s => s.id.includes(':')).find(s => [s.titulo, ...s.alias].some(a => t.includes(norm(a))));
  const mencionada = sub ?? secciones.find(s => !s.id.includes(':') && [s.titulo, s.id, ...s.alias].some(a => t.includes(norm(a))));
  if (mencionada && VERBOS_NAV.some(v => new RegExp(`\\b${v}\\b`).test(t))) {
    return { texto: `Abriendo ${mencionada.titulo}.`, irA: mencionada.id };
  }
  const lista = secciones.filter(s => !s.id.includes(':')).map(s => s.titulo).join(', ');
  return { texto: `Puedo llevarte a: ${lista}. Di, por ejemplo, «ve a ${secciones[0]?.titulo ?? 'inicio'}».` };
}
