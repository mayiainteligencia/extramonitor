# Marco teórico

Cubre la sección 11 de la plantilla MAYiA. Es un documento público: solo fuentes públicas y nada del cliente.

**Cómo se verificaron las fuentes (2026-12-17).** Cada fuente se buscó en la web y se confirmó que existe, con su autor, año y datos de publicación en la página de arXiv, de la editorial, del Diario Oficial o de la documentación oficial. No se leyó el texto completo de los artículos: lo que se dice de cada uno se limita a su resumen. Lo que no se pudo confirmar va marcado **[por verificar]**. Las afirmaciones sin cita son análisis propio de este proyecto y así se indican.

## 1. Antecedentes

Prácticas y trabajos previos que atacan problemas parecidos a los de esta demo (preguntar a datos de la empresa en lenguaje natural e identificar una pieza a partir de una foto):

| Antecedente | Qué hizo | Qué le falta frente a este sistema |
|---|---|---|
| Generación aumentada por recuperación (RAG), Lewis et al., 2020 (NeurIPS) | Combina un modelo generador con un recuperador de documentos para responder con conocimiento externo y no solo con lo aprendido. | Recupera texto y genera la respuesta; no impone que cifras y permisos salgan de código determinista. Aquí el modelo no redacta los datos: solo elige una consulta y comenta lo ya calculado. |
| CLIP, Radford et al., 2021 (ICML, PMLR 139) | Entrena juntos un codificador de imagen y uno de texto con pares imagen-texto, y permite clasificar sin ejemplos propios. | Pensado para clasificar imágenes con descripciones en lenguaje natural; no resuelve por sí solo un catálogo de refacciones con códigos propios ni decide compatibilidad técnica. |
| YOLO, Redmon et al., 2015 (arXiv; última versión de 2016) | Detecta objetos en una sola pasada de la red, en tiempo real. | Requiere entrenar con imágenes etiquetadas de cada clase (análisis propio); agregar una pieza al catálogo implicaría volver a entrenar. |

## 2. Estado del arte

Enfoques vigentes para consultar datos de negocio con IA y para reconocer piezas por imagen, y dónde se ubica este sistema (los límites son análisis propio salvo donde hay cita):

| Enfoque | Ventajas | Límites | Fuente |
|---|---|---|---|
| Modelo de lenguaje que responde con los datos dentro del prompt (RAG) | Respuestas fluidas y poco código | Una cifra mal citada o inventada puede llegar al usuario; los modelos pueden producir texto plausible sin respaldo | Lewis et al., 2020; Ji et al., 2023 |
| Modelo que devuelve una acción en JSON validado con esquema, y el código la ejecuta | Resultados reproducibles, control de permisos por código, respuestas comprobables | Solo contesta lo que está en el catálogo de acciones | Documentación de Ollama, «Structured outputs» |
| Detección de objetos entrenada | Localiza varios objetos en una imagen | Requiere un conjunto etiquetado y reentrenar al crecer el catálogo | Redmon et al., 2015 |
| Vectores de imagen y búsqueda por similitud | Sin entrenar; agregar una pieza es agregar fotos | La calidad depende de las fotos y de un umbral que hay que medir | Radford et al., 2021; Oquab et al., 2023 |

**Dónde se ubica este sistema:** usa la segunda fila para el texto (el modelo elige una de 19 consultas y el código calcula) y la cuarta para las fotos (DINOv2 y coseno), con una persona que confirma. El comentario libre del modelo es la parte más expuesta a error, por eso lleva un control de cifras y no sustituye a la tabla.

## 3. Bases teóricas

### 3.1 Modelo de lenguaje grande (LLM) local
- **Qué es:** red neuronal de tipo Transformer entrenada para predecir el siguiente token; con instrucciones en el prompt realiza clasificación, extracción o redacción.
- **Cómo se usa aquí:** `qwen3:8b` servido por Ollama, con `temperature: 0` para respuestas reproducibles. Hace tres tareas acotadas: elegir una consulta, extraer palabras de la descripción de una pieza y comentar un resultado ya calculado. No consulta datos ni calcula.
- **Referencias:**
  - Vaswani et al., «Attention Is All You Need», 2017. <https://arxiv.org/abs/1706.03762>
  - Qwen Team, «Qwen3 Technical Report», 2025. <https://arxiv.org/abs/2505.09388>

### 3.2 Salida estructurada con JSON Schema y validación con Zod
- **Qué es:** se restringe lo que genera el modelo a un esquema JSON y después se valida el resultado con un esquema tipado.
- **Cómo se usa aquí:** `esquemaParaModelo()` convierte el esquema Zod a JSON Schema (`z.toJSONSchema`), le quita los límites de longitud (complican la gramática de Ollama) y lo manda en el campo `format`. La respuesta se vuelve a validar con Zod, que sí aplica los límites; si no cumple, se reintenta una vez y después se lanza `ErrorIA`. La consulta elegida es un `enum` de ids permitidos, así que el modelo no puede inventar una.
- **Referencias:**
  - Ollama, «Structured outputs». <https://ollama.com/blog/structured-outputs> y <https://docs.ollama.com/capabilities/structured-outputs>
  - JSON Schema, <https://json-schema.org> **[por verificar]**
  - Zod, <https://zod.dev> **[por verificar]**

