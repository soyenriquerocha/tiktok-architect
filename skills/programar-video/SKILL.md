---
name: programar-video
description: >-
  ES: Programa o sube como borrador un video de TikTok por Zernio, solo con tu «sí»: lee las opciones de privacidad
  de tu cuenta, te enseña la vista previa completa, tú eliges la privacidad de una lista sin ninguna marcada y solo
  entonces crea el post, uno por uno y sin reintentos en bucle. Sin conector, te deja la lista para subirlo a mano.
  Úsala cuando digan «programa el video del martes a las 7», «súbelo como borrador», «deja listo el post de
  mañana», «publica este TikTok», aunque no digan «programar». Esta skill la dispara la persona escribiendo su
  comando. No es para escribir la descripción y los hashtags (skill palabra-clave) ni para revisar normas antes de
  subir (skill antes-de-subir). EN: Schedules or drafts a TikTok video through Zernio only after a full preview and
  your explicit yes. Use when «schedule my TikTok», «upload as draft».
license: MIT
metadata:
  version: "1.0.0"
  autor: "Enrique Rocha · tododeia"
  repo: "soyenriquerocha/tiktok-architect"
disable-model-invocation: true
allowed-tools: Read Write Edit Glob Grep Bash(node "${CLAUDE_SKILL_DIR}/scripts/previa.mjs" *)
---
<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com · id er-0cff990b -->
<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->

# programar-video

La única skill de este plugin que saca algo a TikTok. Por eso va con candado doble: un script revisa la publicación
antes de pedir el «sí» y la guardia del plugin te pregunta otra vez antes de que el conector haga cualquier cosa.
Solo funciona en Claude Code: fuera de ahí (por ejemplo en claude.ai) el candado disable-model-invocation no existe,
así que allá no la uses para publicar.

## Reglas

1. **Memoria primero.** Lee `memoria/voz.md`, `memoria/aprendizajes.md`, `memoria/bitacora.md` y
   `.claude/rules/publicar.md` si existen. De ahí salen tu usuario, tu zona horaria y los posts que ya programaste.
   Sin `memoria/`, trabajas igual y ofreces la skill `empezar` en una línea.
2. **Nada sale sin «sí» en este mismo turno.** Primero la vista previa completa (video, descripción, privacidad,
   fecha y hora en tu zona, contenido comercial). El silencio, un «ok» de hace rato o un «sí» a otra cosa no cuentan.
3. **Los dos flags de consentimiento** (`content_preview_confirmed` y `express_consent_given`, los que pide TikTok para
   decir que viste la vista previa y que das permiso) **se quedan en `false` en todo archivo.** Solo se ponen en
   `true` dentro de la llamada al conector, después de tu «sí» a esa vista previa. Nunca los pongas por tu cuenta.
4. **La privacidad la eliges tú.** Se leen las opciones que da tu cuenta (creator-info, la consulta que dice qué
   privacidades tienes disponibles) y se te enseñan en lista, sin ninguna marcada. Nada de «público por defecto».
5. **Uno por uno.** Un post por llamada, sin ráfagas. Si el conector responde con error o con «demasiados posts», se
   para, se te dice qué pasó y no se reintenta en bucle.
6. **La ficha de `antes-de-subir` va primero.** Si tiene bloqueos (industria prohibida, contenido de marca sin
   interruptor, una decisión vacía), no se programa.
7. **Contenido comercial.** Si hubo pago, producto regalado o afiliación, el interruptor va encendido con «Tu marca»
   o «Contenido de marca», y el contenido de marca no puede quedar en «Solo yo».
8. **Sin scraping.** Solo se usa el conector que tú conectaste (Zernio) o la API oficial con tu propia app. Nunca se
   abre TikTok con un navegador automático.
9. **Cierre fijo:** vista previa lista para copiar + `recibo.md` + «¿lo programo así?». Con «sí» y el post creado,
   una línea en `memoria/bitacora.md` con el formato `programado AAAA-MM-DD HH:MM`, que es el que lee el script para
   no amontonar posts.

## Pasos

1. **Ver con qué se publica.** Revisa si Zernio está conectado (sus herramientas de cuentas responden). Si no,
   sigue por el camino a mano (paso 8). Si la persona tiene su propia app de TikTok, pregunta si pasó la auditoría:
   sin auditoría todo sale en «Solo yo». **Listo cuando** sabes la vía: `zernio`, `api` o `manual`.

2. **Juntar el post.** Del lote y de las skills `palabra-clave` y `antes-de-subir`: archivo del video, duración en
   segundos, descripción con hashtags, fecha y hora en la zona de la persona y si hubo pago o regalo. Lo que falte,
   `[FALTA: …]` y se pregunta. **Listo cuando** existe `trabajo/<AAAA-MM-DD>-<video>/post.json` con el formato de
   [references/publicar.md](references/publicar.md) y los flags en `false`.

