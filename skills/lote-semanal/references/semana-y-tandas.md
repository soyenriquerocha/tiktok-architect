# La semana y las tandas

Cómo se arma el lote que revisa `armar-lote.mjs`. Todos los números de este archivo son puntos de partida propios,
salvo los que dicen su fuente; `evolucionar` los ajusta con los números de la persona.

## Contenido
1. La tanda de 8
2. Qué es un ganador
3. Formatos de entrega y rotación
4. La serie
5. La agenda por tareas
6. Cuántos videos por semana
7. Formato de `lote.json`
8. Formato de `memoria/lotes.md`

## 1. La tanda de 8

Una tanda son 8 ideas: se escriben en media jornada y dan suficientes videos para compararlos entre sí antes de
decidir qué repetir. No se publican todas la misma semana: salen al ritmo de `VIDEOS_SEMANA` y la tanda se renueva
cuando se acaba.

- **Con ganadores:** 3 variaciones y 5 temas nuevos. Algo menos de la mitad repite lo que ya funcionó; el resto
  explora. Si repites más, dejas de descubrir; si repites menos, desperdicias lo que ya sabes.
- **Sin ganadores** (cuenta nueva, o menos de 5 videos medidos): las 8 son nuevas.

Una variación no es el mismo video otra vez. Puede ser:
- el mismo gancho y la misma estructura con otro ángulo del tema;
- la segunda parte (lo que preguntaron en los comentarios del ganador);
- el formato que ganó llevado a otro pilar.

## 2. Qué es un ganador

Un video que hizo **1,5 veces tu mediana de vistas o más**. La mediana (el video de en medio si los ordenas) aguanta
mejor que el promedio un video que se disparó. 1,5 es un punto de partida propio: exige destacar sin pedir un
«viral»; evolucionar lo ajusta.

- Se necesitan 5 videos medidos o más; con menos, la mediana no dice nada.
- Un video con menos de 48 horas no cuenta.
- Nunca se compara contra otra cuenta: cada cuenta tiene su propio piso.

## 3. Formatos de entrega y rotación

El formato es cómo se cuenta, no de qué trata. Ids que acepta el script:

| Id | Qué es |
|---|---|
| `a-camara` | Hablas de frente, sin más. |
| `voz-en-off` | Tu voz sobre imágenes, sin salir a cuadro. |
| `tomas-de-apoyo` | Imágenes del proceso con música y texto. |
| `vlog` | Un rato de tu día, contado mientras pasa. |
| `pantalla-verde` | Tú delante de una captura, una nota o un comentario. |
| `lista-rapida` | Varios puntos cortos, uno por corte. |
| `pov` | «Cuando eres…»: una escena desde los ojos de alguien. |
| `reaccion` | Respondes a algo (un comentario tuyo, una pregunta). |
| `caso` | Una historia real con antes, problema y resultado. |
| `tutorial` | Paso a paso, con las manos o la pantalla. |
| `carrusel` | Fotos en secuencia: prueba barata para listas o antes y después. El grueso sigue siendo video (en el estudio de Buffer de 2026 el video tuvo más engagement) y el modo foto no cuenta para Creator Rewards. |

**Regla de rotación:** cada vez que vuelve un pilar, cambia el formato. Así, en dos semanas sabes qué combinación de
tema y formato funciona. El script compara con el último video de ese pilar en el historial, no solo dentro de la
semana.

## 4. La serie

Cuando un mismo formato gana dos veces, el script lo sugiere. Una serie es un título que se repite y un día fijo: le
dice a quien llega que en tu perfil hay más de lo mismo. Empieza con una sola. Numera las partes. Anótala en
`memoria/lotes.md` y, si la persona lo aprueba, en el campo `SERIE` de su `CLAUDE.md`.

## 5. La agenda por tareas

Una tarea por día cansa menos que cambiar a cada rato:

| Día | Tarea |
|---|---|
| El día antes de grabar | Escribir las aperturas y los libretos (skills `primeros-segundos` y `libreto`). |
| Día de grabación | Grabar todos los videos de la semana en una sentada, con el celular. Mismo lugar y misma ropa está bien: ayuda a que te reconozcan. |
| El día después | Editar, y dejar listos descripción y revisión (skills `palabra-clave` y `antes-de-subir`). |

Minutos por video si la persona no tiene los suyos: 100 (30 escribir, 30 grabar, 40 editar). Con «3 videos en 5
horas» eso da 300 de 300 minutos: cabe justo. Cuando la bitácora tenga sus tiempos reales, pon `minutos` en cada
idea.

## 6. Cuántos videos por semana

En el estudio de Buffer de 2025 (11.4M posts), publicar de 2 a 5 veces por semana dio hasta 17% más vistas por post
que publicar una vez; con más volumen sube sobre todo el techo (el video que pega), mientras la mediana casi no se
mueve. Para una cuenta chica, de 3 a 5 por semana es sostenible. Fuera de ese rango el script avisa, no falla.

Opciones intensas que existen, solo si la persona las pide. Son propuestas de creadores, no reglas: hay quien habla
de 3 o 4 videos cortos al día durante un mes y quien propone un video diario hasta llegar a cien, para juntar datos
rápido. También están las cuentas temáticas separadas, para quien ya tiene mucho material propio. Nunca
redes de cuentas para inflar interacción.

## 7. Formato de `lote.json`

```json
{
  "semana": "2026-12-14",
  "videos_semana": 3,
  "horas_semana": 5,
  "dia_grabacion": "mie",
  "pilares": ["pasteles por encargo", "precios", "detrás del horno"],
  "historial": [
    { "titulo": "Cuánto cobro por un pastel de dos pisos", "vistas": 1900, "fecha": "2026-11-24", "formato": "a-camara", "pilar": "precios" }
  ],
  "tanda": [
    { "idea": "Lo que incluye el precio de un pastel de boda", "pilar": "precios", "formato": "lista-rapida",
      "tipo": "variacion", "de": "Cuánto cobro por un pastel de dos pisos", "dia": "vie" },
    { "idea": "Cómo transporto un pastel de tres pisos sin que se caiga", "pilar": "pasteles por encargo",
      "formato": "tutorial", "tipo": "nueva", "dia": "sab" }
  ]
}
```

- `dia`: `lun`, `mar`, `mie`, `jue`, `vie`, `sab`, `dom` (también acepta el nombre completo). Solo las ideas de esta
  semana lo llevan, y caen después del día de edición: con `dia_grabacion` en `mie` (editar el `jue`), se publica
  `vie`, `sab` o `dom`. Si se publica el día de edición o antes, el script falla: ese video todavía no está listo. Si
  prefieres publicar de lunes a miércoles, ese lote sale la semana siguiente y lo marcas en el `lote.json` de esa
  semana.
- `minutos` (opcional, por idea): si no viene, cuenta 100.
- `dia_grabacion` puede ser `variable`.
- El ejemplo completo está en `assets/lote-ejemplo.json`.

## 8. Formato de `memoria/lotes.md`

```markdown
# Lotes

## Tanda actual (desde 2026-12-14)
- [x] vie · precios · lista-rapida · variación de «Cuánto cobro por un pastel de dos pisos»
- [ ] … (las 8 ideas)

## Ganadores (veces tu mediana)
- 2026-11-24 · Cuánto cobro por un pastel de dos pisos · 2,9 · a-camara · precios

## Series
- «Lo que cobro y por qué» · viernes · desde 2026-12-18
```
