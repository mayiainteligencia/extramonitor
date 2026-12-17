# Ensayo de la demo git en la PC con RTX 4060

Instrucciones para el agente (Antigravity) que trabaja en esa PC. **Objetivo:** actualizar la demo, ordenar las fotos, correr el ensayo y entregar un resumen corto.

## Reglas
- **No modifiques código ni archivos versionados**, aunque algo falle. Reporta el error; las correcciones se hacen en otra computadora.
- **No uses `git commit` ni `git push`.** El repositorio es público. Lo único que se publica es el resumen, con el comando de la sección 4.
- Las fotos se quedan en `backend/datos/`. No las subas a ningún servicio.
- No borres fotos originales: cópialas a su carpeta.
- No cierres programas que no sean de esta demo.
- No corrijas ni resumas el reporte del ensayo: entrégalo tal como salga.

## 1. Actualizar
Desde la carpeta `extramonitor`:
```
git status --short
git fetch --prune
git switch gitGuanajuato-dev
git pull --ff-only
```
Si `git status` muestra cambios locales o `git pull` falla, detente y repórtalo. La rama anterior, `gitGuanajuato-demo-ia`, ya no existe en GitHub: se trabaja en `gitGuanajuato-dev`. No uses `reset`, `stash` ni `checkout` para descartar cambios.

Cierra el backend y la app de la demo si siguen abiertos de una prueba anterior. Después:
```
cd backend
npm install
cd ../frontendNewGen
npm install
```

## 2. Ordenar las fotos
Cada foto va en una carpeta con el **código** de la pieza. El nombre del archivo no importa.

| Pieza | Código |
|---|---|
| Bujía | `ENC-0006` |
| Balero de esfera | `ROD-0008` |
| Alternador | `ELE-0002` |
| Filtro de aceite de motor | `FIL-0004` |
| Cinturón de seguridad | `SEG-0004` |
| Llanta sólida 7.00-12 | `LLA-0002` |

Para otras piezas, busca el nombre en `productos` de `frontendNewGen/src/infrastructure/planeacion/mock.json`. Si no queda claro a qué código corresponde una foto, pregunta; no adivines.

```
backend/datos/fotos/<CÓDIGO>/      para reconocer la pieza, 3 o más
backend/datos/pruebas/<CÓDIGO>/    1 foto distinta, solo para medir
backend/datos/pruebas/NINGUNO/     2 o 3 objetos que no sean refacciones
```

- Una misma foto **nunca** va en `fotos` y en `pruebas`: el resultado saldría perfecto sin serlo.
- Si una pieza tiene 3 fotos o menos, déjalas todas en `fotos` y anota que falta la de prueba.
- Solo sirven JPG, JPEG, PNG y WebP. Las `.jfif` se copian con extensión `.jpg`. Las `.avif`, `.heic` y `.gif` hay que convertirlas, no solo renombrarlas.

Después, en `backend`:
```
npm run indexar
```

## 3. Correr el ensayo
Con Ollama abierto, en `frontendNewGen`:
```
npm run ensayo
```
Tarda alrededor de un minuto. Hace 28 preguntas al modelo, mide tiempos y evalúa las fotos. Arranca el backend si hace falta y lo cierra al terminar.

## 4. Qué entregar
1. Publica el resumen, sin editarlo. En `frontendNewGen`:
   ```
   npm run ensayo:publicar
   ```
   Sube solo `ensayo-resultado.md` a la rama `ensayos-git`, sin tocar la rama del código. Si falla (por ejemplo, por permisos de GitHub), no lo intentes de otra forma: entrega el contenido del archivo en un bloque de código.
2. Responde con la línea `Publicado en la rama…` y, en máximo 5 líneas: archivos que omitió `npm run indexar`, piezas sin foto de prueba y cualquier error.

Si el ensayo se detuvo, entrega el mensaje de error completo.

## Cómo leerlo
- **OK / FALLA** solo revisa que se eligiera la consulta correcta. **No** confirma que el comentario de la IA sea cierto: eso se revisa a mano contra los datos.
- **Widgets** muestra lo que se vio en pantalla y lo que propuso el modelo. «(los de la consulta)» indica que no se pudo usar ninguna propuesta. En las preguntas 24 a 27 también es FALLA que el modelo no proponga el widget pedido. Si el widget ayuda a contestar se revisa a mano.
- **"Comentario descartado"** indica que el control funcionó; no es un error.
