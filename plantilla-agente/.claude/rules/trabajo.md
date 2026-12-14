---
paths:
  - "trabajo/**"
---

# Reglas para `trabajo/`

Se cargan cuando tocas algo dentro de `trabajo/`.

## Cada pieza en su carpeta
- Una carpeta por entrega: `trabajo/<AAAA-MM-DD>-<pieza>/` (fecha de hoy y un nombre corto en minúsculas con guiones,
  por ejemplo `trabajo/«FECHA»-primera-pieza/`).
- Adentro: el entregable y un `recibo.md`. Si hay versiones, `v1`, `v2`… en el nombre del archivo; no se pisa la
  anterior.
- Una pieza aprobada no se edita: si cambia, se hace una nueva versión y se dice por qué.

## El recibo (`recibo.md`)
```markdown
# Recibo · <pieza>
Fecha: <AAAA-MM-DD> · Estado: borrador | aprobado (<AAAA-MM-DD>) | descartado
Qué es: <una línea>
Para qué: <la meta de memoria/metas.md que empuja>
Datos que usé: <de dónde salió cada número, con fecha: «lo pegó «NOMBRE»», «export del <fecha>», «conector X»>
Supuestos: <lo que supuse y por qué>
Falta: <cada [FALTA: …] que quedó, o «nada»>
Siguiente paso: <qué hace «NOMBRE» con esto>
Revisado: <veredicto de director-de-libretos o «no aplica»>
Medido: <segundos, conteos o mediana y con qué script, o «no aplica»>
Salida: <no salió | borrador en TikTok <fecha> | programado para <fecha y hora> (id) | publicado <fecha> (enlace)>
```

## Lo de TikTok
- Un video por carpeta: `aperturas.md` (de `primeros-segundos`), `libreto.md` (de `libreto`), `ficha.json` y la
  descripción (de `palabra-clave` y `antes-de-subir`). El lote de la semana va en `trabajo/<AAAA-MM-DD>-lote/lote.json`.
- Apertura: lo que se ve, el texto en pantalla y la primera frase, las tres apuntando a la misma duda. El texto en
  pantalla, corto: se tiene que leer antes de que cambie la toma.
- Libreto por tramos: el resultado al frente, una prueba por tramo, un solo cierre y qué cambia en pantalla en cada
  tramo. Los segundos los da `cronometro.mjs` de la skill `libreto`, nunca a ojo.
- Duración: la del formato que funciona en el nicho. Más de un minuto solo si el tema da sin relleno; si «NOMBRE» busca
  cobrar con Creator Rewards (solo en los países donde existe), los videos de un minuto o más son los que cuentan.
- Sale a cuadro: «SALE_A_CUADRO». Si es «no», el libreto se escribe para manos, pantalla o voz en off, y se dice que el
  programa especial de México pide al creador presente.
- La palabra clave se dice, sale en pantalla y va en la descripción. De 3 a 5 hashtags que repitan el tema.
- Antes de entregar: el video cae dentro del tema central, la ficha tiene decididos el interruptor de contenido
  comercial, la etiqueta de IA y la música, no hay promesas de vistas ni de ingresos y cada `[FALTA: …]` está dicho en
  el recibo. Que lo juzgue `director-de-libretos`.
- Comentarios, DMs y cualquier archivo con usuarios de otras personas van en la subcarpeta `privado/` de la pieza
  (`trabajo/<AAAA-MM-DD>-<pieza>/privado/`), que está fuera de git. Se borran cuando «NOMBRE» lo pida. Nada bajado con
  robots.

## Nunca
- Publicar, mandar o gastar desde aquí sin el «sí» del mismo turno.
- Guardar llaves, contraseñas ni datos personales de terceros que no hagan falta.
