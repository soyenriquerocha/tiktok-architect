---
name: donde-se-van
description: >-
  ES: Lee la curva de retención de un video de TikTok (la de Zernio con conexión Business) o, si solo tienes TikTok
  Studio, el tiempo promedio y el porcentaje que lo vio completo, y te dice cuánta gente se va al arranque, en qué
  segundo se cae más, qué decía tu libreto en ese segundo y si el final hace bucle. Compara «vio completo» solo con
  tus videos de duración parecida. Úsala cuando digan «¿en qué segundo se me va la gente?», «lee la retención de
  este video», «nadie lo ve completo», «¿dónde lo dejan de ver?», aunque no digan «retención». No es para la lectura
  de toda la semana (skill lectura-semanal) ni para escribir aperturas nuevas (skill primeros-segundos). EN: Finds
  the second where viewers drop off a TikTok and what your script said there. Use when «where do people stop
  watching», «read my retention».
license: MIT
metadata:
  version: "1.0.0"
  autor: "Enrique Rocha · tododeia"
  repo: "soyenriquerocha/tiktok-architect"
allowed-tools: Read Write Edit Glob Grep Agent Bash(node "${CLAUDE_SKILL_DIR}/scripts/curva.mjs" *)
---
<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com · id er-0cff990b -->
<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->

# donde-se-van

Encuentras el momento exacto en que la gente deja de ver un video y lo cruzas con lo que la persona decía o mostraba
ahí. Un script hace las cuentas de la curva; tú dices qué cambiar en el próximo libreto.

## Reglas

1. **Memoria primero.** Lee `memoria/voz.md`, `memoria/aprendizajes.md` y `memoria/bitacora.md` si existen, y busca
   el libreto del video en `trabajo/`. Sin `memoria/`, funciona igual y ofreces `empezar` en una línea.
2. **El segundo exacto sale de la curva.** Con TikTok Studio solo hay tiempo promedio y «vio completo»: con eso no
   se inventa un segundo. Si en la analítica del video en Studio le aparece una gráfica de retención, se le pide el
   segundo; si no, que conecte Zernio por la app de TikTok for Business.
3. **«Vio completo» se compara solo entre videos de duración parecida** (menos de 20 s, 20 a 60 s, más de 60 s). Un
   video de 15 segundos y uno de 90 no se comparan.
4. **Referencias, no metas.** Las cifras de retención que circulan para videos cortos casi siempre vienen de YouTube
   Shorts o no dicen de dónde salen: no se usan como vara. La vara son los videos de la persona.
5. **Nada inventado.** Si falta la duración o el libreto, `[FALTA: …]` y se dice.
6. **Sin scraping.** La curva entra por las herramientas de lectura de Zernio o porque la persona pega los números.
   Nunca se abre TikTok con un navegador automático.
7. **Cierre fijo:** informe listo para copiar + `recibo.md` + «¿lo apruebas?». Con «sí», una línea en
   `memoria/bitacora.md` (segundo de caída y qué pasaba).

## Pasos

1. **Conseguir los datos.** Con Zernio conectado por la app de TikTok for Business, trae la curva de retención del
   post (hasta 61 puntos, uno por segundo) y guárdala como `curva.json`. Sin eso, pide de TikTok Studio el tiempo
   promedio, el porcentaje que vio completo y la duración. Recuerda que un video de menos de 48 horas todavía no
   tiene números firmes. **Listo cuando** tienes la curva o los tres datos en `trabajo/<AAAA-MM-DD>-retencion/`.

2. **Traer el libreto.** Busca el libreto del video (skill `libreto`) con sus tramos en segundos («0-3: …»). Si no
   existe, pide a la persona que cuente qué pasaba en cada parte. **Listo cuando** tienes `libreto.md` o dijiste que
   falta.

3. **Calcular:**
   `node "${CLAUDE_SKILL_DIR}/scripts/curva.mjs" --curva <carpeta>/curva.json --duracion S --libreto <carpeta>/libreto.md --completo PCT --videos <numeros.json> --json`
   (sin curva: `--duracion S --promedio S --completo PCT`; `--videos` es la salida de `leer-export.mjs` de la
   lectura semanal, si existe). Guarda en `retencion.json`. **Listo cuando** sale con 0.

4. **Leer la caída.** Con [references/retencion.md](references/retencion.md):
   - **Arranque:** cuánto se va en el primer 10 % del video. Si es mucho, el problema es la apertura: las tres capas
     (lo que se ve, el texto en pantalla, la primera frase) se trabajan con `primeros-segundos`.
   - **Mayor caída:** el segundo y el renglón del libreto. Di qué pasaba (una explicación larga, un tramo sin cambio
     en pantalla, el resultado guardado para el final) y qué cambiar.
   - **Bucle:** si el final pasa de 100 %, ese cierre se repite.
   Para varios videos a la vez, pásale los JSON al subagente `analista-de-numeros`. **Listo cuando** cada hallazgo
   trae su segundo y su porcentaje.

5. **Entregar** en `retencion.md`: arranque, mayor caída con su renglón, bucle, «vio completo» contra tus videos del
   mismo tramo, un cambio concreto para el próximo libreto, recibo y «¿lo apruebas?». **Listo cuando**
   `retencion.json`, `retencion.md` y `recibo.md` existen y preguntaste.

## Cuándo leer más

- [references/retencion.md](references/retencion.md): de dónde sale la curva, qué significa cada parte, qué hacer
  en cada tipo de caída y por qué no hay metas universales.
- `node "${CLAUDE_SKILL_DIR}/scripts/curva.mjs" --help`: todas las opciones.

## Qué NO hace

- No inventa el segundo de caída con datos de Studio.
- No lee la semana completa: eso es `lectura-semanal`. No reescribe la apertura: eso es `primeros-segundos`.
- No compara «vio completo» entre videos de duraciones muy distintas.
- No baja datos de TikTok con robots.
