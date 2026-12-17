# Cómo correr la demo (rama `gitGuanajuato-demo-ia`)

Son **2 procesos** más Ollama. Todo corre en la misma computadora y no usa llaves de API.

| # | Servicio | Carpeta | Puerto | Tecnología |
|---|---|---|---|---|
| 0 | Modelo de texto | (Ollama, fuera del repo) | 11434 | Ollama + `qwen3:8b` |
| 1 | Backend de IA | `backend` | 3001 (solo 127.0.0.1) | Node / Express / DINOv2 |
| 2 | Frontend | `frontendNewGen` | 5173 | React / Vite |

El front hace proxy de `/api/ia/*` hacia `http://127.0.0.1:3001` (`frontendNewGen/vite.config.ts`). Si cambias `PORT` en `backend/.env`, cambia también ese proxy.

## 1. Instalación (una sola vez, con internet)

Requiere Node.js 22 o posterior y [Ollama](https://ollama.com).

```bash
ollama pull qwen3:8b
cd backend
npm install
cp .env.example .env        # en Windows: copy .env.example .env
npm run indexar             # genera el índice de fotos; descarga DINOv2 (~90 MB) al procesar la primera
cd ../frontendNewGen
npm install
```

Si `ollama ps` no muestra `100% GPU` o responde lento: `ollama pull qwen3:4b` y `OLLAMA_MODEL=qwen3:4b` en `backend/.env`.

Sin fotos en `backend/datos/fotos/`, `npm run indexar` escribe un índice vacío (no descarga el modelo) y la búsqueda por foto queda apagada; lo demás funciona. Para que el modelo quede disponible sin internet, hay que indexar al menos una foto con conexión.

## 2. Fotos del catálogo

Van en `backend/datos/` (fuera de git; **no subirlas, el repositorio es público**). Cada carpeta lleva el **código** del producto:

```
backend/datos/fotos/ROD-0003/1.jpg        3 o 4 por pieza, en distintos ángulos
backend/datos/pruebas/ROD-0003/a.jpg      otra foto de la misma pieza, solo para medir
backend/datos/pruebas/NINGUNO/x.jpg       objetos que no están en el catálogo
```

Solo JPG, PNG o WebP (las HEIC de iPhone hay que convertirlas). Una misma foto nunca va en `fotos` y en `pruebas`. Después de agregar fotos:

```bash
cd backend
npm run indexar
npm run evaluar             # aciertos y similitudes para ajustar IMAGEN_UMBRAL en .env
```

## 3. Arrancar (dos terminales)

```bash
cd backend && npm start
cd frontendNewGen && npm run dev
```

Abre la dirección que muestra Vite (http://localhost:5173). `http://localhost:3001/api/ia/estado` indica si el texto y las fotos están listos. En el login cualquier usuario y contraseña entran; si el usuario menciona un rol (`direccion`, `comercial`, `servicio`, `inventarios`, `administracion`) entra con ese perfil.

## 4. Variables de entorno

Archivo `backend/.env` (se crea con `cp .env.example .env`). El frontend no usa variables.

| Variable | Para qué sirve |
|---|---|
| `AI_PROVIDER` | Proveedor de texto. Solo existe `ollama`. |
| `OLLAMA_URL` | Dirección de Ollama (por defecto, el equipo local). |
| `OLLAMA_MODEL` | Modelo de texto (`qwen3:8b`; alterno `qwen3:4b`). |
| `IMAGEN_UMBRAL` | Parecido mínimo (0 a 1) para proponer piezas por foto. Provisional. |
| `REGISTRAR_CONVERSACIONES` | `false` apaga el registro local de preguntas. |
| `PORT` | Puerto del backend. |

## 5. Antes de presentar

- `npm run ensayo` en `frontendNewGen`: hace 24 preguntas al modelo real y guarda `ensayo-resultado.md`. Guía para quien lo corra en otra PC: [ENSAYO_DEMO.md](ENSAYO_DEMO.md).
- Probar una vez **sin internet** y otra con **Ollama cerrado**: debe seguir respondiendo con el aviso «Modo básico».
- El dictado por voz usa el servicio del navegador y requiere internet; sin él, escribir.
- «Restablecer demo» (Datos e integración → Fuentes) borra los borradores y vales creados durante los ensayos.

## 6. Registro de conversaciones

Cada pregunta al asistente se guarda en `backend/datos/conversaciones/AAAA-MM-DD.jsonl`, solo en esta PC y fuera de git. Se guardan la pregunta, la consulta elegida, el resumen, el comentario de la IA, los textos que rechazó el control y los tiempos; las tablas no. Mientras está activo, la pantalla del asistente lo indica.

```bash
cd backend && npm run conversaciones                      # todo el registro
cd backend && npm run conversaciones -- --desde 2026-12-17
```

La sección «Sin consulta» lista las preguntas que el asistente no supo contestar. Guarda lo que la persona escriba: no compartir los archivos. Al arrancar, el backend borra los de más de 30 días; cada día tiene un tope de 5 MB.

## 7. Pruebas

```bash
cd backend && npm test
cd frontendNewGen && npm test && npm run build
```

## Errores comunes

| Síntoma | Causa | Solución |
|---|---|---|
| El asistente dice «Modo básico» | Ollama cerrado, modelo sin descargar o backend apagado | `ollama list` y revisar lo que imprime `npm start` |
| «Búsqueda por foto no disponible» | No hay fotos indexadas | Agregar fotos y `npm run indexar` |
| `[vite] http proxy error /api/ia ECONNREFUSED` | El backend (:3001) no está corriendo | `cd backend && npm start` (afecta solo a la IA) |
| `npm run indexar` omite fotos o falla al descargar el modelo | Formato no soportado, o sin internet en la primera foto | Usar JPG, PNG o WebP; correrlo una vez con internet, después carga sin conexión |
| La foto subida da error 422 o 413 | Archivo dañado (422) o de más de 8 MB (413) | Usar otra foto JPG, PNG o WebP más ligera |

## Heredado de otras ramas (no se usa aquí)

El árbol conserva `backend/monitorsol/` (monitor de radio en Python, solo `.pyc` sin código fuente) y `backend/datalab/` (ETL de inventario publicitario). Pertenecen a otras ramas de `extramonitor` y esta demo no los arranca ni los necesita. Las instrucciones para correr el monitor están en la rama que lo usa.
