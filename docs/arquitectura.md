# Arquitectura e interfaces

Cubre las secciones 7 (arquitectura) y 9 (interfaces) de la plantilla MAYiA. Nivel de madurez: **L0**.

## 1. Componentes

```mermaid
flowchart TB
  subgraph Navegador
    F[frontendNewGen :5173<br/>React + Vite]
    LS[(localStorage<br/>sesión y cambios)]
  end
  subgraph Misma PC
    B[backend Node :3001<br/>solo 127.0.0.1]
    O[Ollama :11434<br/>qwen3:8b]
    D[DINOv2-small<br/>en CPU, dentro del backend]
    FS[(backend/datos<br/>fotos, índice, registros)]
  end
  F -->|/api/ia/* proxy de Vite| B
  F --- LS
  B -->|HTTP /api/chat| O
  B --> D
  B --> FS
```

| Componente | Qué hace | Dónde corre | Crítico / frágil |
|---|---|---|---|
| `frontendNewGen` | Pantallas por rol, asistente, cotizador, exportación. Toda la lógica de datos y permisos. | Navegador, `:5173` | Crítico: aquí se calculan cifras y permisos. |
| `backend/app.js` | Rutas `/api/ia/*`, validación con Zod, errores genéricos. | Node, `127.0.0.1:3001` | Sin autenticación: no debe abrirse a la red. |
| `backend/ia/proveedor.js` | Único contacto con Ollama. `generarJSON()` valida contra un esquema Zod y reintenta una vez. | Dentro del backend | Cambiar de proveedor es agregar otra fábrica. |
| `backend/ia/asistente.js` | Los cuatro prompts: interpretar, diseñar widgets, redactar, extraer pieza. | Dentro del backend | Los prompts mencionan el giro del cliente en español. |
| `backend/ia/imagenes.js` | Vectoriza fotos con DINOv2 y compara por coseno contra `datos/indice-fotos.json`. | CPU, dentro del backend | Frágil: el umbral es provisional y no hay fotos reales medidas. |
| `backend/ia/conversaciones.js` | Registro JSONL por día, con purga a 30 días y tope de 5 MB por día. | Disco local | Guarda lo que la persona escriba. |
| `mock.json` + `store.ts` | Datos de muestra y cambios del usuario (`localStorage`). | Navegador | Maqueta: sin base de datos. |

Dependencias externas en ejecución: ninguna después de la instalación. En la instalación hace falta internet para `ollama pull` y para descargar DINOv2 la primera vez.

## 2. Pregunta al asistente

El modelo **elige**; el código **consulta, filtra por rol y calcula**; el modelo **propone los widgets** y el código **los calcula**; el modelo **comenta** lo ya calculado; el código **controla** el comentario.

```mermaid
sequenceDiagram
  actor U as Usuario
  participant F as Front
  participant B as Backend
  participant M as Ollama
  U->>F: Pregunta
  F->>F: Consultas permitidas para el rol
  F->>B: POST /api/ia/interpretar
  B->>M: Elegir consulta + término (JSON con esquema)
  M-->>B: {consulta, termino}
  B-->>F: Consulta elegida
  F->>F: ejecutarConsulta (datos y cifras)
  F-->>U: Resumen y tabla
  F->>B: POST /api/ia/widgets
  B->>M: Proponer widgets (nombres de campos, sin datos)
  M-->>B: {widgets}
  F->>F: calcularWidgets (validar, agrupar, sumar, titular)
  F-->>U: Widgets propuestos, o los de la consulta
  F->>B: POST /api/ia/redactar
  B->>M: Comentar (sin calcular)
  M-->>B: {texto}
  F->>F: Control de cifras, plazos, urgencia, compatibilidad
  F-->>U: Comentario, o nada si no pasa el control
  F->>B: POST /api/ia/conversacion
```

Si `interpretar` falla (Ollama apagado, backend caído, JSON inválido dos veces), el front devuelve `null` y usa `interpretarSinIA` (palabras clave): **modo básico**, con aviso en pantalla. Si el modelo elige una consulta que el rol no tiene permitida, no se ejecuta (`ejecutarConsulta` solo busca entre `consultasPermitidas`).

Los widgets (`application/asistente/widgets.ts`) se calculan con todas las filas filtradas, no solo con las que se ven en la tabla. `CAMPOS` declara, para cada consulta, qué se puede medir y agrupar y qué se muestra por defecto: una consulta nueva debe agregarse ahí (lo exige una prueba). Reglas en DEC-12.

