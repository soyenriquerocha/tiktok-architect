# Familias de apertura

La apertura son los primeros 2 o 3 segundos del video. En ese tiempo pasan tres cosas a la vez, y cada una atrapa a un
espectador distinto: el que mira, el que lee y el que escucha.

## Las tres capas

| Capa | Campo | Qué hace | Límite que revisa `capas.mjs` |
|---|---|---|---|
| Lo que se ve | `visual` | Algo inesperado en el primer segundo: un objeto raro, un resultado, un movimiento, un antes. | Que exista. |
| Texto en pantalla | `texto` | Nombra un dolor o una duda con pocas palabras, en un color que resalte sobre el fondo. | 9 palabras o menos: límite propio, pensado para leerse de un vistazo en un celular. |
| Primera frase | `frase` | Lo primero que se dice. Ya es el punto, sin saludo. | 10 palabras o menos: unos 4 segundos a 160 palabras por minuto. |

La palabra clave (la que alguien buscaría) va en el texto o en la frase: así la búsqueda de TikTok sabe de qué trata.

## Las cuatro familias

En un preprint de 2025 que revisó 46,605 aperturas de más de 20 categorías, las que abren una duda o meten urgencia
rindieron más que las de «cómo hacer» o las que le hablan directo al espectador, en casi todas las categorías. Las
emocionales eran pocas (3.2%) y sacaron proporcionalmente más comentarios y compartidos. Ojo: midió likes, comentarios
y compartidos, no retención, y el largo que mejor funciona cambió mucho por nicho. Por eso se escriben de varias
familias y la cuenta propia decide.

| Familia | Qué hace | Ejemplo (repostería) | Trampa |
|---|---|---|---|
| `duda` | Abre una pregunta o un hueco que solo se cierra si te quedas. | Texto: «¿Por qué se hunde un pastel de boda?» · Frase: «Este pastel de boda se hundió. Te digo por qué.» | Prometer una respuesta que el video no da. |
| `urgencia` | Pone un plazo o una consecuencia cercana. | Texto: «Pastel de boda: pídelo con 6 semanas» · Frase: «¿Te casas en enero? Tu pastel de boda va hoy.» | Urgencia falsa: si no es cierto, se nota. |
| `directa` | Dice qué vas a ver, sin rodeos. | Texto: «Pastel de boda en 3 pisos, paso a paso» · Frase: «Así armo un pastel de boda de tres pisos.» | Sonar a tutorial genérico; necesita un visual fuerte. |
| `emocional` | Arranca con una persona y lo que sintió. | Texto: «Su abuela hacía este pastel de boda» · Frase: «Me pidió el pastel de boda que hacía su abuela.» | Exagerar o inventar la historia. |

## Lo que tienen las que funcionan

- **Resultado al frente.** Si puedes, enseña en el primer segundo a dónde llegas (el pastel terminado, el número, el
  antes y después) y cuenta después cómo.
- **Tema claro.** Quien no te sigue tiene que entender de qué va sin haber visto tus otros videos.
- **Algo que se mueve.** Un corte, un acercamiento, un objeto que entra: el primer segundo no es una cara quieta.
- **Tu voz.** Las palabras de `memoria/voz.md`. Una apertura que podría decir cualquiera no es tuya.

## Copiar la forma de un video que funcionó

Si la persona pega un video que funcionó en su nicho, mira sus primeros segundos y anota solo la forma:

| Se toma | No se toma |
|---|---|
| El tipo de primeras palabras («Nadie te dice…», una pregunta, una cifra) | Las frases tal cual |
| Dónde va el texto y de qué color | El guion o el orden de sus ideas |
| Qué se ve y desde qué ángulo | Su música si eres cuenta de empresa (ver `antes-de-subir`) |
| Si hay corte de audio o un acercamiento | El nombre del creador |

El cuerpo del video lo llena la persona con lo suyo.

## Formato de `aperturas.json`

```json
{
  "palabra_clave": "pastel de boda",
  "aperturas": [
    { "familia": "duda", "visual": "Corto un pastel de boda y por dentro está hundido",
      "texto": "¿Por qué se hunde un pastel de boda?", "frase": "Este pastel de boda se hundió. Te digo por qué." }
  ]
}
```

Familias válidas: `duda`, `urgencia`, `directa`, `emocional`. El ejemplo completo está en
`assets/aperturas-ejemplo.json`.

## Qué se mide después

En la bitácora queda la familia de cada apertura publicada. Con el tiempo, `evolucionar` compara: ¿qué familia
pasó más veces tu mediana? Eso, y no este archivo, decide qué familia usar primero.
