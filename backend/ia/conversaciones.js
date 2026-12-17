// Registro local de las preguntas al asistente, para saber qué preguntan y qué no supo contestar.
// Se guarda solo en esta computadora (datos/ está fuera de git) y se apaga con REGISTRAR_CONVERSACIONES=false.
import { appendFile, mkdir, readdir, stat, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';

const texto = (max, min = 0) => z.string().min(min).max(max);
const segundos = z.number().min(0).max(600);

export const EntradaConversacion = z.object({
  rol: z.enum(['direccion', 'comercial', 'servicio', 'inventarios', 'administracion']),
  pregunta: texto(500, 1),
  modo: z.enum(['ia', 'basico']),
  consulta: texto(60).nullable(),
  termino: texto(120),
  resumen: texto(1000).nullable(),
  total: z.number().int().min(0).nullable(),
  sinCoincidencia: z.boolean(),
  comentario: texto(700).nullable(),
  descartados: z.array(texto(700)).max(2),
  // Opcionales: los registros anteriores a los widgets no los traen.
  widgets: z.object({ origen: z.enum(['ia', 'defecto']), propuestas: z.array(texto(200)).max(3) }).optional(),
  segundos: z.object({ consulta: segundos, widgets: segundos.nullable().optional(), comentario: segundos.nullable() }),
});

/** Fecha local (AAAA-MM-DD): un archivo por día, en el horario de la oficina y no en UTC. */
export const diaLocal = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const MAX_BYTES_DIA = 5 * 1024 * 1024;

/** Guarda una línea por pregunta. Devuelve si se guardó: el aviso en pantalla depende de eso. */
export function crearRegistro({ dir, activo, diasConservar = 30 }) {
  return {
    activo,
    async guardar(entrada) {
      if (!activo) return false;
      await mkdir(dir, { recursive: true });
      const ahora = new Date();
      const archivo = join(dir, `${diaLocal(ahora)}.jsonl`);
      // Tope por día para que un error o un abuso no llene el disco.
      if ((await stat(archivo).catch(() => null))?.size > MAX_BYTES_DIA) return false;
      await appendFile(archivo, `${JSON.stringify({ fecha: ahora.toISOString(), ...entrada })}\n`);
      return true;
    },
    /** Borra los días más viejos que `diasConservar`. Se llama al arrancar el backend. */
    async purgar(hoy = new Date()) {
      const limite = diaLocal(new Date(hoy.getTime() - diasConservar * 86_400_000));
      const archivos = await readdir(dir).catch(() => []);
      const viejos = archivos.filter(a => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(a) && a.slice(0, 10) < limite);
      await Promise.all(viejos.map(a => unlink(join(dir, a))));
      return viejos.length;
    },
  };
}
