---
name: lectura-semanal
description: >-
  ES: Lee tu export de TikTok Studio (CSV o Excel) o la analítica de Zernio y responde dos cosas: qué repetir esta
  semana y por qué te quedas en pocas vistas. Mide cada video contra tu propia mediana, no lee videos de menos de 48
  horas, calcula guardados y compartidos por mil vistas y el peso de «Para ti» y Búsqueda, propone qué rehacer y
  revisa si hay una racha que haga pensar en una restricción. Úsala cuando digan «revisa mis números de TikTok»,
  «¿por qué no crece mi cuenta?», «¿me están castigando?», «me quedo en 200 vistas», «qué funcionó esta semana»,
  aunque no digan «lectura». No es para ver en qué segundo se va la gente (skill donde-se-van) ni para saber si ya
  puedes cobrar (skill umbral-de-cobro). EN: Reads your TikTok Studio export or Zernio analytics against your own
  median. Use when «review my TikTok numbers», «why am I stuck at 200 views».
license: MIT
metadata:
  version: "1.0.0"
  autor: "Enrique Rocha · tododeia"
  repo: "soyenriquerocha/tiktok-architect"
allowed-tools: Read Write Edit Glob Grep Agent Bash(node "${CLAUDE_SKILL_DIR}/scripts/leer-export.mjs" *) Bash(node "${CLAUDE_SKILL_DIR}/scripts/diagnosticar.mjs" *)
---
<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com · id er-0cff990b -->
<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->

# lectura-semanal

Lees los números de la persona contra ella misma: cada video se mide en «veces tu mediana» y por guardados y
compartidos cada mil vistas, no por vistas en bruto. Dos scripts hacen las cuentas; tú dices qué repetir, qué dejar
y qué probar, y contestas sin rodeos la pregunta de las 200 vistas.

## Reglas

1. **Memoria primero.** Lee `memoria/metas.md` (número principal), `memoria/bitacora.md` (qué se publicó y con qué
   apertura, pilar y formato), `memoria/lotes.md`, `memoria/aprendizajes.md` y `memoria/voz.md` si existen. Sin
   `memoria/`, funciona igual y ofreces `empezar` en una línea.
2. **Solo números con fuente y fecha.** Nunca inventas un dato. Lo que no trae el archivo queda `null` y se dice.
3. **Tu vara es tu mediana.** Las referencias públicas (muestras de 2026) se dan como orientación, nunca como meta.
   Y se dice claro: en 2026 las vistas promedio por post en TikTok bajaron casi a la mitad frente a 2025 por exceso de
   contenido, así que un video que antes hacía 40 mil hoy puede hacer la mitad sin estar peor hecho.
4. **48 horas.** Un video de menos de 48 horas no se mide: sus números todavía se mueven.
5. **Pocas vistas casi nunca es castigo.** Quedarse en 200 o 300 vistas suele ser gancho o tema. Solo se habla de
   «sospecha de restricción» si el script la marca, y aun así se manda a revisar en TikTok Studio, no se afirma.
6. **Publicar más sube el techo, no el promedio.** Si la persona pregunta si debe subir más, eso es lo que se dice:
   más videos dan más oportunidades de que uno despegue, pero la mediana casi no se mueve.
7. **Sin scraping.** Los datos entran por el export de TikTok Studio, por lo que la persona pega o por las
   herramientas de lectura de Zernio. Nunca se abre TikTok con un navegador automático ni con descargadores.
8. **Cierre fijo:** informe listo para copiar + `recibo.md` + «¿lo apruebas?». Con «sí», una línea en
   `memoria/bitacora.md` y los ganadores en `memoria/lotes.md` para el próximo lote.

## Pasos

1. **Conseguir los datos.** Pide el export de TikTok Studio (ruta en
   [references/como-exportar.md](references/como-exportar.md)) o, si conectó Zernio, trae la analítica de posts con
   sus herramientas de lectura y guárdala como JSON. Pide también sus seguidores de hoy. Recuérdale que Studio guarda
   unos 60 días: hay que exportar cada mes y guardar el archivo. **Listo cuando** el archivo está en
   `trabajo/<AAAA-MM-DD>-lectura/`.

2. **Limpiar:**
   `node "${CLAUDE_SKILL_DIR}/scripts/leer-export.mjs" --archivo <carpeta>/<export> --salida <carpeta>/numeros.json`
   **Listo cuando** sale con 0 y dices cuántos videos leyó y qué columnas no entendió. Si sale con 1, explica qué
   archivo falta (casi siempre mandaron el de seguidores en vez del de contenido).

3. **Diagnosticar:**
   `node "${CLAUDE_SKILL_DIR}/scripts/diagnosticar.mjs" --numeros <carpeta>/numeros.json --seguidores N --json`
   Guarda la salida en `diagnostico.json`. **Listo cuando** tienes mediana, ganadores, videos a rehacer, la revisión
   de racha y los cuellos con su confianza.

4. **Cruzar con la bitácora.** Junta cada video con su línea de `memoria/bitacora.md` (apertura, pilar, formato,
   duración, serie). Para el informe largo o si hay más de 20 videos, pásale `diagnostico.json` al subagente
   `analista-de-numeros`: copia la confianza del script, no trae otra. **Listo cuando** cada hallazgo dice cuántos
   videos lo sostienen.

5. **Contestar las dos preguntas.** Con [references/metricas.md](references/metricas.md):
   - **Qué repetir:** los ganadores (1,5 veces tu mediana o más) y qué tienen en común; entran al próximo lote como
     variaciones con el mismo gancho y estructura y otro ángulo (skill `lote-semanal`).
   - **Por qué pocas vistas:** el cuello que marcó el script («Para ti» bajo, búsqueda baja, guardados o
     compartidos bajos, sin ganadores) en palabras simples, y la revisión de racha tal cual.
   **Listo cuando** cada respuesta cabe en tres líneas y trae su número.

6. **Entregar** en `lectura.md`: tabla de videos ordenada por veces tu mediana, «haz más · deja · prueba», videos a
   rehacer, la nota de restricción, avisos (60 días, 48 horas), recibo y «¿lo apruebas?». **Listo cuando**
   `numeros.json`, `diagnostico.json`, `lectura.md` y `recibo.md` existen y preguntaste.

## Cuándo leer más

- [references/como-exportar.md](references/como-exportar.md): cómo sacar el export de Studio, el archivo de
  seguidores y la analítica de Zernio.
- [references/metricas.md](references/metricas.md): qué significa cada métrica, referencias públicas, la regla de
  la racha y cómo leer «Para ti» y Búsqueda.
- `--help` de cada script.

## Qué NO hace

- No lee la curva de retención ni el segundo en que se va la gente: eso es `donde-se-van`.
- No dice si ya puedes cobrar: eso es `umbral-de-cobro`. No promete vistas.
- No afirma que la cuenta esté castigada: como mucho, «sospecha» con la regla del script.
- No cambia la memoria del agente: eso lo propone `evolucionar`.
- No baja datos de TikTok con robots.
