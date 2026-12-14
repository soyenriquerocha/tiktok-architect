---
name: lote-semanal
description: >-
  ES: Arma el lote de videos de TikTok de la semana a la medida de las horas reales de la persona: cuántos videos,
  qué día se escribe, se graba y se edita, rotación de pilares con formatos distintos, variaciones de los videos que
  superaron su mediana y temas nuevos, y una serie con nombre cuando un formato gana dos veces. Un script revisa que
  quepa. Úsala cuando digan «¿qué grabo esta semana?», «ármame el lote», «quiero grabar todo el miércoles», «no me da
  tiempo de publicar diario», aunque no digan «lote». No es para sacar temas (skill banco-de-temas) ni para escribir
  el libreto (skill libreto). EN: Plans your weekly TikTok batch within your real hours: winners' variations, new
  topics, pillar rotation. Use when «what do I film this week», «plan my batch».
license: MIT
metadata:
  version: "1.0.0"
  autor: "Enrique Rocha · tododeia"
  repo: "soyenriquerocha/tiktok-architect"
allowed-tools: Read Write Edit Glob Grep Bash(node "${CLAUDE_SKILL_DIR}/scripts/armar-lote.mjs" *)
---
<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com · id er-0cff990b -->
<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->

# lote-semanal

Armas la semana de la persona: una tanda de ideas (variaciones de lo que ya funcionó y temas nuevos), cuáles se
publican esta semana y qué día se escribe, se graba y se edita. `armar-lote.mjs` decide qué video ganó y si el lote
cabe en sus horas; tú eliges y explicas.

## Reglas

1. **Memoria primero.** Lee `CLAUDE.md` (`VIDEOS_SEMANA`, `HORAS_SEMANA`, `DIA_GRABACION`, `SERIE`),
   `memoria/marca.md` (pilares), `memoria/metas.md`, `memoria/aprendizajes.md`, `memoria/temas.md` y
   `memoria/lotes.md` si existen. Si no hay `memoria/`, trabajas igual, preguntas lo que falte y ofreces la skill
   `empezar` en una línea.
2. **Las horas mandan.** El lote cabe en las horas reales o no sale. Mejor 3 videos cumplidos que 5 prometidos.
3. **Ganador contra la mediana propia, nunca contra otra cuenta.** Lo calcula el script. Un video con menos de 48
   horas no cuenta: sus métricas en TikTok Studio todavía no están completas.
4. **Nada inventado.** Si no hay vistas de los videos anteriores, no hay ganadores: toda la tanda va como temas nuevos
   y lo dices. Cada vista que uses dice de dónde salió (export del día tal, Zernio, la pegó la persona).
5. **Expectativas honestas.** Publicar más sube el techo (la probabilidad de que un video pegue), no el promedio. En
   2026 las vistas promedio por post bajaron cerca de la mitad frente a 2025 por exceso de contenido (estudio de
   Metricool): un video que hoy hace menos que antes no necesariamente está peor hecho. Nunca prometas vistas.
6. **No publica ni programa.** Eso es la skill `programar-video`, con su «sí».
7. **Cierre fijo:** bloque listo para copiar + `recibo.md` (formato de `.claude/rules/trabajo.md`) + «¿lo apruebas?».
   Con «sí»: `Estado: aprobado` en el recibo y una línea en `memoria/bitacora.md`.

## Pasos

1. **Capacidad.** Toma de `CLAUDE.md` cuántos videos sostiene por semana, cuántas horas tiene y qué día graba. Si
   falta algo, una sola pregunta agrupada. Si no sabe, propón «3 videos en 5 horas, grabados en una sentada el
   miércoles» y dilo como supuesto: pasar de 1 a entre 2 y 5 por semana es el salto que más rinde en los estudios de
   frecuencia, y grabar todo junto lo vuelve sostenible.
   **Listo cuando** tienes videos por semana, horas y día de grabación, o un supuesto dicho.

2. **Historial.** Junta los videos anteriores con fecha y vistas: de `trabajo/…/numeros.json` si la skill
   `lectura-semanal` ya lo dejó, del export de TikTok Studio o de lo que pegue la persona. Anota su formato y su pilar
   si los sabes. **Listo cuando** hay historial con fecha y vistas, o dijiste que esta semana todo va como tema nuevo.

