import { join } from 'node:path';
import dotenv from 'dotenv';
import { crearApp } from './app.js';
import { crearRegistro } from './ia/conversaciones.js';
import { crearBuscadorImagenes, crearVectorizador } from './ia/imagenes.js';
import { crearProveedor } from './ia/proveedor.js';

const RAIZ = import.meta.dirname;
dotenv.config({ path: join(RAIZ, '.env'), quiet: true });

const dirDatos = join(RAIZ, 'datos');
const PORT = Number(process.env.PORT) || 3001;
const proveedor = crearProveedor();
const imagenes = crearBuscadorImagenes({
  dirDatos,
  umbral: Number(process.env.IMAGEN_UMBRAL) || undefined,
  vectorizar: crearVectorizador(join(dirDatos, 'modelos')),
});

const registro = crearRegistro({ dir: join(dirDatos, 'conversaciones'), activo: process.env.REGISTRAR_CONVERSACIONES !== 'false' });

// Solo esta computadora: el servicio no tiene autenticación y no debe quedar abierto a la red.
crearApp({ proveedor, imagenes, dirDatos, registro }).listen(PORT, '127.0.0.1', async () => {
  console.log(`Backend GID en http://localhost:${PORT}`);
  await proveedor.precargar();
  console.log(`Texto (${proveedor.nombre}): ${(await proveedor.estado()) ? 'listo' : 'no disponible, la app usará el modo básico'}`);
  if (registro.activo) await registro.purgar();
  console.log(`Registro de conversaciones: ${registro.activo ? 'activo en datos/conversaciones, se conservan 30 días (npm run conversaciones)' : 'apagado'}`);
  console.log(`Fotos indexadas de ${Object.keys(await imagenes.fotos()).length} producto(s)`);
});
