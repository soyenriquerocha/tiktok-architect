---
name: umbral-de-cobro
description: >-
  ES: Dice qué formas de cobrar en TikTok podrían aplicarte según tu país, tu edad, tu tipo de cuenta y los números
  de tu export (Creator Rewards, TikTok One, LIVE y regalos, afiliados de TikTok Shop, misiones de marca,
  suscripciones) y cuánto te falta para cada umbral, siempre «según lo publicado; confírmalo en TikTok Studio >
  Monetización». Nunca estima ingresos ni pago por vista. Úsala cuando digan «¿ya puedo cobrar en TikTok?», «¿cuánto
  me falta para Creator Rewards?», «¿TikTok paga en Colombia?», «¿cómo gano dinero con mi cuenta?», aunque no digan
  «monetizar». No es para vender productos en TikTok Shop (skill margen-tienda) ni para leer tus números de la
  semana (skill lectura-semanal). EN: Checks which TikTok monetization programs might apply to you and how far you
  are from each published threshold, never estimating income. Use when «can I get paid on TikTok».
license: MIT
metadata:
  version: "1.0.0"
  autor: "Enrique Rocha · tododeia"
  repo: "soyenriquerocha/tiktok-architect"
allowed-tools: Read Write Edit Glob Grep Bash(node "${CLAUDE_SKILL_DIR}/scripts/umbrales.mjs" *)
---
<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com · id er-0cff990b -->
<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->

# umbral-de-cobro

Revisas, con lo que TikTok y la prensa publicaron, qué formas de cobrar podrían abrirse para la persona y cuánto le
falta para cada una. Un script hace la tabla; tú la dices en palabras simples y mandas a confirmar en la app.

## Reglas

1. **Memoria primero.** Lee `CLAUDE.md` y `memoria/metas.md` (país, edad, tipo de cuenta) y `memoria/aprendizajes.md`
   si existen. Sin `memoria/`, pregunta país y edad antes de cualquier otra cosa y ofreces `empezar` en una línea.
2. **País y edad primero.** Casi todo pide 18 años o más y Creator Rewards solo opera en ocho países según las
   fuentes de 2026: Estados Unidos, Reino Unido, Alemania, Francia, Japón, Corea del Sur, Brasil y México (el único
   de habla hispana). Si el país no está en la lista, la respuesta es «no se sabe en tu país», nunca «sí».
3. **Nunca dinero.** No calculas ingresos, pago por vista ni «cuánto ganarías». TikTok no publica tarifas y dice que
   no todos los videos generan pago. Las cifras de casos destacados que salen en la prensa no son promedio.
4. **Siempre «confírmalo en TikTok Studio > Monetización».** Varias cifras salen de notas de prensa, no de páginas
   oficiales: cada fila lleva su fuente y su fecha.
5. **LIVE sin cifra.** TikTok pide 18 años y un mínimo de seguidores que no publica. Se manda a revisar en la app si
   ya tiene acceso.
6. **Nada inventado.** Lo que no se sabe queda «no se sabe» con el dato que falta.
7. **Sin scraping.** Los números salen del export de TikTok Studio o de lo que la persona dice.
8. **Cierre fijo:** tabla lista para copiar + `recibo.md` + «¿lo apruebas?». Con «sí», una línea en
   `memoria/bitacora.md`.

## Pasos

1. **Juntar el perfil.** País (código de 2 letras), rango de edad del dueño de la cuenta («menos de 16», «16-17»,
   «18+»), tipo de cuenta (personal, creador, empresa) y seguidores de hoy. **Listo cuando** tienes los cuatro o
   marcaste `[FALTA: …]` en los que no.

2. **Juntar los números.** Si hay una lectura reciente, usa su `numeros.json` (salida de `leer-export.mjs`); si no,
   pide vistas de los últimos 30 días, videos publicados en 30 días y cuántos duran un minuto o más. **Listo cuando**
   tienes los números o dijiste cuáles faltan.

3. **Calcular:**
   `node "${CLAUDE_SKILL_DIR}/scripts/umbrales.mjs" --pais MX --edad 18+ --tipo creador --seguidores N --numeros <numeros.json> --json`
   Guarda en `trabajo/<AAAA-MM-DD>-cobro/umbrales.json`. **Listo cuando** sale con 0.

4. **Decirlo en palabras.** Con [references/umbrales.md](references/umbrales.md): primero lo que «cumples», después
   lo que «no cumples» con cuánto falta, y al final lo que «no se sabe». Si Creator Rewards aplica, di que solo paga
   videos originales de un minuto o más y que en México hay un programa encima que premia producción cuidada y al
   creador a cuadro (sin cifra por vista). Si no aplica en su país, propone lo que no depende de ese programa: TikTok One
   (revisa con «Comprobar elegibilidad» si está disponible en tu país; no hay lista pública de países),
   colaboraciones directas con marcas y vender por fuera. **Listo cuando** cada forma tiene su
   estado, su distancia y «confírmalo en TikTok Studio > Monetización».

5. **Entregar** en `cobro.md`: la tabla, qué hacer primero (casi siempre: videos de un minuto o más si el tema da y
   el programa aplica), recibo y «¿lo apruebas?». **Listo cuando** `umbrales.json`, `cobro.md` y `recibo.md` existen
   y preguntaste.

## Cuándo leer más

- [references/umbrales.md](references/umbrales.md): la tabla de umbrales con fuente y fecha, qué cuenta para Creator
  Rewards, el programa especial de México, TikTok One y LIVE.
- `node "${CLAUDE_SKILL_DIR}/scripts/umbrales.mjs" --help`: todas las opciones.

## Qué NO hace

- No calcula ingresos, pago por vista ni promete que vas a cobrar.
- No te inscribe en ningún programa: eso lo haces tú en TikTok Studio.
- No arma el margen de una tienda: eso es `margen-tienda`.
- No recomienda alargar videos por dinero si el programa no está confirmado en tu país.
