# Bitácora de Desarrollo (`CHANGELOG_DEV.md`) — extramonitor

> Registro cronológico inverso (lo más reciente arriba) de hitos técnicos, decisiones tomadas y deuda pendiente.
> El repositorio es público: no incluir datos de clientes, fotos ni llaves.

---

## 2026-12-17 — Widgets por respuesta en el asistente (rama: `gitGuanajuato-dev`)

- **Qué cambió:** cada respuesta trae de 1 a 3 widgets según la pregunta, encima de la tabla. El modelo propone qué medir, cómo agruparlo y con qué forma (`POST /api/ia/widgets`); el código valida, calcula en centavos y escribe títulos y cifras. El modelo no recibe los renglones. En modo básico, o si la propuesta no sirve, se usan los widgets definidos para la consulta. Detalle en DEC-12.
- **También:** la lista de barras dibuja valores negativos (una línea de negocio de la muestra está en pérdida); el registro de conversaciones guarda lo que propuso el modelo; el ensayo pasa de 24 a 28 preguntas y reporta los widgets; la conversación se desplaza a la última pregunta y no al final.
- **Verificado con:** 60 pruebas en frontend, 11 en backend y compilación; recorrido en navegador con un modelo simulado (escritorio, móvil y modo básico). Revisión adversarial: 0 bloqueantes y 5 importantes, corregidos.
- **Falta:** correr el ensayo con `qwen3:8b` en la PC de la demo. Hasta entonces no se sabe si el modelo propone buenos widgets ni cuánto tarda.
- **Límite conocido:** un widget usa una sola consulta; no cruza, por ejemplo, facturación con inventario.

---

## 2026-12-17 — Limpieza de ramas

- **Qué cambió:** el trabajo sigue en `gitGuanajuato-dev`, creada desde `gitGuanajuato-demo-ia` (`110a73d`). Se borraron `gitGuanajuato-demo-ia`, `docs/gitGuanajuato-demo-ia` (`3cedcc5`) y una rama de respaldo local con el mismo contenido. `gitGuanajuato` es la rama estable.
- **En otras copias del repositorio:** `git fetch --prune` y `git switch gitGuanajuato-dev`.

---

## 2026-12-17 — Apartado de infraestructura (rama: `gitGuanajuato-demo-ia`)

- **Qué cambió:** `docs/arquitectura.md` tiene una sección 8 de infraestructura: qué recurso usa cada proceso, VRAM calculada según peticiones simultáneas y requisitos para correr la demo. El dimensionamiento de producción y sus costos se documentaron fuera del repositorio (RNF-06).
- **Verificado con:** las mediciones vienen de este CHANGELOG y de `du -sh`; la VRAM es un cálculo que, sin margen, da 6.4 GB y coincide con los 6 a 7 GB medidos. No se midió RAM, arranque en frío ni concurrencia.
- **Por qué:** los datos de hardware estaban dispersos y no había un requisito de infraestructura.

---

## 2026-12-17 — Documentación de la rama (rama: `gitGuanajuato-demo-ia`)

- **Qué cambió:** se reescribieron `README.md` y `COMO_CORRER.md` a partir del código (los anteriores eran los de la rama de medios y describían carpetas que no existen aquí) y se agregó `docs/` con arquitectura e interfaces, dominio, decisiones (DEC-01 a DEC-11), marco teórico (6 apartados, con fuentes buscadas en línea; las no confirmadas van como «por verificar») y verificación. Los requerimientos, reglas y casos de uso del cliente se documentaron fuera del repositorio; aquí solo se citan sus identificadores.
- **Verificado con:** `npm test` en `backend` (9 de 9) y en `frontendNewGen` (33 de 33) y `npm run build` sin errores. No se corrió el ensayo con el modelo real ni la medición de fotos.
- **Por qué:** el README heredado afirmaba un monitor de radio y un tablero de medios que esta demo no tiene; un segundo desarrollador no habría podido levantarla con él.
- **Encontrado y sin resolver (no se tocó código):**
  - `backend/monitorsol/` (solo `.pyc` y SQLite), `backend/datalab/` y `backend/config/empresaConfig.js` son de otras ramas y no se usan aquí.
  - Quedan en el árbol logos de otras empresas y `frontendNewGen/tsconfig.tsbuildinfo`.
  - El nombre del cliente sigue en el código (claves de `localStorage`, nombres de archivos de logo y de la base de muestra, textos y tipos).
  - `ENSAYO_DEMO.md` menciona la tarjeta gráfica y el agente de la PC de la demo.