El control del comentario (`domain/asistente/cifras.ts`) lo descarta si: usa un numeral en letra que no puede verificar, afirma compatibilidad, escribe una cifra o un plazo («hace N días», «en N días») que no está en los datos, o dice «lo más urgente» sin incluir el primer renglón. Si el primer texto no pasa, se pide uno sin cifras; si tampoco pasa, no se muestra comentario. **Límite conocido:** no detecta una cifra correcta atribuida al renglón equivocado; por eso la tabla siempre se muestra.

## 3. Cotizador por foto o descripción

```mermaid
flowchart LR
  A[Foto] -->|POST /api/ia/identificar| B[DINOv2 + coseno]
  C[Descripción] -->|POST /api/ia/extraer-pieza| D[Términos y familia]
  C --> E[buscarPiezas: puntaje determinista]
  D --> E
  B --> F[Hasta 5 candidatas del catálogo]
  E --> F
  F --> G{Persona elige pieza,<br/>cliente y cantidad}
  G --> H[Confirma compatibilidad]
  H --> I[calcularImportes en centavos]
  I --> J[Borrador de cotización]
```

- Con foto, las candidatas salen del índice; con descripción, de `buscarPiezas` (el modelo solo aporta palabras, así que nunca aparece una pieza fuera del catálogo).
- `crearCotizacionBorrador` se niega si no se marcó la compatibilidad, si el cliente o la pieza no existen o si la cantidad no es un entero mayor que cero. El borrador nace en estatus `Borrador` y marca si no alcanza el inventario.
- El total se guarda **sin IVA**, igual que las cotizaciones de la muestra; `calcularImportes` devuelve subtotal, IVA y total.

## 4. Interfaces HTTP del backend

Todas bajo `127.0.0.1:3001`. Los cuerpos JSON están limitados a 100 kB.

| Método | Ruta | Entrada | Salida | Errores |
|---|---|---|---|---|
| POST | `/api/ia/interpretar` | `pregunta` (≤500), `consultas[]` de `{id, descripcion}` (1 a 30) | `{consulta \| null, termino}` | 400 solicitud inválida · 503 modelo no disponible |
| POST | `/api/ia/widgets` | `pregunta` (≤500), `consulta` (descripción, ≤300), `dimensiones[]` y `medidas[]` de `{id, descripcion}` (≤15 cada una) | `{widgets[1..3]}` | 400 · 503 |
| POST | `/api/ia/redactar` | `pregunta`, `resumen` (≤1000), `sinCifras?`, `filas[]` (≤15) | `{texto}` (≤700) | 400 · 503 |
| POST | `/api/ia/extraer-pieza` | `descripcion` (≤500), `familias[]` (1 a 30) | `{terminos[≤5], familia, medida, marca, modelo}` | 400 · 503 |
| POST | `/api/ia/identificar` | Cuerpo binario `image/jpeg`, `image/png` o `image/webp` (≤8 MB) | `{coincidencia, mejorSimilitud, candidatos[{codigo, archivo, similitud}]}` | 415 no es imagen · 413 demasiado grande · 422 imagen inválida o sin fotos indexadas · 503 |
| POST | `/api/ia/conversacion` | Ver esquema de abajo | `{guardado: boolean}` | 400 · 500 no se pudo guardar |
| GET | `/api/ia/estado` | — | `{texto, imagenes, modelo, fotos, registro}` | — |
| GET | `/api/ia/fotos/<CÓDIGO>/<archivo>` | — | Foto del catálogo (estático, sin listado de carpetas ni archivos ocultos) | 404 |
| GET | `/health` | — | `{status: "ok"}` | — |

Los errores del modelo nunca incluyen el texto de la pregunta en la consola del backend.

### Esquemas que el modelo debe cumplir

El backend los envía a Ollama como JSON Schema (sin límites de longitud, que complican la gramática) y vuelve a validar la respuesta con Zod.

| Tarea | Esquema de la respuesta |
|---|---|
| Interpretar | `{ consulta: enum(ids de las consultas permitidas, "ninguna"), termino: string ≤120 }` |
| Diseñar widgets | `{ widgets: [1..3] de { tipo: enum(indicador, barras, dona, linea, lista), medida: enum("conteo", ids de medidas), operacion: enum(suma, promedio, maximo, minimo), agrupar: enum("ninguna", ids de dimensiones), orden: enum(mayor, menor) } }` |
| Redactar | `{ texto: string 1..700 }` |
| Extraer pieza | `{ terminos: string[≤5], familia: enum(familias del catálogo, "desconocida"), medida, marca, modelo }` |