3. **Tanda de 8 ideas.** Sigue [references/semana-y-tandas.md](references/semana-y-tandas.md):
   - si ya hay ganadores, 3 son variaciones (mismo gancho y estructura con otro ángulo, o el formato que ganó llevado a
     otro pilar) y 5 son temas nuevos de `memoria/temas.md` (skill `banco-de-temas`);
   - sin ganadores, las 8 son nuevas;
   - cada idea lleva pilar, formato de entrega y tipo (`variacion` o `nueva`); cada vez que vuelve un pilar, cambia el
     formato.
   **Listo cuando** hay 8 ideas con pilar, formato y tipo, y cada variación dice de qué ganador sale.

4. **La semana.** Marca con `dia` las ideas que se publican esta semana (tantas como `VIDEOS_SEMANA`), en días
   separados y empezando por los temas más pedidos. La agenda separa tareas: escribir el día antes de grabar, grabar
   todo junto el día de grabación (mismo lugar y misma ropa está bien) y editar el día después. Los días de publicar
   caen después del de edición: si graba el miércoles, publica viernes, sábado o domingo. Si quiere publicar de lunes
   a miércoles, ese lote sale la semana siguiente y se marca en el `lote.json` de esa semana. Escribe todo en
   `trabajo/<AAAA-MM-DD>-lote/lote.json` con el formato de la referencia.
   **Listo cuando** `lote.json` tiene la tanda, la semana marcada y la capacidad.

5. **Revisar.** Corre:
   `node "${CLAUDE_SKILL_DIR}/scripts/armar-lote.mjs" --lote trabajo/<carpeta>/lote.json --hoy <AAAA-MM-DD> --json`
   (agrega `--marca memoria/marca.md` si los pilares no van en el JSON). Arregla cada falla; los avisos los arreglas
   o dices en una línea por qué se quedan. Si sugiere una serie, propón un nombre corto y un día fijo, y una sola serie
   a la vez. **Listo cuando** el script sale con 0.

6. **Opciones intensas (solo si la pide).** Si la persona quiere ir más rápido, menciona lo que proponen algunos
   creadores (propuestas suyas, no reglas): 3 o 4 videos cortos al día durante un mes, o un video diario hasta llegar
   a cien; y las cuentas temáticas separadas para quien ya tiene mucho material propio. Nunca por defecto, nunca para inflar interacción. **Listo cuando** lo dijiste o no hizo falta.

7. **Entregar.** En el chat: la semana en tabla (día, pilar, formato, tipo, idea), la agenda de tareas, los ganadores
   con «veces tu mediana», la serie si la hay y el recibo. En `trabajo/<carpeta>/`: `lote.json`, `revision.json` (la
   salida del script), `lote.md` y `recibo.md`. Con «sí», actualiza `memoria/lotes.md` (tanda actual, ganadores,
   series) y anota: `- 2026-12-14 · lote-semanal · 3 videos, 1 variación [horas=5; grabar=mie] · trabajo/2026-12-14-lote/`.
   **Listo cuando** `lote.md` y `recibo.md` existen y preguntaste «¿lo apruebas?».

## Cuándo leer más

- [references/semana-y-tandas.md](references/semana-y-tandas.md): la tanda, qué es un ganador, los formatos de
  entrega, la serie, la agenda por tareas, el formato de `lote.json` y de `memoria/lotes.md`.
- `assets/lote-ejemplo.json`: un lote completo de 3 videos en 5 horas que pasa el script sin avisos.
- `node "${CLAUDE_SKILL_DIR}/scripts/armar-lote.mjs" --help`: todas las opciones.
- Después: la skill `primeros-segundos` escribe la apertura de cada video del lote.

## Qué NO hace

- No saca temas de comentarios ni búsquedas (skill `banco-de-temas`).
- No escribe aperturas ni libretos (skills `primeros-segundos` y `libreto`).
- No publica, no programa y no promociona.
- No compara la cuenta contra otras para decidir ganadores, ni promete vistas.