---

## 2026-12-15 — Más consultas y registro de conversaciones (rama: `gitGuanajuato-demo-ia`)

- **Pantalla del asistente:** con conversación activa, el encabezado ocupa una línea y la tabla muestra hasta 10 filas; las respuestas anteriores esconden su tabla tras "Ver tabla".
- **8 consultas nuevas (19 en total):** historial de un equipo, equipos por cliente, movimientos de almacén, trabajos adicionales, tarifas de renta, precio de prensado, cotizaciones y facturación. Mismas reglas: el modelo solo elige, el código calcula (sumas en centavos) y aplica el perfil (el margen previsto de las cotizaciones solo con permiso de costos).
- **Límite conocido:** no hay filtro por fecha. Movimientos y facturación dicen siempre el periodo que cubren, y la facturación tiene una columna de mes para preguntas como "¿cuánto facturamos en noviembre?". Si se pide "esta semana" en otra consulta, se avisa que no se filtró.
- **Facturación:** se desglosa por estatus (Pagada, Validada, Pendiente) sin llamarlas "emitidas", porque la pantalla de Facturación cuenta las `Pendiente` como por facturar. Falta confirmar con git qué significa cada estatus.
- **Registro de conversaciones:** `POST /api/ia/conversacion` guarda un archivo por día en `backend/datos/conversaciones/` (fuera de git) y `npm run conversaciones` lo resume. Se apaga con `REGISTRAR_CONVERSACIONES=false`; conserva 30 días y un máximo de 5 MB por día.
- **Verificado:** 33 pruebas en frontend, 9 en backend y compilación. Revisión adversarial: 2 bloqueantes y 2 importantes, corregidos. El ensayo pasa de 16 a 24 preguntas; falta correrlo con el modelo real.

---

## 2026-12-14 — Demo de IA local para git (rama: `gitGuanajuato-demo-ia`)

**Estado:** nivel `L0` (demo con datos de muestra). Primeras pruebas hechas con el modelo real; falta medir la búsqueda por foto. Instalación y arranque: sección 2 de [COMO_CORRER.md](COMO_CORRER.md).

- **Entregado:**
  - **Asistente MAYIA:** responde preguntas con 11 consultas (inventario, pedidos, taller, rentas, mantenimientos, cobranza, prospectos y márgenes). Antes solo abría secciones por palabras clave.
  - **Cotizador por foto o descripción:** propone hasta 5 piezas del catálogo; una persona elige, confirma la compatibilidad y se crea un borrador de cotización.
  - **Backend de IA local** (`/api/ia`): texto con Ollama y fotos con DINOv2. Se retiró de esta rama el chat con Gemini, hecho para otro cliente.
  - **Modo básico:** sin Ollama o sin backend, las preguntas y la búsqueda por descripción se resuelven por palabras clave, con aviso en pantalla.
  - `npm run indexar` prepara las fotos del catálogo y `npm run evaluar` mide los aciertos.

- **Cómo se reparte el trabajo:**

| Tarea | Quién la hace | Dónde |
| :--- | :--- | :--- |
| Entender la pregunta o la descripción | Modelo de texto, con respuesta validada por esquema | `backend/ia/asistente.js` |
| Obtener datos, permisos y cifras | Código | `frontendNewGen/src/application/asistente/catalogoConsultas.ts` |
| Comentar el resultado | Modelo de texto, con control de cifras | `frontendNewGen/src/domain/asistente/cifras.ts` |
| Buscar piezas por texto | Código; el modelo solo aporta palabras | `frontendNewGen/src/application/cotizador/buscarPiezas.ts` |
| Buscar piezas por foto | DINOv2 y similitud coseno | `backend/ia/imagenes.js` |
| Precio e IVA | Código, en centavos enteros | `frontendNewGen/src/domain/planeacion/cotizacion.ts` |
| Elegir la pieza y validar compatibilidad | Una persona | `frontendNewGen/src/features/vistas/IdentificacionAsistida.tsx` |

