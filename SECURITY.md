# Seguridad

## Cómo reportar un problema
Si encuentras una falla de seguridad (por ejemplo, una forma de que el agente publique, mande mensajes o gaste sin tu
«sí», o de que lea tu `.env`), **no abras un issue público**. Usa el reporte privado de GitHub:
pestaña **Security → Report a vulnerability** en
[github.com/soyenriquerocha/tiktok-architect](https://github.com/soyenriquerocha/tiktok-architect/security/advisories/new).

Incluye qué escribiste, qué pasó y qué esperabas. Nunca mandes llaves reales: si una se filtró, cámbiala primero en su
servicio. Te respondo en cuanto pueda y te aviso cuando salga el arreglo.

## Qué protege la guardia
La guardia (`scripts/guardia.mjs`) es un hook (un programa que corre antes de cada acción de Claude) que viene con el
plugin. Hace esto:

- **Pide aprobación** antes de cualquier acción con efecto afuera: publicar, mandar mensajes, gastar dinero o
  créditos, desplegar, y en TikTok:
  - cualquier herramienta que ponga en `true` los avisos de consentimiento de TikTok (`express_consent_given` o
    `content_preview_confirmed`), aunque parezca de lectura;
  - toda herramienta de Zernio que no sea de lectura: publicar, programar, editar, despublicar, reintentar o borrar
    un post, contestar comentarios, mandar mensajes, cambiar perfiles o usar su soporte de pago; y su puerta genérica
    (`call_tool`, `call_operation`) cuando no se ve que la operación sea de lectura;
  - herramientas de un conector de TikTok o de anuncios de TikTok (`tiktok`, `tt-ads`) que no sean de lectura
    (`get`, `list`, `search`, `read`, `fetch`, `query`, `report`, `describe`) ni de autenticación: crear, activar,
    pausar o cambiar campañas, presupuestos o pujas gasta dinero;
  - acciones `tiktok_*` de otros servicios (por ejemplo Composio o Higgsfield) que publican, suben, conectan una
    cuenta, tocan TikTok Shop o crean anuncios;
  - un proxy o ejecutor por MCP hacia la API de publicación, de anuncios o de TikTok Shop, o hacia la API de Zernio,
    que no diga `GET`;
  - con `curl` u otro comando: publicar por la API oficial (`open.tiktokapis.com/v2/post/publish/`, salvo
    `creator_info/query` y `status/fetch`), crear o cambiar campañas en `business-api.tiktok.com`, tocar productos,
    precios, stock, pedidos, promociones o afiliados en la API de TikTok Shop, y mandar datos a la API de Zernio
    (`POST`, `PUT`, `DELETE`, `PATCH`, `-d`, `-F`, `--json`, `-T`, `method=` en la dirección o un `Method-Override`);
  - escribir un script (no notas en `.md` o `.txt`) que publica en TikTok, crea anuncios o toca TikTok Shop.

  Claude Code te muestra la pregunta y tú decides.
- **Se niega** a esas acciones cuando Claude corre sin supervisión: en modo `bypassPermissions` o `dontAsk`, o con
  `claude -p` (y con `ARQ_NO_INTERACTIVO=1`). Ahí no hay nadie para decir «sí», así que la respuesta es no.
- **Niega siempre** lo que va contra los Términos o las Normas de TikTok, aunque digas que sí:
  - usar o guardar cookies de sesión de TikTok (`sid_tt`, `sid_guard`, `msToken`, `ttwid`, `tt_csrf_token` y
    parecidas, y `sessionid` cuando se trata de TikTok), en comandos o en cualquier archivo, notas incluidas;
  - automatizar un navegador, usar descargadores (`yt-dlp`, `gallery-dl`) o `curl` con cookies sobre tiktok.com;
  - bajar páginas de tiktok.com: basta con que el comando lleve `curl`, `wget`, `aria2c`, `httpie` o `xh`, código en
    línea (`node -e`, `python3 -c`) o un script que corres (`python3 bajar.py`, `node`, `bash`, `./script`) y una
    dirección de tiktok.com (o de sus servidores de video, `tiktokv.com` y `tiktokcdn`) en cualquier parte, aunque
    vaya en una variable; también con WebFetch, directo o por un
    proxy de lectura, un archivo web o un traductor (las Normas en `community-guidelines`, los Términos en `legal`,
    `transparency`, `safety` y los sitios de ayuda, newsroom, ads y developers sí pasan, salvo que la dirección traiga
    `..` o `%2e%2e` para salirse de esas páginas);
  - escribir un script (no notas en `.md` o `.txt`) que pide páginas de tiktok.com, o mandar una dirección de
    tiktok.com a un ejecutor de código o proxy por MCP;
  - scrapers, crawlers o navegadores por MCP (Apify, Firecrawl y parecidos) cuyo nombre o argumentos digan TikTok,
    aunque no traigan una URL;
  - instalar o escribir código con librerías no oficiales de TikTok, o que firme peticiones como la app;
  - comprar seguidores, likes o vistas, paneles SMM y bots de seguir, dar like o comentar;
  - seguir, dar like, comentar o mandar mensajes en masa por MCP;
  - escribir en un archivo tokens o secretos de TikTok con su valor literal (deben leerse de `process.env`).
  Además, como en toda la serie, niega automatizar un navegador sobre Instagram, YouTube, LinkedIn o Google Maps.
- **Protege tus llaves**: frena lecturas de `.env` y búsquedas amplias que lo incluirían. Para saber si una llave
  existe, Claude usa `guardia.mjs --revisar NOMBRE`, que responde sí o no sin mostrar el valor.

Las reglas exactas de este plugin están en `scripts/guardia-reglas.json`: primero las de TikTok y al final las
genéricas de la serie Architect. Gana la primera que casa.

## Qué no protege
- Lo que apruebas tú: si dices «sí», la acción pasa.
- Las skills copiadas con `exportar` a un proyecto sin agente: ahí no corre la guardia. Si armaste tu agente con
  `empezar`, la guardia viaja en su carpeta (`.claude/hooks/`) y sigue cuidando sin el plugin.
- Sus propios archivos: la guardia no frena que Claude edite o borre `.claude/hooks/guardia.mjs` o sus reglas, ni que
  escriba en `.claude/settings.json` (por ejemplo para poner `bypassPermissions`). Lo que cuida eso es Claude Code, que
  te pregunta antes de tocar la carpeta `.claude/`, y el `settings.json` que arma `empezar`, que trae
  `disableBypassPermissionsMode`. Si ves una pregunta para cambiar esos archivos y no la pediste, di que no.
- Lo que haces tú en la app de TikTok o en TikTok Studio: la guardia solo ve las acciones de Claude.
- Tu cuenta, tu computadora o los servicios que conectes: cuida tus llaves y usa permisos mínimos en cada servicio.

## Versiones con soporte
Solo la última versión publicada recibe arreglos de seguridad. Actualiza con
`claude plugin update tiktok-architect@tiktok-architect`.
