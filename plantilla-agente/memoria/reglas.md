# Reglas ganadas

Reglas que tu agente aprendió con tus propios números: las propone `evolucionar` y entran solo con tu «sí». Se carga
sola en cada sesión (`CLAUDE.md` la importa). Si una choca con otra regla de `CLAUDE.md`, gana la de aquí, que es más
nueva y tiene evidencia; las reglas de seguridad (el «sí» antes de publicar, nada de scraping, nada de llaves) no se
cambian desde aquí.

Están en `memoria/` porque esta carpeta no la toca el instalador al poner al día el agente; `CLAUDE.md` y
`.claude/rules/` sí se vuelven a escribir.

Formato:
`- [AAAA-MM-DD] <regla en una frase> · aplica a: <siempre | apertura | libreto | descripción | lote | comunidad> · evidencia: <N videos, métrica y fuente>`

## Siempre

## Por pieza
