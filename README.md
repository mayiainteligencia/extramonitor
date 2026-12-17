# extramonitor · rama `gitGuanajuato-dev`

Demo **L0** (datos de muestra, sin datos reales) de un asistente de IA que corre **en una sola computadora, sin llaves de API ni nube**, para una empresa de montacargas, refacciones y llantas de Guanajuato. Se llama «git» en este repositorio: es público y el nombre del cliente no va aquí.

> Esta rama no es el tablero de medios de otras ramas de `extramonitor`. El monitor de radio, el mapa de plazas y los mocks de medios no forman parte de esta demo (ver [Heredado de otras ramas](#heredado-de-otras-ramas)).

## Qué hace

| Función | Qué es de verdad | Dónde vive |
|---|---|---|
| **Asistente MAYIA** | Responde preguntas con **19 consultas** sobre inventario, pedidos, taller, rentas, mantenimientos, cobranza, prospectos, márgenes, equipos, movimientos, tarifas, cotizaciones y facturación. El modelo solo elige la consulta; el código obtiene los datos y calcula. | `frontendNewGen/src/application/asistente/`, `backend/ia/asistente.js` |
| **Widgets por respuesta** | De 1 a 3 widgets (indicador, barras, dona, línea o lista) según la pregunta. El modelo propone qué medir y cómo agruparlo, sin ver los datos; el código calcula y titula. | `frontendNewGen/src/application/asistente/widgets.ts` |
| **Comentario de la IA** | Texto breve sobre el resultado, aparte de la tabla. Se descarta si trae cifras sin respaldo, plazos con sentido contrario o afirma compatibilidad. | `frontendNewGen/src/domain/asistente/cifras.ts` |
| **Cotizador por foto o descripción** | Propone hasta 5 piezas del catálogo; una persona elige, confirma la compatibilidad y se crea un **borrador** de cotización. | `frontendNewGen/src/features/vistas/IdentificacionAsistida.tsx`, `backend/ia/imagenes.js` |
| **Modo básico** | Sin Ollama o sin backend, las preguntas y la descripción se resuelven por palabras clave, con aviso en pantalla. | `catalogoConsultas.ts` (`interpretarSinIA`) |
| **Registro de conversaciones** | Guarda cada pregunta en un archivo local por día para ver qué no supo contestar. | `backend/ia/conversaciones.js` |
| **Exportación a Excel** | Descarga una copia de los datos de muestra en 6 hojas. | `frontendNewGen/src/application/planeacion/exportarExcel.ts` |

## Qué es maqueta

- **Todos los datos** salen de `frontendNewGen/src/infrastructure/planeacion/mock.json` (`origen: simulado`) y los cambios del usuario viven en `localStorage` del navegador. No hay base de datos.
- **El inicio de sesión es abierto**: cualquier usuario y contraseña entran, y el rol se toma del texto escrito. Los permisos por rol se aplican en el navegador; sirven para la demo, no son seguridad.
- La pantalla del asistente indica «Datos de muestra».
- La búsqueda por foto solo se ha medido con dibujos sintéticos. El umbral `IMAGEN_UMBRAL=0.60` es provisional.

## Estructura real

```
backend/                     Node + Express, solo escucha en 127.0.0.1:3001
  app.js · index.js          rutas /api/ia/* y arranque
  ia/                        proveedor (Ollama), tareas de texto, fotos (DINOv2), registro
  scripts/                   indexar, evaluar, conversaciones
  pruebas/ia.test.js         11 pruebas (node --test)
  datos/                     fotos, modelos y registros; fuera de git, no subir
frontendNewGen/              React 19 + Vite + TypeScript, :5173
  src/domain/                reglas puras (cifras, cotización, navegación, roles)
  src/application/           consultas y widgets del asistente, cotizador, exportación
  src/infrastructure/        cliente de IA, store local, mock.json, login local
  src/features/ · src/ui/    pantallas y componentes
  scripts/ensayo.mjs         ensayo con el modelo real (28 preguntas)
COMO_CORRER.md               instalación y arranque
ENSAYO_DEMO.md               guía para correr el ensayo en la PC de la demo
docs/                        arquitectura, dominio, decisiones, marco teórico, verificación
CHANGELOG_DEV.md             bitácora
```

## Cómo correrla

Resumen (detalle y solución de errores en [COMO_CORRER.md](COMO_CORRER.md)):

```bash
ollama pull qwen3:8b
cd backend && npm install && cp .env.example .env && npm run indexar && npm start
cd frontendNewGen && npm install && npm run dev      # http://localhost:5173
```

Pruebas: `cd backend && npm test` · `cd frontendNewGen && npm test && npm run build`.

## Stack

React 19 · Vite 7 · TypeScript · vitest · Node ≥ 22 · Express 4 · Zod 4 · Ollama (`qwen3:8b`) · `@huggingface/transformers` (DINOv2-small, en CPU) · sharp · write-excel-file.

## Documentación

| Documento | Contenido |
|---|---|
| [docs/arquitectura.md](docs/arquitectura.md) | Componentes, flujos, endpoints, esquemas y variables de entorno |
| [docs/dominio.md](docs/dominio.md) | Modelo de datos de muestra, roles y secciones |
| [docs/decisiones.md](docs/decisiones.md) | Decisiones técnicas con contexto y consecuencias |
| [docs/marco-teorico.md](docs/marco-teorico.md) | Antecedentes, estado del arte, bases teóricas, conceptos, normativas y metodología |
| [docs/verificacion.md](docs/verificacion.md) | Pruebas, ensayo y qué requisito cubre cada una |
| [CHANGELOG_DEV.md](CHANGELOG_DEV.md) | Bitácora de cambios |

Los requerimientos (RF/RNF), reglas de negocio (RN) y casos de uso (CU) se mantienen fuera del repositorio porque describen al cliente. Aquí solo se citan sus identificadores.

## Heredado de otras ramas

Estos elementos están en el árbol pero **esta demo no los usa**. Conviene sacarlos antes de compartir el repositorio con terceros:

- `backend/monitorsol/` (monitor de radio en Python, solo `.pyc` y una base SQLite sin código fuente), `backend/datalab/` (ETL de inventario publicitario) y `backend/config/empresaConfig.js` (ficha de otra empresa; nadie la importa).
- Los logos de otras empresas en `frontendNewGen/assets/`.

## Reglas del repositorio

- Es **público**: no subir fotos del catálogo, archivos de `backend/datos/`, registros de conversaciones, `.env`, ni datos reales del cliente.
- Nivel `L0`: no usar esta demo como si leyera datos reales.