### 3.3 Enrutamiento por intención (intent routing) con LLM
- **Qué es:** clasificar una pregunta libre en una de varias acciones predefinidas; el modelo no responde, decide qué ejecutar.
- **Cómo se usa aquí:** el prompt lista las consultas con su descripción y el modelo devuelve `{consulta, termino}`; `termino` es el dato por el que filtrar (cliente, pieza, medida, folio). Si ninguna aplica responde «ninguna». Después el código decide qué se ejecuta según el rol.
- **Referencia:** Brown et al., «Language Models are Few-Shot Learners», 2020, que describe cómo se especifican tareas solo con texto (instrucciones y ejemplos) en el prompt. <https://arxiv.org/abs/2005.14165>

### 3.4 Verificación de la salida del modelo (grounding)
- **Qué es:** contrastar lo que el modelo escribe contra los datos de los que debería partir, porque los modelos pueden generar texto plausible sin respaldo (alucinación).
- **Cómo se usa aquí:** `domain/asistente/cifras.ts` extrae los números (dígitos y numerales en letra de uso común) y los plazos («hace N días», «en N días») del comentario y exige que existan en el resumen o en las filas. Descarta numerales que no puede verificar y afirmaciones de compatibilidad. Es un control léxico: **no** entiende a qué renglón pertenece cada cifra.
- **Referencia:** Ji et al., «Survey of Hallucination in Natural Language Generation», ACM Computing Surveys 55(12), 2023. <https://arxiv.org/abs/2202.03629>

### 3.5 Embeddings visuales y similitud coseno
- **Qué es:** un modelo visual autosupervisado (DINOv2) convierte una imagen en un vector; imágenes parecidas quedan cerca. La cercanía se mide con el coseno del ángulo entre vectores: con vectores normalizados es su producto punto.
- **Cómo se usa aquí:** `backend/ia/imagenes.js` toma el token `CLS` de `onnx-community/dinov2-small`, lo normaliza a longitud 1 y lo compara con los vectores del índice (`datos/indice-fotos.json`). Por cada producto cuenta su foto más parecida, ordena y solo propone los que superan `IMAGEN_UMBRAL`. La foto consultada se rota según EXIF, se aplana sobre fondo blanco y se reduce a 640 px; no se guarda. Se ejecuta con `@huggingface/transformers` (Transformers.js) en CPU.
- **Referencias:**
  - Oquab et al., «DINOv2: Learning Robust Visual Features without Supervision», 2023. <https://arxiv.org/abs/2304.07193>
  - Manning, Raghavan y Schütze, *Introduction to Information Retrieval*, Cambridge University Press, 2008 (similitud coseno, cap. 6). <https://nlp.stanford.edu/IR-book/>
  - Transformers.js, <https://huggingface.co/docs/transformers.js> **[por verificar]** (la búsqueda confirmó el pipeline `image-feature-extraction` en el paquete `@huggingface/transformers`, pero no devolvió esta página).

### 3.6 Búsqueda léxica determinista
- **Qué es:** recuperar documentos comparando términos de la consulta con los de cada uno, con normalización de texto y un puntaje.
- **Cómo se usa aquí:** `application/cotizador/buscarPiezas.ts` normaliza (sin acentos ni mayúsculas), quita palabras comunes, reduce plurales con una regla simple y puntúa: código exacto 20, nombre 4 (5 si es numérico), familia 2, aplicación o referencia 1, con coincidencia por prefijo y no por texto contenido. Solo cuenta si llega a 4 puntos y se conservan las que alcanzan la mitad del mejor puntaje. El modelo solo aporta términos adicionales; el puntaje es del código, así que nunca aparece una pieza fuera del catálogo.
- **Referencia:** Manning et al., *Introduction to Information Retrieval*, caps. 1 y 2 (indexación, tokenización y normalización). <https://nlp.stanford.edu/IR-book/>

### 3.7 Aritmética monetaria en enteros
- **Qué es:** evitar el punto flotante binario para dinero, porque no representa exactamente muchas fracciones decimales.
- **Cómo se usa aquí:** `calcularImportes` convierte el precio a centavos enteros, multiplica por la cantidad, calcula el IVA sobre enteros y redondea una sola vez. Las consultas de facturación y cotizaciones también suman en centavos. **Límite:** los importes de la muestra se almacenan como `number` en pesos (ver `docs/dominio.md`).
- **Referencia:** Goldberg, «What Every Computer Scientist Should Know About Floating-Point Arithmetic», ACM Computing Surveys 23(1), 1991.

