# Análisis y decisiones técnicas

Cubre la sección 10 de la plantilla MAYiA. Las fechas son las del commit o de la entrada de `CHANGELOG_DEV.md` donde quedó registrada la decisión; la razón se toma de ahí y del código.

## DEC-01 Modelo de texto local en vez de una API (2026-12-14)

- **Contexto:** la demo debe correr en una computadora con GPU del lado del cliente, sin depender de internet y sin llaves. En ese momento no había una llave de API disponible.
- **Alternativas evaluadas:** API en la nube (la rama de origen traía un chat con Gemini hecho para otro cliente, que se retiró); modelo local con Ollama.
- **Decisión:** Ollama con `qwen3:8b` (alterno `qwen3:4b`), detrás de `backend/ia/proveedor.js`.
- **Por qué:** funciona sin conexión, no hay costo por consulta y las preguntas no salen de la PC. El proveedor está aislado para poder cambiarlo.
- **Consecuencias y riesgos:** depende de la GPU (el CHANGELOG reporta 6 a 7 GB de 8 en uso en la tarjeta de la demo); la calidad del comentario es la de un modelo de 8 000 millones de parámetros. Una API de pago es agregar otra fábrica en `crearProveedor`.

## DEC-02 El modelo elige y redacta; el código consulta y calcula (2026-12-14)

- **Contexto:** cifras, permisos y totales no pueden depender de un modelo (regla determinista de MAYiA).
- **Alternativas evaluadas:** que el modelo responda con los datos en el prompt; que genere SQL; que solo elija entre consultas predefinidas.
- **Decisión:** el modelo devuelve `{consulta, termino}` y el código ejecuta una de 19 consultas fijas, filtra por rol y suma en centavos. El modelo después comenta el resultado ya calculado.
- **Por qué:** una consulta inventada se rechaza con el esquema (`enum` de ids permitidos); un rol no puede obtener lo que su menú no muestra, aunque el modelo lo pida.
- **Consecuencias y riesgos:** solo se contestan preguntas que caen en una de las 19 consultas; el resto recibe una guía de ejemplos. Cada consulta nueva es código nuevo. La bitácora de preguntas sin consulta alimenta las siguientes.

## DEC-03 Similitud de imágenes (DINOv2 + coseno) en vez de detección con YOLO (2026-12-14)

- **Contexto:** identificar una refacción por foto sin juntar ni etiquetar un conjunto de entrenamiento.
- **Alternativas evaluadas:** un detector entrenado (YOLO); comparación de vectores de imagen.
- **Decisión:** DINOv2-small convierte cada foto en un vector; se compara por coseno contra las fotos indexadas del catálogo; debajo de `IMAGEN_UMBRAL` no se propone nada.
- **Por qué:** no requiere entrenar; agregar una pieza es agregar sus fotos y correr `npm run indexar`. Corre en CPU (unos 67 ms por imagen en una Mac, según el CHANGELOG) y deja la GPU al modelo de texto.
- **Consecuencias y riesgos:** la precisión con fotos reales **no está medida** (3 de 3 aciertos fueron con dibujos sintéticos) y el umbral 0.60 es provisional. Piezas muy parecidas entre sí pueden confundirse; por eso una persona elige y confirma la compatibilidad.

## DEC-04 Control del comentario de la IA, con descarte (2026-12-14)

- **Contexto:** el ensayo con el modelo real produjo respuestas engañosas (un contrato vencido presentado como por vencer; urgencia, margen, prospectos y total de la flota mal dichos).
- **Decisión:** el comentario se muestra aparte de la tabla y se descarta si trae cifras o plazos sin respaldo en los datos, numerales en letra que no se pueden verificar, una afirmación de compatibilidad, o «lo más urgente» sin el primer renglón. Los plazos se escriben en palabras («vencido hace N días»). Si falla, se pide una segunda redacción sin cifras; si también falla, no hay comentario. Los textos descartados quedan en el registro.
- **Por qué:** es una defensa verificable por código y no depende de que el modelo obedezca el prompt.
- **Consecuencias y riesgos:** no detecta una cifra correcta atribuida al renglón equivocado; por eso la tabla siempre acompaña. Para L1: que el modelo solo señale renglones y el código escriba los datos.

## DEC-05 Modo básico sin IA (2026-12-14)

- **Decisión:** si el backend o Ollama no responden, `interpretarSinIA` elige la consulta por palabras clave y el cotizador busca por descripción con el puntaje de `buscarPiezas`. La pantalla avisa «Modo básico».
- **Por qué:** la demo debe funcionar sin internet y con Ollama cerrado (regla MAYiA: degradación elegante).
- **Consecuencias:** menor comprensión de frases libres. Los ensayos previos a la presentación incluyen probar ambos modos.

## DEC-06 Permisos por rol aplicados por código (2026-12-14)

- **Decisión:** cada rol consulta solo las secciones de su menú; márgenes y costos requieren `puedeVerCostos`; la ubicación de almacén requiere la sección de Inventarios.
- **Consecuencias y riesgos:** se aplican **en el navegador** y el login es abierto. Sirve para mostrar cómo se comportaría cada perfil; no es seguridad. Para L1 hay que mover autenticación y autorización al servidor.

