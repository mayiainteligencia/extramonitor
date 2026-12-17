// Único punto de contacto con el backend de IA. Si algo falla devuelve null y la pantalla usa el modo básico.
export interface EstadoIA { texto: boolean; imagenes: boolean; modelo: string; fotos: Record<string, string>; registro?: boolean }
/** Lo que se guarda de cada pregunta en el registro local del backend (sin las tablas). */
export interface EntradaConversacion {
  rol: string; pregunta: string; modo: 'ia' | 'basico'; consulta: string | null; termino: string; resumen: string | null; total: number | null;
  sinCoincidencia: boolean; comentario: string | null; descartados: string[]; segundos: { consulta: number; widgets?: number | null; comentario: number | null };
  widgets?: { origen: 'ia' | 'defecto'; propuestas: string[] };
}
/** Propuesta del modelo; quien la calcula es application/asistente/widgets.ts. */
export interface PropuestaWidget {
  tipo: 'indicador' | 'barras' | 'dona' | 'linea' | 'lista'; medida: string; operacion: 'suma' | 'promedio' | 'maximo' | 'minimo'; agrupar: string; orden: 'mayor' | 'menor';
}
export interface CampoWidget { id: string; descripcion: string }
export interface PiezaExtraida { terminos: string[]; familia: string; medida: string; marca: string; modelo: string }
export interface CandidatoFoto { codigo: string; archivo: string; similitud: number }
export interface ResultadoFoto { coincidencia: boolean; mejorSimilitud: number; candidatos: CandidatoFoto[] }
export type Fila = Record<string, string | number>;

const ESTADO_APAGADO: EstadoIA = { texto: false, imagenes: false, modelo: '', fotos: {} };

async function post<T>(ruta: string, cuerpo: unknown, tiempoMs = 65_000): Promise<T | null> {
  try {
    const r = await fetch(`/api/ia/${ruta}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(tiempoMs),
    });
    return r.ok ? await r.json() as T : null;
  } catch {
    return null;
  }
}

export const clienteIA = {
  async estado(): Promise<EstadoIA> {
    try {
      const r = await fetch('/api/ia/estado', { signal: AbortSignal.timeout(5_000) });
      return r.ok ? await r.json() as EstadoIA : ESTADO_APAGADO;
    } catch {
      return ESTADO_APAGADO;
    }
  },
  interpretar: (pregunta: string, consultas: { id: string; descripcion: string }[]) =>
    post<{ consulta: string | null; termino: string }>('interpretar', { pregunta, consultas }),
  widgets: (pregunta: string, consulta: string, campos: { dimensiones: CampoWidget[]; medidas: CampoWidget[] }) =>
    // Espera corta: hay widgets por defecto y la persona no puede preguntar otra cosa mientras tanto.
    post<{ widgets: PropuestaWidget[] }>('widgets', { pregunta, consulta, ...campos }, 15_000),
  redactar: (pregunta: string, resumen: string, filas: Fila[], sinCifras = false) =>
    post<{ texto: string }>('redactar', { pregunta, resumen, filas, sinCifras }),
  /** Si el registro falla, la conversación sigue igual. Devuelve si quedó guardado, para el aviso en pantalla. */
  registrar: async (entrada: EntradaConversacion) => (await post<{ guardado: boolean }>('conversacion', entrada))?.guardado === true,
  extraerPieza: (descripcion: string, familias: string[]) =>
    post<PiezaExtraida>('extraer-pieza', { descripcion, familias }),

  /** Aquí sí se distingue el error: la persona necesita saber si su foto no sirvió. */
  async identificar(foto: File): Promise<ResultadoFoto> {
    let r: Response;
    try {
      r = await fetch('/api/ia/identificar', { method: 'POST', headers: { 'Content-Type': foto.type }, body: foto, signal: AbortSignal.timeout(60_000) });
    } catch {
      throw new Error('La búsqueda por foto no está disponible. Usa la descripción.');
    }
    const json = await r.json().catch(() => null);
    if (!r.ok || !json) throw new Error(json?.error ?? 'La búsqueda por foto no está disponible. Usa la descripción.');
    return json as ResultadoFoto;
  },
};
