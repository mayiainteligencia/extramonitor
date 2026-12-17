# Cómo correr el proyecto

Son **3 procesos** independientes. Hay que tener los 3 corriendo a la vez.

| # | Servicio        | Carpeta              | Puerto | Tecnología        |
|---|-----------------|----------------------|--------|-------------------|
| 1 | Monitor (audio) | `backend/monitorsol` | 8001   | Python / FastAPI  |
| 2 | Backend IA      | `backend`            | 3001   | Node / Express / Ollama |
| 3 | Frontend        | `frontend`           | 5173   | React / Vite      |

El front (Vite) hace proxy:
- `/api/monitor/*` → `localhost:8001/monitor/*` (servicio Python)
- `/api/ia/*` → `localhost:3001` (Node)
- WebSocket → directo, sin proxy. URL en `VITE_MONITOR_WS_URL`
  (`frontend/.env`), default `ws://localhost:8001`

---

## 1. Monitor Python (monitorsol) — puerto 8001

```bash
cd backend/monitorsol
source venv/bin/activate
export SSL_CERT_FILE=/Library/Frameworks/Python.framework/Versions/3.12/etc/openssl/cert.pem
export REQUESTS_CA_BUNDLE=/Library/Frameworks/Python.framework/Versions/3.12/etc/openssl/cert.pem
uvicorn main:app --host 0.0.0.0 --port 8001
```

- **NO uses `--reload`**: el código está como `.pyc` sin fuente (sourceless) y el reloader falla al re-importar.
- Comandos en **líneas separadas**, no todo pegado en una sola línea.
- Verifica: http://localhost:8001/docs debe dar 200.

### ⚠️ El source `.py` no existe (solo `.pyc`)
El código fuente del monitor nunca se subió a git; solo quedaron los `.pyc` compilados
(Python 3.12). La app fue reconstruida extrayéndolos del commit `44633bd4` como módulos
sourceless. Estructura actual:

```
backend/monitorsol/
├── main.pyc
├── config.pyc
├── api/{monitor_routes,websocket}.pyc
├── core/{keyword_detector,session_manager,stream_capture,transcriber}.pyc
├── db/{__init__,models,testigos_repo}.pyc + testigos.sqlite
└── venv/
```

Si los `.pyc` se borran, recuperarlos así (desde la raíz del repo):

```bash
C=44633bd4
for f in $(git ls-tree -r --name-only $C -- backend/monitorsol | grep 'cpython-312.pyc'); do
  rel=${f#backend/monitorsol/}
  dest="backend/monitorsol/$(echo "$rel" | sed 's#__pycache__/##; s#\.cpython-312##')"
  mkdir -p "$(dirname "$dest")"
  git show "$C:$f" > "$dest"
done
git show "$C:backend/monitorsol/db/testigos.sqlite" > backend/monitorsol/db/testigos.sqlite
```

> Para **editar** el monitor necesitas el `.py` real (de otra máquina/backup). Con `.pyc` solo se ejecuta.

### Rutas que expone (bajo `/monitor`)
`POST /monitor/start` · `DELETE /monitor/stop/{sesion_id}` · `GET /monitor/sessions` · `GET /monitor/testigos` · `WS /ws/{sesion_id}` · `GET /health`

---

## 2. Backend Node (IA de la demo git) — puerto 3001

En esta rama el backend ya no usa Gemini ni llaves de API: el texto lo atiende un modelo local
en Ollama y las fotos se comparan con DINOv2 en el procesador. **Los datos del tablero son de muestra.**