## DEC-07 Importes en centavos enteros; total de cotización sin IVA (2026-12-14)

- **Decisión:** `calcularImportes` redondea el precio a centavos y calcula el IVA sobre enteros. Las cotizaciones guardan el total sin IVA, igual que las de la muestra.
- **Riesgo:** el almacenamiento sigue siendo `number` en pesos (ver `docs/dominio.md`); no cumple `numeric(18,2)` para L1.

## DEC-08 Registro local de conversaciones (2026-12-15)

- **Contexto:** hace falta saber qué preguntan y qué no supo contestar el asistente.
- **Decisión:** un archivo JSONL por día en `backend/datos/conversaciones/`, fuera de git, activo por defecto y apagable con `REGISTRAR_CONVERSACIONES=false`. Guarda pregunta, consulta, resumen, comentario, descartados y tiempos; no guarda las tablas. Conserva 30 días y tope de 5 MB por día. La pantalla del asistente avisa cuando está activo. Nada del contenido se escribe en la consola.
- **Riesgo:** guarda lo que la persona escriba; los archivos no deben compartirse ni subirse.

## DEC-09 El micrófono no se enciende solo (2026-12-14)

- **Decisión:** el dictado por voz es manual.
- **Por qué:** la API de reconocimiento de voz del navegador puede enviar el audio a un servicio externo, lo que contradice la promesa de que nada sale de la PC.

## DEC-10 Servicio solo en 127.0.0.1 (2026-12-14)

- **Decisión:** `app.listen(PORT, '127.0.0.1')`.
- **Por qué:** el backend no tiene autenticación y no debe quedar abierto a la red.

## DEC-11 El ensayo publica solo su resumen, en una rama aparte (2026-12-14)

- **Decisión:** `npm run ensayo:publicar` sube únicamente `ensayo-resultado.md` a la rama `ensayos-git`, sin tocar el índice de trabajo ni la rama del código, con una identidad fija que no expone el correo de quien usa la PC.
- **Por qué:** el repositorio es público y la PC de la demo no debe poder subir otros archivos (fotos, datos).

## DEC-12 Widgets por respuesta: el modelo diseña, el código calcula (2026-12-17)

- **Contexto:** todas las respuestas se veían igual (resumen y tabla). Se pidió que cada una traiga widgets hechos para la pregunta.
- **Alternativas evaluadas:** un widget fijo por consulta (no responde a la pregunta); que el modelo genere HTML o código de la gráfica (cifras sin control y código sin revisar en pantalla); que el modelo proponga una especificación y el código la calcule.
- **Decisión:** el modelo devuelve de 1 a 3 propuestas `{tipo, medida, operacion, agrupar, orden}`, limitadas por esquema a los campos de la consulta ya elegida. Recibe la pregunta y los nombres de los campos, **nunca los renglones**. `application/asistente/widgets.ts` valida, calcula en centavos con todas las filas filtradas y escribe títulos y notas.
- **Reglas del código:** los porcentajes no se suman ni se promedian; los precios se promedian, no se suman; línea solo con fechas, con los periodos vacíos en cero; dona solo con 2 a 6 partes; más de 8 grupos se recortan y se avisa; los negativos se dibujan como lista a la izquierda del cero.
- **Reglas contra cifras correctas del conjunto equivocado** (salieron de la revisión adversarial): un total que junta estatus distintos, o entradas con salidas, se muestra desglosado, y lo demás lo dice en el título; «¿qué cliente más?» compara el total de cada cliente, no el renglón más grande; si no hubo coincidencias, o el modo básico no pudo aplicar el filtro, no hay widgets.
- **Por qué:** extiende DEC-02. Una propuesta equivocada puede mostrar un dato poco útil, pero no una cifra inventada. Los campos que el perfil no puede ver no están en las filas, así que no se ofrecen ni se calculan.
- **Consecuencias y riesgos:** es una llamada más al modelo por pregunta. No cruza dos consultas en un mismo widget. La calidad del diseño con `qwen3:8b` no está medida. La tabla se mantiene siempre (DEC-04). Si el modelo falla o nada de lo que propone sirve, se usan los widgets definidos para la consulta; son los mismos del modo básico.

## Supuestos y riesgos abiertos

| # | Tema | Estado |
|---|---|---|
| 1 | Precisión de la búsqueda por foto con fotos reales y valor definitivo de `IMAGEN_UMBRAL` | Sin medir |
| 2 | Calidad de los comentarios con `qwen3:8b` en las 19 consultas y de los widgets que propone (el ensayo pasó de 16 a 28 preguntas y falta correrlo con el modelo real) | Pendiente |
| 3 | Significado de los estatus de factura para el cliente | Por confirmar |
| 4 | Que las 19 consultas cubran lo que el cliente de verdad pregunta | Por confirmar |
| 5 | Datos del cliente en un repositorio público (nombres en el código, logos de otras empresas, `.pyc` y SQLite heredados) | Revisar antes de compartir el repositorio |
| 6 | Paso a L1: base de datos, importes exactos, autenticación en servidor, flujo de autorización de cotizaciones, conexión con el Excel o sistema del cliente | No iniciado |