### 3.8 Reconocimiento de voz del navegador
- **Qué es:** la Web Speech API (`SpeechRecognition`) convierte voz a texto en el navegador.
- **Cómo se usa aquí:** `ui/hooks/useDictado.ts`, con idioma `es-MX` y activado a mano; decir «mayia» o «enviar» manda la pregunta. Según MDN, el reconocimiento por defecto lo hace un servicio remoto, por eso requiere internet y no se enciende solo.
- **Referencia:** MDN, «Using the Web Speech API». <https://developer.mozilla.org/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API>

## 4. Definición de conceptos clave

| Término | Significado |
|---|---|
| Token | Fragmento de texto (palabra o parte de palabra) con el que trabaja un modelo de lenguaje. |
| Prompt | Instrucciones y datos que se envían al modelo en cada llamada. |
| Esquema (JSON Schema, Zod) | Descripción formal de la forma que debe tener una respuesta; se usa para restringirla y validarla. |
| Embedding (vector) | Lista de números que representa una imagen o un texto de modo que lo parecido quede cerca. |
| Similitud coseno | Medida de parecido entre dos vectores, de −1 a 1; mayor es más parecido. |
| Umbral | Valor mínimo de similitud para proponer una pieza; debajo de él no se propone nada. |
| Alucinación | Texto generado que suena plausible pero no tiene respaldo en los datos. |
| Control de cifras | Verificación por código de que los números del comentario existen en los datos. |
| Modo básico | Funcionamiento por palabras clave cuando el modelo de IA no está disponible. |
| Consulta | Una de las 19 funciones del código que obtienen y calculan los datos de una pregunta. |
| Dato de muestra | Dato anonimizado o inventado para la demo; no es dato real. |
| Rol | Perfil que decide qué secciones y consultas están disponibles. |
| Ensayo | Corrida de preguntas fijas contra el modelo real para medir aciertos y tiempos (`npm run ensayo`). |

## 5. Normativas y estándares

- **Ley Federal de Protección de Datos Personales en Posesión de los Particulares.** La búsqueda encontró que una nueva ley con este nombre se publicó en el Diario Oficial de la Federación el 20 de marzo de 2025, entró en vigor al día siguiente y sustituyó a la de 2010; el sitio de la Cámara de Diputados indica una última reforma del 14 de noviembre de 2025. La autoridad pasó a la Secretaría de Anticorrupción y Buen Gobierno. Fuente: <https://www.diputados.gob.mx/LeyesBiblio/ref/lfpdppp.htm>. **No se leyó el articulado**: qué obligaciones concretas aplican a un piloto con datos reales **[por verificar]** con asesoría legal.
  - **Cómo lo atiende esta demo (L0):** usa datos de muestra sin datos personales reales; el modelo corre en la misma computadora y las preguntas no salen de ella; el micrófono no se enciende solo porque el dictado puede usar un servicio remoto; el registro de conversaciones es local, avisa en pantalla, se puede apagar y se borra a los 30 días. Guarda lo que la persona escriba, así que antes de un piloto con datos reales hay que definir aviso de privacidad, finalidad y acceso a esos registros.
- **NOM-006-STPS-2023** (almacenamiento y manejo de materiales con maquinaria). Según el DOF, se publicó el 7 de marzo de 2024 y se hizo obligatoria el 3 de septiembre de 2024, y sustituye a la NOM-006-STPS-2014. Fuente: <https://dof.gob.mx/normasOficiales/9412/stps/stps.html>. Solo se leyeron resúmenes de terceros; el contenido exacto **[por verificar]**.
  - **Cómo lo atiende esta demo:** no la cumple ni la certifica. El registro digital de mantenimiento de los datos de muestra apoya el control documental y el código lo declara así: no sustituye procedimientos, inspecciones ni obligaciones aplicables.
- **Seguridad física y química (Safety-by-Design):** no aplica; el sistema no controla equipos ni sustancias.

## 6. Metodología

- **Ciclo de desarrollo:** un desarrollador con asistencia de IA, en lotes pequeños y con commits semánticos. Los cambios de riesgo alto (datos, permisos, dinero) pasan por una revisión adversarial antes de aplicarse; el CHANGELOG registra los hallazgos y su corrección.
- **IA supervisada:** el modelo solo interpreta y comenta. Una persona elige la pieza y confirma la compatibilidad; ninguna cotización se crea sin esa confirmación.
- **Separación entre lo determinista y el modelo:** cifras, importes, permisos y filtros los hace el código (ver DEC-02, DEC-04 y DEC-06 en [decisiones.md](decisiones.md)). Si falta la IA, la aplicación sigue en modo básico.
- **Criterios de verificación:** pruebas automáticas del código, un ensayo con el modelo real cuyas respuestas se revisan a mano contra la tabla y la medición de la búsqueda por foto con fotos reales y un umbral que separe lo del catálogo de lo ajeno. El estado y lo que falta están en [verificacion.md](verificacion.md).
- **Datos de muestra:** todo dato simulado está marcado (`origen: simulado`, aviso «Datos de muestra») y no se afirma que el sistema opere con datos reales.
