// Proveedor de IA desacoplado: el resto del backend solo conoce generarJSON() y estado().
// Cambiar de Ollama a una API de pago es agregar otra fábrica aquí, sin tocar las rutas.
import { z } from 'zod';

export class ErrorIA extends Error {}

/** Los límites de longitud complican la gramática de Ollama; se quitan del esquema enviado y los sigue validando Zod. */
export function esquemaParaModelo(esquema) {
  return JSON.parse(JSON.stringify(z.toJSONSchema(esquema), (k, v) => (['minLength', 'maxLength', '$schema'].includes(k) ? undefined : v)));
}

export function crearProveedorOllama({
  url = 'http://127.0.0.1:11434',
  modelo = 'qwen3:8b',
  tiempoMs = 30_000,
  fetchFn = fetch,
} = {}) {
  async function llamar(sistema, usuario, jsonSchema) {
    const res = await fetchFn(`${url}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(tiempoMs),
      body: JSON.stringify({
        model: modelo,
        stream: false,
        think: false,
        keep_alive: '1h',
        format: jsonSchema,
        options: { temperature: 0, num_ctx: 8192, num_predict: 500 },
        messages: [{ role: 'system', content: sistema }, { role: 'user', content: usuario }],
      }),
    });
    if (!res.ok) throw new ErrorIA(`Ollama respondió ${res.status}`);
    return (await res.json())?.message?.content ?? '';
  }

  return {
    nombre: `ollama:${modelo}`,

    /** Devuelve un objeto ya validado con el esquema Zod, o lanza ErrorIA. Reintenta una vez si el JSON no cumple. */
    async generarJSON({ sistema, usuario, esquema }) {
      const jsonSchema = esquemaParaModelo(esquema);
      for (let intento = 0; intento < 2; intento++) {
        let contenido;
        try {
          contenido = await llamar(sistema, usuario, jsonSchema);
        } catch (e) {
          throw e instanceof ErrorIA ? e : new ErrorIA('No se pudo contactar al modelo local');
        }
        try {
          const r = esquema.safeParse(JSON.parse(contenido));
          if (r.success) return r.data;
        } catch { /* JSON inválido: se reintenta */ }
      }
      throw new ErrorIA('El modelo no devolvió una respuesta válida');
    },

    async estado() {
      try {
        const res = await fetchFn(`${url}/api/tags`, { signal: AbortSignal.timeout(2_000) });
        if (!res.ok) return false;
        const { models = [] } = await res.json();
        return models.some(m => m.name === modelo || m.name === `${modelo}:latest`);
      } catch {
        return false;
      }
    },

    /** Carga el modelo en la GPU al arrancar para que la primera pregunta no espere. */
    async precargar() {
      try {
        await fetchFn(`${url}/api/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(120_000),
          body: JSON.stringify({ model: modelo, keep_alive: '1h', options: { num_ctx: 8192 } }),
        });
      } catch { /* sin Ollama la app funciona en modo básico */ }
    },
  };
}

export function crearProveedor(env = process.env) {
  const tipo = env.AI_PROVIDER || 'ollama';
  if (tipo !== 'ollama') throw new Error(`AI_PROVIDER no soportado: ${tipo}`);
  return crearProveedorOllama({ url: env.OLLAMA_URL || undefined, modelo: env.OLLAMA_MODEL || undefined });
}
