# Fuentes y filtros del banco de temas

Cómo se junta cada fuente sin automatizar nada, el formato que lee `ordenar-temas.mjs` y cómo se filtra un tema.

## Las cuatro fuentes

| `tipo` | De dónde sale | Cómo se junta | Qué cuenta |
|---|---|---|---|
| `busqueda` | Creator Search Insights, dentro de la app de TikTok | Busca «creator search insights» en la app, entra a las búsquedas de tu tema y copia (o captura) las que muestran mucha demanda y pocos videos. | Cada línea es un término. Marca `pocos_videos: true` solo si la app lo mostró así. |
| `comentarios` | Tus videos o videos de cuentas de tu nicho | Abre los videos recientes y copia las preguntas que nadie contestó. En cuentas ajenas, elige las de tamaño parecido al tuyo o algo mayor y solo los videos que superaron por mucho el promedio de esa misma cuenta. | Solo las preguntas (con «?» o que arrancan como pregunta). Los aplausos se descartan. |
| `atipico` | Videos del nicho que rompieron el promedio de su cuenta | Anota el título o la idea del video, no su guion. | Cada línea es un tema que ya probó tener demanda. |
| `comunidad` | `memoria/temas.md` | Lo que dejó la skill `comunidad`: preguntas que no se contestan en una línea. | Solo las preguntas. |

Todo se mira a mano en la app o se copia de lo que la persona ya tiene. Nada de navegador automático, curl sobre
tiktok.com, descargadores ni actores de Apify: van contra los Términos de TikTok (sección 3.4) y la guardia los niega.

## Formato de `fuentes.json`

```json
{
  "pilares": ["pasteles por encargo", "precios", "detrás del horno"],
  "fuentes": [
    { "tipo": "busqueda", "nombre": "Creator Search Insights, 2026-12-13",
      "items": [ { "texto": "precio de pastel por encargo", "pocos_videos": true }, "pastel tres leches sin horno" ] },
    { "tipo": "comentarios", "nombre": "mis comentarios, video del 2026-12-08",
      "texto": "¿Cuánto cobras por un pastel de encargo? ¿Haces envíos a Zapopan?" },
    { "tipo": "atipico", "nombre": "cuenta de repostería de mi ciudad (mirada a mano)",
      "items": ["Cuánto cobrar por un pastel por encargo"] },
    { "tipo": "comunidad", "nombre": "memoria/temas.md", "texto": "¿Los envíos a Zapopan cuestan extra?" }
  ]
}
```

- `nombre` dice de dónde y cuándo salió; no lleva el usuario de nadie.
- Una fuente puede traer `texto` (una entrada por línea), `items` o los dos.
- Una línea con dos preguntas se parte en dos.

## Cómo ordena el script

1. Quita tildes, signos y palabras vacías, y junta singular con plural («pasteles» y «pastel»).
2. Junta dos entradas cuando comparten 2 palabras con contenido o más (1 si alguna de las dos solo tiene una).
3. Ordena por cuántas fuentes distintas piden el tema, luego por búsquedas con pocos videos, luego por menciones.
4. Busca el pilar con más palabras en común. Si no hay ninguno, avisa.

El orden dice qué tema se pidió más veces y en más lugares. No dice cuántas vistas tendrá.

## Los cuatro filtros

Cada tema que llega al lote pasa por estas cuatro preguntas. Un «no» y se reescribe o se va.

| Filtro | Pregunta | Señal de que falla | Cómo se arregla |
|---|---|---|---|
| Dolor | ¿A alguien le duele esto de verdad? | Nadie perdería nada por no saberlo. | Amárralo a lo que cuesta: dinero, tiempo, vergüenza, un pedido perdido. |
| No obvio | ¿Dice algo que quien ya sabe del tema no sabía? | Es lo primero que sale en cualquier búsqueda. | Cuenta cómo lo haces tú, con tu número o tu error. |
| Claro | ¿Se entiende a la primera, sin contexto de otros videos? | Necesita «como dije en el video anterior». | Una sola idea por video; lo demás va a otro. |
| Aplicable | ¿Se puede usar hoy mismo? | Termina en «depende». | Da el paso, la cifra o la plantilla concreta. |

Ejemplo:
- Tema crudo: «precios de pasteles».
- Después de los filtros: «Lo que incluye el precio de mi pastel de boda de 3 pisos (y lo que cobro aparte)».

Los «3 tips de…» genéricos están saturados y cualquier IA los produce: el ángulo propio (tu experiencia, tu postura)
es lo que nadie más puede copiar.

## Formato de `memoria/temas.md`

Si el archivo ya existe con otro formato, respétalo. Si no, este:

```markdown
# Banco de temas

## Pendientes
- 2026-12-14 · Lo que incluye el precio de mi pastel de boda de 3 pisos · pilar: precios · fuentes: 3 · pocos videos
- 2026-12-14 · Cómo llego a Zapopan sin que el pastel se mueva · pilar: pasteles por encargo · fuentes: 2

## Usados
- 2026-12-16 · Lo que incluye el precio… · trabajo/2026-12-16-libreto-precio-boda/
```

`lote-semanal` toma de «Pendientes» y, cuando un tema se graba, pasa a «Usados» con la carpeta de su libreto.