3. **Leer las privacidades.** Con Zernio (o con la API oficial, paso 7), consulta creator-info de la cuenta y copia la lista tal cual en
   `opciones_privacidad`. Enséñala en palabras («Todos», «Seguidores», «Solo yo»…), sin marcar ninguna, y escribe en
   `privacidad` la que elija la persona. **Listo cuando** la privacidad salió de su respuesta, no de ti.

4. **Revisar por código:**
   `node "${CLAUDE_SKILL_DIR}/scripts/previa.mjs" --post <carpeta>/post.json --ficha trabajo/<AAAA-MM-DD>-ficha-<tema>/revision.json --bitacora memoria/bitacora.md`
   La ficha es el `revision.json` que guardó `antes-de-subir` en su propia carpeta, no en la del video. Si solo
   tienes su `ficha.json`, pásalo igual: el script lo revisa con el de `antes-de-subir`. Si `memoria/bitacora.md` no
   existe (usas la skill sola), el script la toma como vacía y te lo avisa. **Listo cuando** sale con 0. Si sale con 1, arregla cada punto de «Falta» y vuelve a correrlo; los avisos (otro
   post muy cerca, más de tres el mismo día, app sin auditar) se le dicen a la persona.

5. **Enseñar la vista previa y preguntar.** Copia el bloque «Vista previa» del script, más la confirmación de uso de
   música (en cuentas de empresa, solo sonidos de la Commercial Music Library, la biblioteca con licencia para
   negocios). Pregunta: «¿Lo programo así?». **Listo cuando** la persona contestó. Si no es un «sí» claro, no sigues.

6. **Crear el post (solo con «sí»).** Con Zernio, llama a la herramienta que crea el post para TikTok con la
   privacidad elegida, el modo (programado, borrador a tu bandeja o ahora) y, en esa misma llamada, los dos flags en
   `true`. La guardia te va a preguntar: es normal. Una sola llamada. Guarda la respuesta (id y estado) en
   `<carpeta>/respuesta.json`. **Listo cuando** el conector confirma el post o el error quedó dicho tal cual.

7. **Crear el post por la API oficial (vía `api`, solo con «sí»).** Solo si la persona tiene su propia app aprobada
   en TikTok for Developers. La llave se lee de `process.env.TIKTOK_ACCESS_TOKEN` (o de la variable de entorno en el
   comando); nunca se escribe, se imprime ni se pega en un archivo. En el paso 3, las privacidades salen de
   `POST https://open.tiktokapis.com/v2/post/publish/creator_info/query/`; esa lectura no la frena la guardia. Ya con el «sí», haz **una sola llamada** a la ruta de publicar de `/v2/post/publish/` que diga
   [references/publicar.md](references/publicar.md) (publicar directo o mandar a tu bandeja), con la privacidad
   elegida y los dos flags en `true` solo en esa llamada. La guardia pregunta por `tt-api-publicar`: es normal.
   Recuérdale antes que, si la app no pasó la auditoría, el video sale en «Solo yo». Guarda la respuesta en
   `<carpeta>/respuesta.json` y revisa el estado con `/v2/post/publish/status/fetch/`. Sin reintentos en bucle.
   **Listo cuando** TikTok devolvió el id de la publicación o el error quedó dicho tal cual.

8. **Camino a mano (sin conector).** Entrega la lista para subirlo desde la app: archivo, descripción para copiar,
   privacidad, interruptor de contenido comercial, etiqueta de IA si aplica, música, y pasar Content Check Lite (el
   aviso de TikTok que dice si el video podría no entrar a «Para ti») antes de publicar. Puedes mencionar una vez que
   Zernio es una forma de programar desde aquí (link de Enrique, el creador de esta herramienta:
   `https://zernio.link/enrique-rocha`), sin que sea requisito. **Listo cuando** la lista está en `recibo.md`.

9. **Cerrar.** `recibo.md` con estado, vía, privacidad, fecha y el id del post. Con «sí», la línea en
   `memoria/bitacora.md`. **Listo cuando** el recibo existe y la bitácora tiene la línea.

## Cuándo leer más

- [references/publicar.md](references/publicar.md): formato de `post.json`, qué es cada privacidad, qué hace Zernio
  y qué no, la API oficial y qué hacer con cada error.
- `node "${CLAUDE_SKILL_DIR}/scripts/previa.mjs" --help`: todas las opciones.

## Qué NO hace

- No pone los flags de consentimiento en `true` sin tu «sí» a la vista previa, y no elige la privacidad por ti.
- No escribe la descripción ni elige hashtags: eso es `palabra-clave`. No revisa normas: eso es `antes-de-subir`.
- No promociona ni gasta dinero (Promote, Spark Ads): eso queda fuera del plugin y la guardia lo frena.
- No publica en ráfaga, no reintenta en bucle y no contesta comentarios ni mensajes.
- No entra a TikTok con robots ni con tu cookie de sesión.
