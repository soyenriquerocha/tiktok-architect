# Montones, respuestas y mensajes automáticos

## Contenido
1. [Los cinco montones](#1-los-cinco-montones)
2. [Cómo se contesta cada uno](#2-cómo-se-contesta-cada-uno)
3. [Menores y datos personales](#3-menores-y-datos-personales)
4. [Mensajes automáticos nativos](#4-mensajes-automáticos-nativos)
5. [Herramientas de seguridad de TikTok](#5-herramientas-de-seguridad-de-tiktok)
6. [Formato de entrada](#6-formato-de-entrada)

## 1. Los cinco montones

| Montón | Qué es | Ejemplo |
|---|---|---|
| `compra` | pregunta por precio, envío, disponibilidad o pide el enlace | «¿hacen envíos a Puebla?» |
| `pregunta` | duda sobre el tema del video | «¿por qué se me agrieta?» |
| `critica` | desacuerdo o queja | «eso no funciona» |
| `aplauso` | agradecimiento o elogio | «me sirvió muchísimo» |
| `ruido` | emojis solos, risa, «primero», spam, «sígueme» | «🔥🔥» |

El script reconoce los casos claros con un léxico propio y deja el resto en `sin_clasificar` para que lo leas. Las
marcas `posible_menor` y `datos_personales` van aparte del montón.

## 2. Cómo se contesta cada uno

- **Compra:** se contesta en público con lo justo y se deja la puerta abierta («te mando los detalles por mensaje»
  solo si la persona tiene mensajes y ya le escribieron). Precio y entrega salen de `memoria/marca.md`; si no están,
  `[FALTA: …]`.
- **Pregunta:** si cabe en una línea, se contesta y se cierra con otra pregunta corta para que siga la conversación.
  Si no cabe, se propone un video de respuesta (se graba desde el mismo comentario) y la pregunta va a
  `memoria/temas.md`.
- **Crítica:** primero se reconoce lo que tenga de cierto, después tu punto, sin sarcasmo y sin pelear. Si es un
  insulto sin contenido, no se contesta; ocultarlo o bloquear lo decide la persona.
- **Aplauso:** corto, con el nombre una vez como mucho. Si hay muchos, un «me gusta» de la persona basta.
- **Ruido:** no se contesta.

Cada respuesta con la voz de `memoria/voz.md`. Nada de la misma respuesta pegada a varios. Contestar es una acción
que la persona aprueba: tú redactas en lotes.

## 3. Menores y datos personales

- TikTok pide 16 años para mensajes privados y para salir en «Para ti». A quien parece menor no se le ofrece nada,
  no se le piden datos y no se le manda a otra app; se le contesta en público, en general, o no se le contesta.
- En productos pensados para menores y en contenido de marca, TikTok no deja hablarles a menores en varios países
  de Latinoamérica: si el comentario es de un niño pidiendo comprar, no se contesta con oferta.
- Correos, teléfonos y direcciones que deja la gente: el script los oculta en su salida. Se sugiere a la persona
  ocultar el comentario y no se copian a `memoria/`. Los datos de terceros se quedan en la carpeta local del
  proyecto y no se suben a otros servicios.

## 4. Mensajes automáticos nativos

Solo cuentas comerciales verificadas o con acceso avanzado. Se activan en Perfil > menú > Business suite > Message
center y hay que permitir mensajes de todos en Configuración y privacidad.

| Tipo | Tope |
|---|---|
| Bienvenida (a quien escribe por primera vez) | 250 caracteres |
| Palabra clave (responde cuando el mensaje coincide exacto) | 40 la palabra, 500 la respuesta |
| Pregunta sugerida (la persona la toca y recibe la respuesta) | 80 la pregunta, 200 la respuesta |

Cada mensaje pasa por moderación de 1 a 5 días hábiles, no se edita mientras está en revisión y cualquier cambio
vuelve a revisión. El script revisa topes, palabras clave únicas, que nada pida datos y que nada mande a otra app.

Formato de `automensajes.json`:
```json
{
  "bienvenida": "texto",
  "palabras_clave": [ { "palabra": "precio", "respuesta": "texto" } ],
  "preguntas": [ { "pregunta": "¿Hacen envíos?", "respuesta": "texto" } ]
}
```

La bandeja profesional de TikTok también guarda respuestas rápidas a preguntas frecuentes que la persona manda con
un toque: puedes redactarlas con las mismas reglas.

## 5. Herramientas de seguridad de TikTok

- **Creator Care Mode:** filtra comentarios ofensivos y de cuentas que suelen ser reportadas; aprende de lo que la
  persona borra. Sugiérelo antes de crecer.
- **Palabras silenciadas en LIVE:** armar la lista antes de transmitir.
- **Content Check Lite:** antes de publicar, avisa si el video probablemente no entra a «Para ti».

TikTok no publicó requisitos ni países de todas: si no le aparecen, no se insiste.

## 6. Formato de entrada

- Pegado: una línea por comentario, `@usuario: texto`.
- CSV: columnas `usuario` y `texto` (o `username`, `comment`).
- JSON del conector: una lista o `{ "comments": [...] }`, `{ "data": [...] }`, `{ "messages": [...] }`, con
  `text`/`message` y `username`/`author`.
