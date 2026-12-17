// Búsqueda determinista en el catálogo. La IA, cuando está, solo aporta palabras; el puntaje es de este código,
// así que nunca puede aparecer una pieza que no exista.
import { norm } from '../../domain/comun/texto';
import type { Producto } from '../../domain/planeacion/types';
import type { PiezaExtraida } from '../../infrastructure/ia/clienteIA';

const COMUNES = new Set(['para', 'por', 'los', 'las', 'del', 'que', 'una', 'uno', 'con', 'necesito', 'quiero', 'busco', 'ocupo', 'cliente', 'pieza', 'refaccion', 'montacargas', 'montacarga', 'equipo', 'favor', 'cotizar', 'cotizacion', 'precio', 'tiene', 'tienen', 'mi', 'su', 'es', 'se', 'como', 'esta', 'sin', 'buenas', 'buenos', 'dias', 'tardes', 'hola']);
const raiz = (t: string) => (t.length > 4 ? t.replace(/e?s$/, '') : t);

export const tokens = (texto: string): string[] =>
  [...new Set(norm(texto).split(/[^a-z0-9./-]+/).map(t => t.replace(/^[./-]+|[./-]+$/g, '')).filter(t => (t.length > 2 || /^\d+$/.test(t)) && !COMUNES.has(t)).map(raiz))];

export interface Coincidencia { producto: Producto; puntos: number }

/** Solo refacciones y llantas: los montacargas completos se venden por otro flujo. */
export function buscarPiezas(productos: Producto[], descripcion: string, ia?: PiezaExtraida | null, max = 5): Coincidencia[] {
  const propias = tokens(descripcion);
  const sugeridas = ia ? tokens([...ia.terminos, ia.medida, ia.marca, ia.modelo].join(' ')) : [];
  const buscadas = [...new Set([...propias, ...sugeridas])];
  if (!buscadas.length) return [];

  const puntuadas = productos.filter(p => p.activo && p.precio > 0 && p.categoria !== 'Equipo').map(p => {
    const nombre = tokens(p.nombre), familia = tokens(p.familia), uso = tokens(`${p.aplicacionTecnica} ${p.referenciaParte}`);
    // Por prefijo y no por texto contenido: "gas" no debe coincidir con "desgaste".
    const en = (lista: string[], t: string) => lista.some(x => x === t || (t.length > 3 && x.startsWith(t)) || (x.length > 3 && t.startsWith(x)));
    let puntos = 0;
    for (const t of buscadas) {
      if (t === norm(p.codigo)) puntos += 20;
      if (en(nombre, t)) puntos += /\d/.test(t) ? 5 : 4;
      else if (en(familia, t)) puntos += 2;
      if (en(uso, t)) puntos += 1;
    }
    // La marca o la familia sola no identifica una pieza; solo desempata.
    if (puntos >= 4 && ia && ia.familia === p.familia) puntos += 2;
    return { producto: p, puntos };
  }).filter(c => c.puntos >= 4).sort((a, b) => b.puntos - a.puntos || b.producto.disponible - a.producto.disponible);

  const corte = (puntuadas[0]?.puntos ?? 0) * 0.5;
  return puntuadas.filter(c => c.puntos >= corte).slice(0, max);
}