### Instalación (una sola vez, con internet)
Requiere Node.js 22 o posterior y [Ollama](https://ollama.com).

```bash
ollama pull qwen3:8b
cd backend
npm install
cp .env.example .env        # en Windows: copy .env.example .env
npm run indexar             # descarga DINOv2 (~90 MB) y genera el índice de fotos
cd ../frontendNewGen
npm install
```

Si `ollama ps` no muestra `100% GPU` o responde lento: `ollama pull qwen3:4b` y `OLLAMA_MODEL=qwen3:4b` en `.env`.

### Fotos del catálogo
Van en `backend/datos/` (fuera de git; **no subirlas, el repositorio es público**). La carpeta lleva el código del producto:

```
backend/datos/fotos/ROD-0003/1.jpg        3 o 4 por pieza, en distintos ángulos
backend/datos/pruebas/ROD-0003/a.jpg      otra foto de la misma pieza, solo para medir
backend/datos/pruebas/NINGUNO/x.jpg       objetos que no están en el catálogo
```

Solo JPG, PNG o WebP (las HEIC de iPhone hay que convertirlas). Después de agregar fotos:

```bash
npm run indexar
npm run evaluar             # aciertos y valores para ajustar IMAGEN_UMBRAL en .env
```

### Arrancar la demo (dos terminales)
```bash
cd backend && npm start
cd frontendNewGen && npm run dev
```

Abrir la dirección que muestra Vite. `http://localhost:3001/api/ia/estado` indica si el texto y las fotos están listos.

### Antes de presentar
- Correr `npm run ensayo` en `frontendNewGen`: hace 24 preguntas al modelo y guarda un resumen. Guía para un agente: [ENSAYO_DEMO.md](ENSAYO_DEMO.md).
- Probar una vez **sin internet** y otra con **Ollama cerrado**: debe seguir respondiendo con el aviso "Modo básico".
- El dictado por voz usa el servicio del navegador y requiere internet; sin él, escribir.
- "Restablecer demo" (Datos e integración → Fuentes) borra los borradores creados en los ensayos.

### Registro de conversaciones
Cada pregunta al asistente se guarda en `backend/datos/conversaciones/AAAA-MM-DD.jsonl`, solo en esta PC y fuera de git. Se guardan la pregunta, la consulta elegida, el resumen, el comentario de la IA, los textos que rechazó el control y los tiempos; las tablas no. Mientras está activo, la pantalla del asistente lo indica.

```bash
cd backend && npm run conversaciones                      # todo el registro
cd backend && npm run conversaciones -- --desde 2026-12-17
```

La sección "Sin consulta" es la lista de preguntas que el asistente no supo contestar: de ahí salen las siguientes consultas. Para apagarlo: `REGISTRAR_CONVERSACIONES=false` en `backend/.env`. Guarda lo que la persona escriba: no compartir los archivos. Al arrancar, el backend borra los de más de 30 días; cada día tiene un tope de 5 MB.

### Pruebas
```bash
cd backend && npm test
cd frontendNewGen && npm test && npm run build
```

---

## 3. Frontend — puerto 5173

```bash
cd frontend
npm install              # solo la primera vez
cp .env.example .env     # solo si el monitor no está en localhost:8001
npm run dev
```

Abre http://localhost:5173

El proxy está en `frontend/vite.config.ts`. Si reinicias el front, toma la config nueva.

---

## Errores comunes

| Error | Causa | Solución |
|-------|-------|----------|
| El asistente dice "Modo básico" | Ollama cerrado, modelo sin descargar o backend apagado | `ollama list` y revisar lo que imprime `npm start` |
| "Búsqueda por foto no disponible" | No hay fotos indexadas | Agregar fotos y `npm run indexar` |
| `[vite] http proxy error /api/monitor/... ECONNREFUSED` | El monitor Python (:8001) no está corriendo | Levanta el proceso 1 |
| `[vite] http proxy error /api/ia ECONNREFUSED` | El Node (:3001) no está corriendo | Levanta el proceso 2 (solo afecta a la IA) |
| El WebSocket no conecta en producción | `VITE_MONITOR_WS_URL` sin definir | Ponla en `frontend/.env` apuntando al monitor real |
| `uvicorn: Could not import module main` | Faltan los `.pyc` o no activaste el venv | `source venv/bin/activate` y revisa la sección de recuperar `.pyc` |
| uvicorn falla al guardar/recargar | Usaste `--reload` con módulos sourceless | Corre sin `--reload` |
