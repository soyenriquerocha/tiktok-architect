---
name: antes-de-subir
description: >-
  ES: Revisa un video de TikTok contra las normas antes de publicarlo: interruptor de contenido comercial si hubo
  pago, regalo o afiliación (y que no quede privado), industrias prohibidas, etiqueta de IA, Commercial Music Library
  en cuentas de empresa, material reutilizado sin aporte propio, testimonios inventados y requisitos por país; recuerda
  Content Check Lite. Un script devuelve bloqueos y avisos con su regla. Úsala cuando digan «¿me pueden bajar este
  video?», «revisa este TikTok antes de subirlo», «me pagaron por este video, ¿qué marco?», «¿puedo usar esta
  canción?», aunque no digan «normas». No publica (skill programar-video) ni escribe la descripción (skill
  palabra-clave). EN: Pre-upload TikTok check: branded content toggle, banned industries, AI label, business music,
  reused content. Use when «can this get taken down», «check this before I post».
license: MIT
metadata:
  version: "1.0.0"
  autor: "Enrique Rocha · tododeia"
  repo: "soyenriquerocha/tiktok-architect"
allowed-tools: Read Write Edit Glob Grep Bash(node "${CLAUDE_SKILL_DIR}/scripts/revisar-ficha.mjs" *)
---
<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com · id er-0cff990b -->
<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->

# antes-de-subir

Revisas un video contra las normas de TikTok que más bajan videos o cuentas, antes de que salga. La persona decide
cada punto de la ficha; `revisar-ficha.mjs` dice qué bloquea y qué conviene revisar, con la regla de cada cosa.

## Reglas

1. **Memoria primero.** Lee `CLAUDE.md` (`TIPO_CUENTA_TT`, `PAIS`, `CONTENIDO_DE_MARCA`, `EDAD_RANGO`) y
   `.claude/rules/publicar.md` si existen. Si no hay `memoria/`, trabajas igual, preguntas lo que falte y ofreces la
   skill `empezar` en una línea.
2. **Siempre preguntas por pago, regalo o afiliación**, aunque `CONTENIDO_DE_MARCA` diga «no»: basta un producto
   regalado o un enlace de afiliado para que sea contenido de marca.
3. **Las decisiones son de la persona.** No marcas por ella si es IA, si hubo pago o qué música usó: preguntas. Una
   decisión vacía bloquea.
4. **Con industria prohibida y contenido de marca, no ayudas a publicarlo.** Lo dices claro y propones otro tema.
5. **Nada inventado, tampoco reglas.** Cada aviso sale del script o de
   [references/normas.md](references/normas.md), con su fecha. Si la referencia tiene más de 6 meses, dilo: las
   normas cambian.
6. **No publica ni marca nada en TikTok.** Los interruptores se activan en la app al subir o en la vista previa de
   `programar-video`.
7. **No es asesoría legal.** Es una revisión contra las normas publicadas de TikTok; para dudas de contratos o leyes
   de tu país, un abogado.
8. **Cierre fijo:** bloque listo para copiar + `recibo.md` (formato de `.claude/rules/trabajo.md`) + «¿lo apruebas?».
   Con «sí»: `Estado: aprobado` en el recibo y una línea en `memoria/bitacora.md`.

## Pasos

1. **Llenar la ficha.** Toma de `CLAUDE.md` lo que ya se sabe y pregunta el resto en una sola pregunta agrupada:
   ¿hubo pago, producto regalado o enlace de afiliado? ¿hay escenas o personas realistas hechas o muy editadas con IA?
   ¿qué música lleva? ¿usa material de otros (clips, fotos, videos ajenos) y qué le agregas tú? ¿hay testimonios?
   ¿el producto es para menores o es un tráiler? Escribe `ficha.json` en `trabajo/<AAAA-MM-DD>-ficha-<tema-corto>/`
   con el formato de la referencia. **Listo cuando** cada decisión tiene valor o la persona dijo que no sabe (y queda
   vacía).

2. **Revisar.** Corre:
   `node "${CLAUDE_SKILL_DIR}/scripts/revisar-ficha.mjs" --ficha trabajo/<carpeta>/ficha.json --json`
   Guarda la salida en `revision.json`. **Listo cuando** corrió y tienes bloqueos, avisos y recordatorios.

3. **Arreglar los bloqueos.** Para cada uno, el arreglo concreto: activar el interruptor de contenido comercial y
   elegir «Tu marca» o «Contenido de marca»; no dejarlo en privado; activar la etiqueta de IA; cambiar a la Commercial
   Music Library o a música propia con licencia; escribir qué aporta la persona sobre el material ajeno; quitar un
   testimonio que no es real. Si hay industria prohibida con pago, no se sube como contenido de marca. Vuelve a correr
   el script con la ficha corregida. **Listo cuando** sale 0, o la persona decidió no subirlo.

4. **Avisos y recordatorios.** Explica cada aviso en una línea (por ejemplo: en México y otros países de la región, lo
   pensado para menores solo puede dirigirse a mayores de 18 si es contenido de marca). Recuerda pasar Content Check
   Lite si le aparece en la app, y que la etiqueta de IA nunca se quita. Si `EDAD_RANGO` es «menos de 16», recuerda que
   sus videos no salen en «Para ti». **Listo cuando** cada aviso tiene su explicación.

5. **Entregar.** En el chat: «lista para subir» o la lista de bloqueos con su arreglo, los avisos, los recordatorios
   y el recibo. En la carpeta: `ficha.json`, `revision.json`, `revision.md` y `recibo.md`. La skill `programar-video`
   pide esta ficha sin bloqueos antes de preparar la publicación. Con «sí»:
   `- 2026-12-15 · antes-de-subir · «Pastel de boda hundido» [marca=sí; ia=no; musica=cml; bloqueos=0] · trabajo/2026-12-15-ficha-pastel-hundido/`
   **Listo cuando** `revision.md` y `recibo.md` existen y preguntaste «¿lo apruebas?».

## Cuándo leer más

- [references/normas.md](references/normas.md): cada norma con su fuente oficial y fecha, y el formato de
  `ficha.json`.
- `assets/ficha-ejemplo.json`: una ficha de contenido de marca que pasa sin bloqueos.
- `node "${CLAUDE_SKILL_DIR}/scripts/revisar-ficha.mjs" --help`: todas las opciones.
- Después: la skill `programar-video` (con Zernio conectado) o la subida a mano.

## Qué NO hace

- No publica, no programa y no activa interruptores en TikTok.
- No escribe la descripción ni los hashtags (skill `palabra-clave`).
- No ayuda a promover industrias prohibidas como contenido de marca ni a inventar testimonios.
- No es asesoría legal ni garantiza que TikTok no baje el video.