- **Verificado con:**
  - `npm test`: 26 pruebas en `frontendNewGen` y 8 en `backend`, todas correctas. `npm run build` sin errores.
  - Recorrido en navegador con Ollama simulado, con Ollama apagado y con el backend apagado, sin conexiones externas.
  - DINOv2 real en CPU: unos 67 ms por imagen en una Mac; después de descargarse carga sin internet.
  - Primera prueba con `qwen3:8b` en la RTX 4060: entre 6 y 7 GB de 8 en uso; unos 0.5 s para interpretar y 2 s o menos para redactar. Eligió bien la consulta en las preguntas de ensayo.
    Un comentario presentó un contrato vencido como por vencer; desde entonces los plazos van en palabras y se verifica su sentido.
  - Ensayo con `npm run ensayo`: 16 de 16 consultas correctas, 100% GPU, 0.5 s para interpretar y 1.7 s para redactar en promedio.
    La revisión manual de los comentarios encontró 5 respuestas engañosas (urgencia, fechas vencidas, margen, prospectos y total de la flota); corregidas, falta repetir el ensayo.
  - Foto: 3 de 3 aciertos con **dibujos sintéticos**. No dice nada sobre la precisión con fotos reales.
  - Revisión adversarial: 2 hallazgos bloqueantes, 5 importantes y 4 menores. Corregidos, salvo lo indicado en pendientes.

- **Decisiones rápidas:**
  - **Modelo local en vez de API:** no había llave disponible. El proveedor está aislado en `backend/ia/proveedor.js` para poder cambiarlo.
  - **Similitud de imágenes en vez de YOLO:** no requiere entrenar, y agregar una pieza es agregar sus fotos.
  - **El resumen del sistema siempre queda visible.** El comentario de la IA va aparte y se descarta si trae cifras sin respaldo o afirma compatibilidad.
  - **Permisos por código:** cada rol consulta solo las secciones de su menú; los márgenes requieren `puedeVerCostos`.
  - **El micrófono ya no se enciende solo:** el dictado del navegador puede enviar el audio a un servicio externo.
  - **Las cotizaciones guardan el total sin IVA**, como el resto de los datos de muestra.

- **Pendientes / Deuda técnica:**
  - [ ] Repetir las 11 consultas con `qwen3:8b` revisando cada comentario contra su tabla.
  - [ ] Tomar fotos reales, medir con `npm run evaluar` y ajustar `IMAGEN_UMBRAL` (0.60 es provisional).
  - [ ] Ensayar sin internet y con Ollama cerrado antes del jueves 17.
  - [ ] Opcional: resumen de diagnóstico y borrador de trabajo adicional.
- **Límites conocidos (resolver antes de un piloto `L1`):**
  - El control no detecta una cifra o un plazo correcto atribuido al renglón equivocado; por eso la tabla siempre acompaña al comentario. Para producción: que el modelo solo señale renglones y el código escriba los datos.
  - No hay flujo de autorización: cualquier perfil con acceso al cotizador puede pasar un borrador a "Enviada".
  - El inicio de sesión es abierto y los permisos se aplican en el navegador: sirven para la demo, no como seguridad.
  - Los datos viven en el navegador (`localStorage`), sin base de datos ni registro de las respuestas de la IA.

---

## 2026-12-14 — Exportación a Excel de git (rama: `gitGuanajuato`)
- **Entregado:**
  - Descarga de una copia en Excel de los datos del sistema, con la misma estructura de hojas que el archivo de muestra.
- **Verificado con:**
  - Pruebas automáticas, build y comparación de filas y encabezados en 6 hojas. El botón no se probó en navegador.
- **Decisiones rápidas:**
  - Solo descarga. La conexión con el Excel que usa el cliente se deja hasta revisar los detalles con ellos.
- **Pendientes / Deuda técnica:**
  - [ ] Definir con el cliente dónde vive su archivo, quién lo edita y cuál fuente manda si hay diferencias.
