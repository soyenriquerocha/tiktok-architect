<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# Lo que se escribe en el proyecto

## Contenido
- [El árbol](#el-árbol)
- [Cada archivo](#cada-archivo)
- [Respuestas](#respuestas)
- [Qué hace el instalador con lo que ya existe](#qué-hace-el-instalador-con-lo-que-ya-existe)
- [Errores que tumban el agente](#errores-que-tumban-el-agente)

## El árbol
La plantilla está en `plantilla-agente/` del plugin. El instalador la copia al proyecto y rellena los campos
`«CAMPO»` con `.arquitecto/respuestas.json`.
```
CLAUDE.md                          quién es, su TikTok, reglas, @memoria/…, qué skills usar y cuándo (< 200 líneas)
.claude/agents/analista-de-numeros.md   lee los números ya calculados y escribe el informe semanal (sin Bash)
.claude/agents/director-de-libretos.md  juez de aperturas, libretos y fichas (solo lee)
.claude/rules/trabajo.md           reglas que se cargan solo al tocar trabajo/** (paths:): recibo y forma de cada video
.claude/rules/publicar.md          vista previa, privacidad elegida por la persona, consentimiento solo con «sí»
.claude/rules/comunidad.md         comentarios y DMs: lotes aprobados, menores, datos personales
.claude/rules/vender.md            solo si VENTA es «shop»: país primero, tarifas por confirmar, no tocar la tienda
.claude/hooks/guardia.mjs          la guardia, copia de la del plugin, con sus reglas (guardia-reglas.json)
.claude/settings.json              valores sanos: niega leer .env, pide permiso para push y curl, sin bypass
.mcp.json                          solo si eligió conectores; llaves como ${VAR}; type explícito
memoria/voz.md marca.md metas.md bitacora.md aprendizajes.md reglas.md temas.md lotes.md
trabajo/                           cada entrega en trabajo/<AAAA-MM-DD>-<pieza>/ con su recibo.md
ESTADO.md                          Estado · Qué se hizo · Qué sigue · Decisiones
env.example                        vacío y comentado: de dónde sale cada llave
.gitignore                         .env fuera de git
```

## Cada archivo
- **`CLAUDE.md`**: lo lee Claude cada vez que se abre la carpeta. Importa con `@memoria/voz.md`, `@memoria/marca.md`,
  `@memoria/metas.md` y `@memoria/aprendizajes.md` (un `@ruta` mete ese archivo entero en el contexto). La bitácora
  **no** se importa: crece cada semana y llenaría el contexto; se lee cuando hace falta.
- **`.claude/agents/analista-de-numeros.md`** y **`.claude/agents/director-de-libretos.md`**: subagentes con
  `memory: project` (recuerdan entre sesiones dentro de este proyecto), solo las herramientas que necesitan y
  `model`/`effort` escritos, para que no dependan del valor por defecto. El analista no tiene Bash (las cuentas las
  hacen los scripts de las skills); el director solo lee.
- **`.claude/rules/trabajo.md`**: con `paths: ["trabajo/**"]` en el encabezado, Claude solo lo carga cuando toca un
  archivo de `trabajo/`. Ahí vive el formato del recibo y la forma de cada video. `publicar.md`, `comunidad.md` y
  `vender.md` usan el mismo `paths:`. `vender.md` solo se instala si `VENTA` es «shop».
- **`.claude/hooks/`**: copia de la guardia del plugin para que la carpeta siga protegida aunque se use sin el plugin;
  `settings.json` la registra.
- **`.claude/settings.json`**: registra la copia de la guardia (un hook: un programa que revisa cada acción antes de
  que pase) y pone valores sanos: modo normal, el modo «saltarse permisos» apagado, `.env` negado y permiso explícito
  para `git push` y `curl`. Correr dos veces la guardia (la del plugin y esta) no hace daño. Nunca `allow` amplios
  (`Bash(*)`, `Write(*)`) ni `bypassPermissions`.
- **`.mcp.json`**: solo si eligió conectores. Ver [conectores.md](conectores.md).
- **`memoria/`**: la memoria del agente. `voz` (cómo suena), `marca` (qué es el negocio, su cuenta, tema central y
  pilares), `metas` (qué empuja, cómo se mide y cuántos videos caben), `bitacora` (qué se hizo y cómo le fue),
  `aprendizajes` (lo que ya sabemos, con evidencia), `reglas` (las reglas que ganó con `evolucionar`), `temas` (banco
  de temas con demanda) y `lotes` (la tanda de la semana, los ganadores y la serie). `temas` y `lotes` no se importan:
  los leen las skills.
- **`trabajo/`**: las entregas. Empieza vacío (`.gitkeep` es un archivo vacío para que git guarde la carpeta).
- **`ESTADO.md`**: dónde va el proyecto. El instalador le agrega una línea cada vez que corre.
- **`env.example`**: la lista de llaves sin valores. La persona copia el archivo como `.env` y llena las suyas.

## Respuestas
`.arquitecto/respuestas.json` es un objeto JSON. Cada clave en MAYÚSCULAS rellena su `«CAMPO»`. Texto, número o
sí/no se pegan tal cual; una lista se escribe como renglones «- …». `FECHA` la pone el instalador (hoy). La clave
`mcpServers` (en minúsculas) es opcional y escribe `.mcp.json`.

```json
{
  "NOMBRE": "Ana",
  "NEGOCIO": "Dulce Ana",
  "NOMBRE_AGENTE": "Merengue",
  "IDIOMA": "español",
  "TRATO": "tú",
  "OBJETIVO": "Dejarme cada lunes el lote de la semana con las aperturas y los libretos de mis videos en mi voz, listos para grabar.",
  "PUBLICO": "Gente de Guadalajara que busca pastel para un cumpleaños o una boda chica.",
  "OFERTA": "Pasteles por encargo y una caja de galletas para regalo.",
  "MARCA_FRASE": "Pasteles por encargo en Guadalajara, hechos a mano y contados sin filtro.",
  "DIFERENCIA": "Enseña el proceso real en su cocina, errores incluidos (supuesto).",
  "MARCA_NO": "No es una cadena ni vende en tienda física (supuesto).",
  "VOZ_TONO": "Cercana, directa, con humor ligero.",
  "VOZ_SI": ["«vamos por partes»", "ejemplos con precios reales"],
  "VOZ_NO": ["«el mejor pastel del mundo»", "promesas de vistas o de ventas"],
  "VOZ_EJEMPLOS": ["[FALTA: 2 o 3 descripciones o guiones de Ana que le gusten]"],
  "REGLAS": ["Cada video trata de una sola cosa y se entiende sin haber visto los anteriores."],
  "NO_HACER": ["Prometer vistas, «viral» o ingresos.", "Comprar seguidores o interacción.", "Comentar, seguir o mandar mensajes en masa."],
  "METAS": ["Publicar 3 videos por semana durante 8 semanas.", "Sacar 2 videos al mes por encima de su mediana de vistas."],
  "METRICA_PRINCIPAL": "videos por semana que superan su mediana de vistas",
  "FRECUENCIA": "cada lunes",
  "FUENTE_METRICAS": "export de TikTok Studio (Analytics → Export Data)",
  "PUNTO_DE_PARTIDA": "[FALTA: el export de los últimos 60 días]",
  "CONECTORES": "Ninguno por ahora: Ana exporta de TikTok Studio cada lunes.",
  "PRIMERA_PIEZA": "el lote de esta semana y la apertura y el libreto del primer video",
  "EDAD_RANGO": "18+",
  "PAIS": "MX",
  "USUARIO_TT": "@dulceana.gdl",
  "TEMA_CENTRAL": "pasteles por encargo en Guadalajara",
  "PILARES": ["cómo se hace un pastel por encargo", "precios y pedidos explicados", "errores de cocina y cómo los arreglo"],
  "TIPO_CUENTA_TT": "creador",
  "VIDEOS_SEMANA": 3,
  "HORAS_SEMANA": 5,
  "DIA_GRABACION": "miércoles",
  "SALE_A_CUADRO": "sí",
  "VENTA": "externa",
  "CONTENIDO_DE_MARCA": "no",
  "ZONA_HORARIA": "America/Mexico_City",
  "SERIE": "[FALTA: te propongo una cuando tengamos tu primer ganador]"
}
```
Los campos de TikTok con formato fijo (`EDAD_RANGO`, `PAIS`, `USUARIO_TT`, `TEMA_CENTRAL`, `PILARES`,
`TIPO_CUENTA_TT`, `VIDEOS_SEMANA`, `HORAS_SEMANA`, `DIA_GRABACION`, `SALE_A_CUADRO`, `VENTA`, `CONTENIDO_DE_MARCA`,
`ZONA_HORARIA`, `SERIE`) los revisa el instalador por código; los valores que acepta están en la tabla de
[entrevista.md](entrevista.md#de-respuesta-a-campo). Si uno no cuadra, se niega y dice cuál.

Si en el plan sale como faltante un campo que no está en la tabla de
[entrevista.md](entrevista.md#de-respuesta-a-campo), la plantilla del plugin quedó a medias: no lo inventes, avísalo
como error del plugin.

## Qué hace el instalador con lo que ya existe
| Caso | Qué hace |
|---|---|
| El archivo no existe | Lo crea |
| Existe y es igual | Nada |
| Existe en `memoria/` o `trabajo/` | **Nada, nunca.** Es de la persona |
| `.gitignore` o `env.example` en la raíz | Agrega solo los renglones que faltan |
| `ESTADO.md` | Lo crea, o le agrega una línea en «Qué se hizo» |
| `.mcp.json` existente | Junta los servidores; los del mismo nombre se reemplazan (con copia) |
| Cualquier otro distinto | Lo pisa, con copia antes en `.respaldo/<fecha-hora>/` |

Se niega si el destino es el plugin, `~`, `~/.claude`, la raíz del disco, hay enlaces simbólicos en el camino, las
respuestas traen algo que parece una llave, un campo de formato fijo no cuadra, un texto trae saltos de línea o «---»,
o (con `--si`) falta un campo.

## Errores que tumban el agente
Lo mismo que revisa el `revisor`:
1. `CLAUDE.md` de 200 líneas o más, o con un `«CAMPO»` sin rellenar.
2. Un `@memoria/…` que apunta a un archivo que no existe.
3. `settings.json` con `bypassPermissions`, `allow` amplios o sin negar `.env`.
4. `.mcp.json` con una llave escrita en vez de `${VAR}`, o un servidor sin `type`.
5. Falta alguno de los archivos de `memoria/` (`voz`, `marca`, `metas`, `bitacora`, `aprendizajes`, `reglas`).
6. Reglas que contradicen la entrevista (por ejemplo, de usted cuando pidió de tú).
