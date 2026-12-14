# Tramos de un libreto

Cómo se arma el libreto que mide `cronometro.mjs`. Los límites son puntos de partida propios salvo los que dicen su
fuente.

## Los tipos de tramo

| `tipo` | Qué hace | Dónde va |
|---|---|---|
| `apertura` | La que eligió `primeros-segundos`: visual, texto y primera frase. | Siempre el primero. |
| `resultado` | Lo que gana quien ve: el pastel terminado, el número, el antes y después. | Tiene que empezar antes del primer 25% del video. |
| `contexto` | Lo mínimo para entender el resultado. | Opcional y corto; si crece, empuja el resultado demasiado tarde. |
| `prueba` | Lo que respalda lo que dices: se ve, se mide, se compara. | Al menos una; si no hay, el script avisa. |
| `paso` | Un paso concreto (en tutoriales y casos). | Uno por tramo. |
| `cierre` | Un solo pedido: seguir, guardar, comentar, ir a la bio. | Siempre el último y uno solo. |

Enseñar el resultado pronto y contar después cómo se llegó evita que quien ve se pregunte «¿y esto a dónde va?».

## Lo que se ve: los cambios en pantalla

Cada tramo empieza con un corte. `cambios` cuenta lo que cambia **dentro** del tramo: otro ángulo, un acercamiento, un
texto que entra, un objeto que aparece, un corte de audio. El script divide los segundos del tramo entre
`cambios + 1`; si un hueco pasa de 4 segundos, falla y dice cuántos cambios faltan.

4 segundos es a propósito algo laxo: en un tutorial, las manos que trabajan ya mueven la imagen. Si un tramo largo es
una toma continua que sí se mueve, súmalo como cambio y dilo en `pantalla`.

## Cómo elegir la duración

1. Que la persona mire en la app de 3 a 5 videos que funcionaron en su nicho **con el mismo formato** (no es lo mismo
   un sketch que un tutorial) y anote cuánto duran. Esa es la referencia; no un número de este archivo.
2. Si el tema da para más de un minuto sin relleno, alárgalo: en el estudio de Buffer de 2025 (1.1M de videos), los de
   más de 60 s tuvieron 43.2% más alcance y 63.8% más tiempo visto que los de 30-60 s, y solo 12.3% de los videos
   pasa del minuto. El mismo estudio aclara que decide el gancho, no la duración.
3. Si no da, corto y completo. Un video corto que se ve entero le gana a uno largo con relleno.
4. Creator Rewards solo paga videos originales de un minuto o más; entre los países hispanohablantes solo opera en
   México (según lo publicado; confírmalo en TikTok Studio, sección Monetización). Para quien no está en el programa,
   el minuto no cambia nada de dinero.

El script avisa cuando el video pasa del minuto o queda a 10 s o menos de él, para que decidas de qué lado quedas.

## El ritmo de habla

De fábrica, 160 palabras por minuto. Para calibrarlo: cuenta las palabras de un libreto publicado y divídelas entre
los minutos que duró el video. Anótalo en la bitácora y pásalo con `--ppm` (acepta de 80 a 260).

## Postura y valor

- Contar cómo lo haces tú, con tu experiencia y tu postura, no se puede copiar; «3 tips para X» está saturado.
- Una opinión firme abre conversación; con criterio, sin desinformar.
- La mayoría de los videos dan valor sin pedir nada; de vez en cuando, uno con una opinión audaz para quien no te
  conoce. Si cada video vende, la gente aprende a saltarlos.

## Formato de `libreto.json`

```json
{
  "objetivo": 30,
  "tramos": [
    { "tipo": "apertura", "dice": "Este pastel de boda se hundió. Te digo por qué.",
      "pantalla": "Corte del pastel hundido · texto: ¿Por qué se hunde un pastel de boda?", "cambios": 0 },
    { "tipo": "resultado", "dice": "Fue el relleno: lo puse tibio y el piso de abajo cedió.",
      "pantalla": "Acercamiento al piso de abajo · texto: relleno tibio = piso aplastado", "cambios": 1 },
    { "tipo": "prueba", "dice": "", "pantalla": "El pastel girando, entero, en el salón", "segundos": 3 },
    { "tipo": "cierre", "dice": "Guárdalo para tu próximo pastel de pisos.", "pantalla": "Texto: guárdalo" }
  ]
}
```

- `segundos` sirve para tramos sin voz o con pausa: cuenta el mayor entre ese valor y lo que tarda en decirse.
- El ejemplo completo (31.5 s, sin avisos) está en `assets/libreto-ejemplo.json`.

## Formato de `libreto.md` (lo que ve la persona)

```markdown
# Libreto · Por qué se hunde un pastel de boda (31.5 s)

| # | Tramo | Segundos | Se dice | Se ve |
|---|---|---|---|---|
| 1 | apertura | 0-3.8 | Este pastel de boda se hundió. Te digo por qué. | Corte del pastel hundido · texto: ¿Por qué se hunde…? |
| 2 | resultado | 3.8-8.3 | Fue el relleno: lo puse tibio… | Acercamiento al piso de abajo |
```
