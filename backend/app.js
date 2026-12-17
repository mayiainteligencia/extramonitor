import { join } from 'node:path';
import express from 'express';
import { EntradaConversacion } from './ia/conversaciones.js';
import { EntradaInterpretar, EntradaPieza, EntradaRedactar, EntradaWidgets, disenarWidgets, extraerPieza, interpretar, redactar } from './ia/asistente.js';
import { ErrorImagen } from './ia/imagenes.js';
import { ErrorIA } from './ia/proveedor.js';

const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'];

export function crearApp({ proveedor, imagenes, dirDatos, registro = null }) {
  const app = express();
  app.disable('x-powered-by');
  const json = express.json({ limit: '100kb' });

  const tarea = (esquema, fn) => async (req, res) => {
    const entrada = esquema.safeParse(req.body);
    if (!entrada.success) {
      console.error(`[ia] ${req.path}: solicitud inválida en ${entrada.error.issues.map(i => i.path.join('.')).join(', ')}`);
      return res.status(400).json({ error: 'Solicitud inválida' });
    }
    const inicio = Date.now();
    try {
      const salida = await fn(proveedor, entrada.data);
      console.log(`[ia] ${req.path}: listo en ${((Date.now() - inicio) / 1000).toFixed(1)} s`);
      res.json(salida);
    } catch (e) {
      // Sin el contenido de la pregunta: los registros no deben guardar datos de clientes.
      console.error(`[ia] ${req.path}: ${e instanceof ErrorIA ? e.message : e.name}`);
      res.status(503).json({ error: 'El modelo de texto no está disponible' });
    }
  };

  app.post('/api/ia/interpretar', json, tarea(EntradaInterpretar, interpretar));
  app.post('/api/ia/widgets', json, tarea(EntradaWidgets, disenarWidgets));
  app.post('/api/ia/redactar', json, tarea(EntradaRedactar, redactar));
  app.post('/api/ia/extraer-pieza', json, tarea(EntradaPieza, extraerPieza));

  // Nunca se escribe el contenido en la consola: solo va al archivo del día.
  app.post('/api/ia/conversacion', json, async (req, res) => {
    const entrada = EntradaConversacion.safeParse(req.body);
    if (!entrada.success) return res.status(400).json({ error: 'Solicitud inválida' });
    try {
      res.json({ guardado: (await registro?.guardar(entrada.data)) ?? false });
    } catch (e) {
      console.error(`[ia] conversacion: no se pudo guardar (${e.code ?? e.name})`);
      res.status(500).json({ error: 'No se pudo guardar' });
    }
  });

  app.post('/api/ia/identificar', express.raw({ type: TIPOS_IMAGEN, limit: '8mb' }), async (req, res) => {
    if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(415).json({ error: 'Envía una imagen JPG, PNG o WebP' });
    try {
      res.json(await imagenes.identificar(req.body));
    } catch (e) {
      console.error(`[ia] identificar: ${e.message}`);
      if (e instanceof ErrorImagen) return res.status(422).json({ error: e.message });
      res.status(503).json({ error: 'La búsqueda por foto no está disponible' });
    }
  });

  app.get('/api/ia/estado', async (_req, res) => {
    const [textoListo, fotos] = await Promise.all([proveedor.estado(), imagenes.fotos()]);
    res.json({ texto: textoListo, imagenes: Object.keys(fotos).length > 0, modelo: proveedor.nombre, fotos, registro: Boolean(registro?.activo) });
  });

  app.use('/api/ia/fotos', express.static(join(dirDatos, 'fotos'), { index: false, dotfiles: 'deny' }));
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  app.use((err, _req, res, _next) => {
    const status = err.status ?? 500;
    res.status(status).json({ error: status === 413 ? 'El archivo es demasiado grande (máximo 8 MB)' : 'No se pudo procesar la solicitud' });
  });
  return app;
}
