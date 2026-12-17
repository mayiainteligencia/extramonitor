# Verificación

Cubre la sección 12 de la plantilla MAYiA. Los identificadores `RF-xx` y `RNF-xx` están definidos en el documento privado de requerimientos (fuera del repositorio); aquí solo se citan.

## Pruebas automáticas

Corridas el 2026-12-17 durante esta documentación, sin modificar código:

| Prueba | Comando | Qué verifica | Resultado | Fecha |
|---|---|---|---|---|
| Backend | `cd backend && npm test` | Interpretar con consulta permitida y rechazo de una inventada; reintento ante JSON inválido; esquema sin límites de longitud; 503 con Ollama apagado; rechazo de solicitudes mal formadas; identificar (válida, dañada, otro tipo); mejor foto por producto y umbral; registro de conversaciones | 9 de 9 correctas | 2026-12-17 |
| Frontend | `cd frontendNewGen && npm test` | Permisos por rol; consultas, filtros y modo básico; plazos; correcciones del ensayo; las 8 consultas nuevas; control de cifras; búsqueda de piezas; importes y borrador de cotización; exportación a Excel | 33 de 33 correctas (3 archivos) | 2026-12-17 |
| Compilación | `cd frontendNewGen && npm run build` | `tsc -b` y `vite build` sin errores | Correcta; aviso de bundle mayor de 500 kB | 2026-12-17 |

Archivos de prueba: `backend/pruebas/ia.test.js`, `frontendNewGen/src/application/asistente/asistente.test.ts`, `frontendNewGen/src/application/cotizador/cotizador.test.ts`, `frontendNewGen/src/application/planeacion/exportarExcel.test.ts`.

## Ensayo con el modelo real

| Ensayo | Comando | Qué verifica | Resultado | Fecha |
|---|---|---|---|---|
| Elección de consulta (24 casos) | `cd frontendNewGen && npm run ensayo` | Que el modelo elija la consulta esperada para cada pregunta, que un rol sin permiso no obtenga datos, que lo ajeno («¿Cómo estará el clima mañana?») no se responda con datos, tiempos y estado de la GPU | **No corrido con los 24 casos.** El CHANGELOG reporta 16 de 16 con la versión anterior (2026-12-14); esa corrida no se reprodujo aquí | — |
| Fotos | `cd backend && npm run evaluar` | Pieza correcta en primer lugar y entre las 5; separación entre el parecido más bajo de una pieza del catálogo y el más alto de un objeto ajeno | **No medido con fotos reales.** Solo se reportan 3 de 3 con dibujos sintéticos | — |

Cómo leer el ensayo (de `ENSAYO_DEMO.md`): **OK / FALLA** solo comprueba que se eligió la consulta correcta; **no** confirma que el comentario de la IA sea cierto, eso se revisa a mano contra la tabla. «Comentario descartado» indica que el control funcionó.

## Criterios de aceptación de la demo (L0)

- Las 24 preguntas del ensayo eligen la consulta esperada con `qwen3:8b` en la PC de la demo, y cada comentario revisado a mano coincide con su tabla.
- La demo responde con el aviso «Modo básico» sin internet y con Ollama cerrado.
- Un rol sin permiso no obtiene datos de márgenes ni de secciones que no ve.
- Con fotos reales, `npm run evaluar` separa piezas del catálogo de objetos ajenos con un `IMAGEN_UMBRAL` que no cruce ambos valores.
- Un borrador de cotización solo se crea con compatibilidad confirmada por una persona.

## Requerimientos sin prueba o sin evidencia

Hasta que se confirmen los requerimientos con el cliente (el documento privado los marca como `Supuesto`), esto es lo que ya tiene prueba y lo que no:

| Tema | Cubierto por | Situación |
|---|---|---|
| Permisos por rol en consultas | `asistente.test.ts` (`permisos`) | Con prueba automática |
| Consultas y filtros en modo básico | `asistente.test.ts` | Con prueba automática |
| Control de cifras, plazos y urgencia | `asistente.test.ts` | Con prueba automática |
| Importes y borrador de cotización | `cotizador.test.ts` | Con prueba automática |
| Exportación a Excel | `exportarExcel.test.ts` | Con prueba automática; el botón **no se probó en navegador** |
| Proveedor de IA, reintentos, 503 | `ia.test.js` | Con prueba automática |
| Registro de conversaciones | `ia.test.js`, `asistente.test.ts` | Con prueba automática |
| Elección de consulta con el modelo real | `npm run ensayo` | Sin evidencia vigente (24 casos sin correr) |
| Búsqueda por foto con fotos reales | `npm run evaluar` | Sin evidencia |
| Búsqueda por foto de punta a punta en pantalla | — | Sin prueba automática; solo el recorrido manual del CHANGELOG |
| Modo básico en navegador (sin internet, Ollama cerrado) | — | Sin prueba automática; ensayo manual pendiente |
| Pantallas de cada rol (render) | — | Sin pruebas de componentes; solo `npm run build` |
| Consumo de GPU, RAM y latencia con varias personas a la vez (infraestructura) | — | Sin evidencia; solo una medición puntual de VRAM y tiempos en el CHANGELOG. Ver [arquitectura.md](arquitectura.md), sección 8 |
| Exclusión de datos del cliente del repositorio | — | Sin prueba automática; revisión manual |
