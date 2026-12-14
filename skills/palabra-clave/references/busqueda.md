# Búsqueda en TikTok

Cómo hacer que un video y un perfil aparezcan cuando alguien busca. Las cifras dicen su fuente; los límites del
script son puntos de partida.

## Por qué importa

- En una encuesta de Adobe de 2026 (807 consumidores en EE. UU.), el 49% ya usa TikTok como buscador (41% en 2024).
  Lo que más buscan: tutoriales (61%), reseñas (45%) e historias personales (41%). Matiz: la mayoría de la Gen Z sigue
  prefiriendo Google para buscar en general.
- En el informe TikTok Next 2026 para Latinoamérica, 1 de cada 4 usuarios busca algo en los primeros 30 segundos de
  abrir la app.

## Los tres lugares

| Lugar | Campo | Cómo |
|---|---|---|
| Dicho | `dicho` | En voz alta, en los primeros segundos. Los subtítulos lo repiten. |
| En pantalla | `pantalla` | En el texto de la apertura o en un texto grande al inicio. |
| En la descripción | `descripcion` | Al principio, en una frase natural; no una lista de palabras. |

El script acepta la palabra en cualquier orden y en plural («bodas: pasteles que…» cuenta para «pastel de boda»), y
también pegada en un hashtag (`#pasteldeboda`).

## Elegir la palabra

1. De lo que la persona copió de Creator Search Insights (búsquedas con demanda y pocos videos) o de
   `memoria/temas.md`.
2. De 2 a 4 palabras, como la escribe alguien que no te conoce.
3. Si el video es tutorial, reseña o historia personal, que se note («cómo armar un pastel de boda», «reseña de
   batidora para repostería»): es lo que más se busca. Las comparativas también funcionan como formato.

## Hashtags

- Desde mediados de 2025 TikTok solo cuenta 5.
- En el estudio de Buffer de 2026 (9.5M de posts, cada cuenta contra sí misma), los posts con hashtags llegaron a
  cerca de 11% más gente: casi nada con 1, más con 3 y más con 5, y funcionó en 64% de las cuentas. Es un efecto chico:
  vale probarlo unas semanas contra posts sin hashtags.
- De 3 a 5, relevantes y del tema; al menos uno repite la palabra clave. Nada de hashtags de moda que no tienen que ver.

## El perfil buscable (una vez)

| Pieza | Qué lleva | Ejemplo |
|---|---|---|
| Nombre visible | La palabra del tema, no solo tu nombre. El usuario (`@…`) no basta. | «Horno de Luz · pasteles de boda GDL» |
| Bio | Escrita alrededor de lo que alguien buscaría: a quién ayudas, a lograr qué, con qué. | «Pasteles de boda y por encargo en Guadalajara. Te enseño lo que pasa detrás del horno.» |
| Listas | Agrupan videos con títulos que alguien buscaría. | «Pasteles de boda», «Precios y pedidos» |

Lo cambia la persona en su app. El agente solo propone el texto.

## Copiar términos de búsqueda

- Dónde: en Creator Search Insights (busca «creator search insights» en la app) y, a veces, en la analítica de cada
  video en TikTok Studio. No salen completos en el export: se copian a mano o en captura.
- Cuándo: no antes de 48 horas de publicado.
- Cómo comparar: siempre la misma ventana para todos los videos (por ejemplo, los primeros 14 días). TikTok no explica
  cómo calcula el porcentaje ni el mínimo para que un término aparezca: sirve para comparar tus videos entre sí, no
  como volumen de búsqueda.

## Formato de `busqueda.json`

```json
{
  "palabra_clave": "pastel de boda",
  "dicho": "Este pastel de boda se hundió. Te digo por qué.",
  "pantalla": "¿Por qué se hunde un pastel de boda?",
  "descripcion": "Por qué se hunde un pastel de boda y los dos cambios que hice para que llegue entero. #pasteldeboda #reposteria #pastelesguadalajara",
  "hashtags": [],
  "perfil": { "nombre_visible": "Horno de Luz · pasteles de boda GDL", "bio": "…", "listas": ["Pasteles de boda"] },
  "comparar": [
    { "video": "pastel hundido", "ventana_dias": 14, "terminos": [ { "termino": "pastel de boda", "porcentaje": 22.5 } ] }
  ]
}
```

- `hashtags` es opcional: también se leen de la descripción.
- `perfil` y `comparar` son opcionales.
- El ejemplo completo está en `assets/busqueda-ejemplo.json`.