Parámetros de la llamada a Ollama: `temperature: 0`, `num_ctx: 8192`, `num_predict: 500`, `think: false`, `keep_alive: 1h`, tiempo máximo 30 s. Al arrancar se precarga el modelo en la GPU.

### Registro de conversaciones (`POST /api/ia/conversacion`)

`rol` (uno de los 5 roles), `pregunta`, `modo` (`ia` o `basico`), `consulta`, `termino`, `resumen`, `total`, `sinCoincidencia`, `comentario`, `descartados[≤2]`, `widgets? {origen: ia | defecto, propuestas[≤3]}`, `segundos {consulta, widgets?, comentario}`. No incluye las tablas.

## 5. Variables de entorno

Solo nombres; los valores van en `backend/.env` (no versionado) y el ejemplo en `backend/.env.example`.

| Variable | Para qué sirve |
|---|---|
| `AI_PROVIDER` | Proveedor de texto; solo `ollama`. Otro valor impide arrancar. |
| `OLLAMA_URL` | Dirección de Ollama. |
| `OLLAMA_MODEL` | Modelo de texto. |
| `IMAGEN_UMBRAL` | Parecido mínimo para proponer piezas por foto. |
| `REGISTRAR_CONVERSACIONES` | `false` apaga el registro. |
| `PORT` | Puerto del backend; si cambia, cambiar el proxy de `vite.config.ts`. |

## 6. Seguridad y límites (L0)

- El backend escucha solo en `127.0.0.1` y no tiene autenticación.
- Los permisos por rol y el login se aplican **en el navegador** y el login es abierto (existe un comentario en `authLocal.ts` que lo marca como atajo de demo). No son una frontera de seguridad.
- Los datos viven en `localStorage`; no hay registro de auditoría en servidor, solo la bitácora local de la demo.
- Las fotos, el índice, los modelos y los registros están en `backend/datos/`, ignorado por git.
- El dictado por voz usa la API del navegador, que puede enviar el audio a un servicio externo; por eso el micrófono no se enciende solo.

## 7. Deuda de arquitectura

- Para producción (L1): que el modelo solo señale renglones y el código escriba los datos, en vez de comentar texto libre con control posterior.
- No hay flujo de autorización de cotizaciones: cualquier perfil con acceso al cotizador puede pasar un borrador a «Enviada».
- Importes de muestra guardados como números de punto flotante en pesos; el cálculo es en centavos enteros, pero el almacenamiento no es `numeric(18,2)`. Antes de L1 hay que pasar a centavos enteros o a una base de datos con decimales exactos.
- Sin base de datos ni conexión con el Excel o sistema que usa el cliente.

## 8. Infraestructura

IA local: un modelo de texto en GPU y uno de visión en CPU, en la misma computadora. Limita la memoria de video (VRAM), no el servidor web. El tamaño para producción, los costos y los volúmenes están en el estudio privado (RNF-06).

| Proceso | Recurso | Consumo | Origen |
|---|---|---|---|
| Ollama con `qwen3:8b` (puerto 11434) | VRAM | 6 a 7 GB con una petición | Medido en una GPU de 8 GB |
| | Tiempo | 0.5 s para interpretar y 1.7 s para redactar; diseñar widgets, sin medir | Medido, promedio de 16 preguntas |
| DINOv2-small en el backend (puerto 3001, solo `127.0.0.1`) | CPU | 67 ms por imagen | Medido en una Mac |
| Modelos | Disco | 5.23 GB y 84 MB | Registro de Ollama y `du -sh` |
| Registro de conversaciones | Disco | 150 MB como máximo | 5 MB por día × 30 días |

**VRAM calculada** para `num_ctx` de 8192: pesos (5.23 GB) + contexto (1.21 GB por petición simultánea) + 10 % de margen.

| Peticiones a la vez | `qwen3:8b` | `qwen3:4b` (plan B, sin probar) |
|---|---|---|
| 1 | 7.1 GB | 4.1 GB |
| 2 | 8.4 GB | 5.4 GB |
| 4 | 11.1 GB | 8.1 GB |

**Para correr la demo:** Node.js 22 o posterior, Ollama, GPU de 8 GB, 16 GB de RAM (recomendación, sin medir) e internet solo para instalar. Con 8 GB se atiende una pregunta a la vez; con varias, cada una espera a las anteriores.

**Falta medir:** latencia con 2 y 4 preguntas simultáneas, RAM del backend con fotos, arranque en frío y el plan B (`npm run ensayo` con `OLLAMA_MODEL=qwen3:4b`). La VRAM se comprueba con `nvidia-smi --query-gpu=memory.used,memory.total --format=csv` y `ollama ps`.
