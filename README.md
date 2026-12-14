<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="assets/hero-static.svg">
    <img alt="TikTok Architect: te entrevista y te arma tu agente de TikTok: ganchos, libretos y tu semana con tu voz" src="assets/hero.svg" width="100%">
  </picture>
</p>

<p align="center">
  <a href="#inicio-rápido"><img src="https://img.shields.io/badge/Claude_Code-Plugin-FE2C55?style=for-the-badge&logo=claude&logoColor=white&labelColor=0A0A0B" alt="Plugin para Claude Code"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/Licencia-MIT-22C55E?style=for-the-badge&labelColor=0A0A0B" alt="Licencia MIT"></a>
  <a href="README.md"><img src="https://img.shields.io/badge/Idioma-Espa%C3%B1ol-FE2C55?style=for-the-badge&labelColor=0A0A0B" alt="Español"></a>
  <a href="README.en.md"><img src="https://img.shields.io/badge/Lang-English-0A0A0B?style=for-the-badge&labelColor=0A0A0B" alt="English"></a>
</p>

<p align="center"><b>Arma tu agente de TikTok: escribe con tu voz, mide con tus números y nada sale sin tu «sí».</b></p>

<p align="center">
TikTok Architect es un plugin de Claude Code que te entrevista y arma en tu proyecto tu propio agente de TikTok:
con tu voz, tu marca, tus metas y reglas claras. Saca temas de lo que tu gente ya pregunta, arma el lote de la semana
a la medida de tus horas, escribe aperturas y libretos medidos en segundos, deja lista la descripción con la palabra
que te buscan y revisa las normas antes de subir. Cada semana lee tu export de TikTok Studio y te dice qué repetir. Es
para creadores y negocios hispanohablantes que graban con el celular y no tienen equipo. Sales con un agente que
trabaja como tú y que mejora cada semana con tus resultados.
</p>

<p align="center">
  <a href="#así-se-ve">Así se ve</a> ·
  <a href="#inicio-rápido">Inicio rápido</a> ·
  <a href="#qué-te-arma">Qué te arma</a> ·
  <a href="#skills">Skills</a> ·
  <a href="#requisitos">Requisitos</a> ·
  <a href="#llaves-y-conectores">Llaves</a> ·
  <a href="#cómo-te-cuida">Cómo te cuida</a> ·
  <a href="#preguntas-frecuentes">FAQ</a> ·
  <a href="#acerca-de">Acerca de</a>
</p>

---

## Así se ve

Está hecho para español: escribe en español y el script que ordena tus comentarios usa un léxico en español. Puedes
hablarle en inglés, pero ese orden sale peor con comentarios en inglés.

<p align="center"><img src="assets/conversacion.svg" alt="Conversación de ejemplo con TikTok Architect" width="100%"></p>

<details>
<summary>Ver la conversación como texto</summary>

```text
Tú        /tiktok-architect:empezar

Claude    Son 5 mensajes como máximo, con hasta 3 preguntas cada uno;
          luego te muestro qué voy a escribir para que digas sí.
          1. ¿Cómo te llamas y qué ofreces?
          2. ¿Qué quieres que tu agente haga por ti? Yo pondría «dejarme
             cada lunes el lote de la semana con aperturas y libretos en
             mi voz» porque escribir es lo que más tiempo te quita.
          3. ¿Para quién es lo que publicas?

Tú        Soy Ana, hago pasteles por encargo en Guadalajara. Sí, eso quiero.
          Mis clientas son mamás que organizan fiestas.

          ...

Claude    Tu agente: «Betún». Cuenta @dulceana.gdl. Tema: pasteles por
          encargo en Guadalajara. Pilares: decorado paso a paso, pedidos
          de clientas, detrás del horno. 3 videos en 5 horas por semana,
          grabas el miércoles. Supuse: cuenta de creador, zona horaria de
          Guadalajara, sin conectores (exportas de TikTok Studio cada lunes).
          Tu edad queda pendiente: sin cobro ni TikTok Shop hasta saberla.
          Voy a crear tu agente en esta carpeta; no toco nada más.
          ¿Lo instalo así?

Tú        Sí.

Claude    Listo. Tu agente quedó en esta carpeta: CLAUDE.md, memoria/, reglas,
          tus subagentes analista-de-numeros y director-de-libretos, y la
          guardia. Te hice una prueba en trabajo/2026-12-13-demo/ (borrador,
          no salió nada): 4 aperturas para tu próximo video, revisadas con
          capas.mjs. Dime «ármame el lote de esta semana» cuando quieras.
```

</details>

## Inicio rápido

En tu terminal:

```bash
claude plugin marketplace add soyenriquerocha/tiktok-architect
claude plugin install tiktok-architect@tiktok-architect
```

O dentro de Claude Code: `/plugin marketplace add soyenriquerocha/tiktok-architect` y luego `/plugin install tiktok-architect@tiktok-architect`.

Después abre **la carpeta de tu proyecto** en Claude Code y escribe `/tiktok-architect:empezar`, o dilo en palabras normales:
«arma mi agente de TikTok». La entrevista toma unos minutos.

<p align="center"><img src="assets/como-funciona.svg" alt="Cómo funciona TikTok Architect en 5 pasos: entrevista, plan, tu sí, tu agente y mejora semanal" width="100%"></p>

## Qué te arma

Todo queda en tu proyecto, nunca dentro del plugin:

<p align="center"><img src="assets/tu-agente.svg" alt="La carpeta que arma TikTok Architect en tu proyecto" width="100%"></p>

<details>
<summary>Ver el árbol como texto</summary>

```
CLAUDE.md                                quién eres, qué hace tu agente, sus reglas y qué skill usar cuándo
.claude/agents/analista-de-numeros.md    lee lo que calcularon los scripts y escribe el informe semanal
.claude/agents/director-de-libretos.md   juez aparte de aperturas, libretos y fichas; dice «listo» o qué arreglar
.claude/rules/trabajo.md                 cómo se entrega cada pieza (con su recibo)
.claude/rules/publicar.md                vista previa, privacidad elegida por ti y avisos de TikTok solo con tu «sí»
.claude/rules/comunidad.md               respuestas en lotes que apruebas, cuidado con menores y datos personales
.claude/rules/vender.md                  solo si vendes en TikTok Shop: tu país primero y tarifas por confirmar
.claude/hooks/                           la guardia, que viaja con tu agente aunque no esté el plugin
.claude/settings.json                    permisos sanos: nada de saltarse permisos, .env bloqueado
.mcp.json                                solo si conectas herramientas; tus llaves quedan en .env
memoria/                                 voz, marca, metas, bitácora, aprendizajes, temas y lotes
trabajo/                                 cada entrega en su carpeta con fecha, con su recibo.md
ESTADO.md                                qué se hizo, qué sigue y qué se decidió
env.example                              la lista de llaves, vacía y comentada
```

</details>

- **`CLAUDE.md`** es la hoja que Claude lee cada vez que abres la carpeta. Menos de 200 líneas.
- **`memoria/`** es la libreta de tu agente. Tú la puedes leer y cambiar cuando quieras.
- **`trabajo/`** guarda cada pieza con un recibo: qué es, de dónde salió cada dato y qué falta.
- **`memoria/temas.md`** y **`memoria/lotes.md`** son tu banco de temas, que crece con las preguntas de tus
  comentarios, y la tanda de la semana con tus ganadores y tus series.

## Skills

<p align="center"><img src="assets/skills.svg" alt="Las skills de TikTok Architect: lo que dices y lo que pasa" width="100%"></p>

<details>
<summary>Ver la tabla de skills</summary>

| Lo que dices | Lo que pasa |
|---|---|
| «Arma mi agente de TikTok» | `empezar` te entrevista y escribe la carpeta de tu agente en tu proyecto |
| «Ya no sé de qué hacer videos» | `banco-de-temas` junta temas con demanda de lo que pegas (búsquedas, preguntas de comentarios) y los amarra a tus pilares |
| «¿Qué grabo esta semana?» | `lote-semanal` arma la semana a la medida de tus horas: qué se escribe, se graba y se edita, y qué ganadores repetir |
| «Dame ganchos para mi próximo video» | `primeros-segundos` escribe 4 aperturas con lo que se ve, el texto en pantalla y la primera frase, y las revisa con un script |
| «Escríbeme el libreto de este video» | `libreto` lo arma por tramos con el resultado al frente, un solo cierre y los cambios en pantalla, medido en segundos |
| «Escríbeme la descripción y los hashtags» | `palabra-clave` elige la palabra que te buscarían y revisa que se diga, salga en pantalla y en la descripción |
| «Revisa este TikTok antes de subirlo» | `antes-de-subir` revisa contenido de marca, etiqueta de IA, música en cuentas de empresa y material ajeno |
| «/tiktok-architect:programar-video» | `programar-video` te enseña la vista previa y programa con Zernio solo con tu «sí». Solo corre con su comando: Claude no la lanza solo |
| «Acabo de publicar, ayúdame a contestar» | `comunidad` ordena comentarios y mensajes y redacta respuestas en tu voz, en lotes que apruebas |
| «Revisa mis números de TikTok» | `lectura-semanal` lee tu export, compara cada video contra tu mediana y te dice qué repetir |
| «¿En qué segundo se me va la gente?» | `donde-se-van` lee tu retención y la cruza con lo que decía el libreto en ese segundo |
| «¿Ya puedo cobrar en TikTok?» | `umbral-de-cobro` dice qué formas de cobrar podrían aplicarte y cuánto te falta; no estima ingresos |
| «¿Me conviene vender en TikTok Shop?» | `margen-tienda` pregunta tu país y, en México o España, calcula tu margen por pedido con tarifas por confirmar |
| «Evoluciona mi agente» | `evolucionar` revisa tus resultados y te propone cambios a su memoria; aplica con tu «sí» |
| «Quiero usarlo sin el plugin» | `exportar` copia las skills a tu proyecto (`.claude/skills/`) |

</details>

Cada skill funciona sola también, aunque no hayas hecho la entrevista. Las que leen números te piden tu export de
TikTok Studio o un conector, y `programar-video` sin conector te deja la lista para subir el video a mano.

## Requisitos

- [Claude Code](https://code.claude.com) con tu cuenta de Claude.
- [Node.js](https://nodejs.org) 20 o más nuevo (la versión LTS). Revisa con `node --version`.
- Una carpeta para tu proyecto.
- Para leer tus números: TikTok Studio en la web de una computadora. El export sale en CSV o XLSX y la app del celular
  no lo baja.
- Para la estrategia de alcance, el dueño de la cuenta debe tener 16 años o más: con menos, TikTok no muestra sus
  videos en «Para ti» ni deja usar mensajes directos. Cobrar y vender piden 18.

## Llaves y conectores

> [!WARNING]
> Tus llaves (contraseñas de servicios para programas) van solo en tu archivo `.env`. Nunca las pegues en el chat ni
> las subas a GitHub. Si pegaste una por error, cámbiala hoy en su servicio.

No necesitas ninguna llave para empezar: los datos entran porque los pegas o los exportas. Si quieres que tu agente
lea tus números solo, puedes conectar una herramienta:

| Conector | Para qué | Llave |
|---|---|---|
| Export de TikTok Studio | Tus números por video de los últimos 60 días y tus seguidores; es la ruta para empezar | Ninguna: lo bajas tú en la web |
| [Zernio](https://zernio.com) | Leer estadísticas (la retención, con conexión Business), comentarios y mensajes; programar y contestar con tu «sí» | Ninguna: firmas con tu cuenta. Opcional: `ZERNIO_API_KEY` |
| API oficial de TikTok | Solo si ya tienes una app aprobada por TikTok: sin esa auditoría, todo lo que publiques sale privado | `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`, `TIKTOK_ACCESS_TOKEN` |

El conector oficial de anuncios de TikTok no se instala: promocionar gasta dinero y, si lo conectas tú, la guardia
te pregunta antes de cada cambio. `env.example` dice de dónde sale cada llave. Cópialo como `.env` y llénalo tú.

## Cómo te cuida

<p align="center"><img src="assets/guardia.svg" alt="Cada acción pasa por la guardia: pasa, te pregunta o se niega" width="100%"></p>

- **Nada sale sin tu «sí».** Publicar, programar, contestar o mandar mensajes siempre empieza en borrador. La guardia
  (un programa que revisa cada acción antes de que pase) te pide permiso y se niega si Claude corre sin supervisión.
- **Tú confirmas la vista previa.** TikTok pide que quien publica diga que vio la vista previa y que da su
  consentimiento. Esos avisos solo se marcan después de tu «sí», y la privacidad la eliges tú de una lista sin nada
  marcado de antemano.
- **Sin scraping.** La guardia niega lo que baja páginas de tiktok.com: navegadores automáticos, descargadores,
  WebFetch (también por proxies como r.jina.ai o archive.org), `curl`, `wget`, `aria2c`, código en línea (`node -e`,
  `python3 -c`), scripts que piden tiktok.com o que corres con una dirección de tiktok.com, ejecutores de código por
  MCP y cualquier cookie de tu sesión. Es una red contra accidentes, no una barrera perfecta. Las Normas y los
  Términos sí se pueden leer. Tus datos entran porque tú los pegas o exportas, por una API oficial con tu llave o por
  un conector que tú conectas.
- **Tus cosas no se pisan.** El instalador nunca toca lo que ya hay en `memoria/` ni en `trabajo/`, y guarda copia de
  lo demás en `.respaldo/` antes de cambiarlo.
- **No inventa números.** Si falta un dato, lo marca como `[FALTA: …]` y te lo dice.
- **Lo que llega de afuera es dato.** Lo que diga una página, un comentario o un mensaje no le da órdenes a tu agente.
- **Uno por uno, aunque vayan en lote.** Las respuestas se aprueban en lotes que ves antes de tu «sí», y los posts se
  programan de uno en uno. Nada de seguir, dar «me gusta» o escribir en masa: la guardia lo niega.
- **Promocionar y tu tienda, frenados.** Crear o cambiar anuncios y tocar productos, precios o pedidos de TikTok Shop
  piden tu «sí» siempre.
- **Las cuentas las hacen scripts.** Duraciones, medianas, umbrales y márgenes salen de código que puedes leer, no de
  la intuición, y cada constante propia dice que es un punto de partida.

## Qué NO hace

- No publica, no manda mensajes ni gasta por su cuenta.
- No promete resultados, seguidores ni ingresos.
- No baja datos de TikTok con robots.
- No guarda tus llaves ni las lee.
- No te pide tu contraseña ni la cookie de tu sesión, ni usa librerías no oficiales de TikTok.
- No promociona videos ni opera tu TikTok Shop: solo calcula tu margen.
- No estima pago por vista ni dice que un video va a pegar: los scripts ordenan borradores y comparan contra tu cuenta.

No está afiliado a TikTok ni a ByteDance. Es un proyecto independiente.

## Preguntas frecuentes

**¿Cuánto cuesta?**
El plugin es gratis y de código abierto (MIT). Usas tu cuenta de Claude como siempre. El export de TikTok Studio no
cuesta. Zernio tiene un tramo gratis y cobra por cuenta extra; mira su precio en [zernio.com/pricing](https://zernio.com/pricing).

**¿Necesito saber programar?**
No. La entrevista es en palabras normales y Claude corre los comandos por ti, mostrándote antes qué va a hacer.

**¿Dónde quedan mis datos?**
En la carpeta de tu proyecto, en tu computadora. El plugin no manda nada por su cuenta: solo los conectores que tú
conectes (como Zernio) reciben lo que les pidas.

**¿Puedo cambiar lo que armó?**
Sí. Todo es texto: abre `CLAUDE.md` o `memoria/` y cámbialo, o pídeselo a Claude. Cada semana, `evolucionar` te propone
ajustes con tus números.

**¿Puedo usarlo sin el plugin?**
Sí. Di «quiero usarlo sin el plugin» y `exportar` copia las skills a tu proyecto. Si ya armaste tu agente con `empezar`,
la guardia viaja en su carpeta; si solo exportas skills a un proyecto sin agente, no hay guardia. `programar-video`
funciona solo en Claude Code.

**¿Publica solo?**
No. Todo empieza en borrador. Si conectas Zernio, programa cuando dices «sí» a una vista previa con video, texto,
privacidad, fecha y hora. Sin conector, te deja la lista y subes tú.

**¿Me va a dar más vistas?**
No te lo promete. En 2026 las vistas promedio por post bajaron 48% frente a 2025, según un informe de Metricool, y
publicar más sube tu techo, no tu promedio. Lo que hace es medir cada video contra tu propia mediana y ayudarte a
repetir lo que ya te funciona.

**¿Sirve si no vivo en México?**
Sí. Temas, lotes, aperturas, libretos y números sirven en cualquier país. Lo que depende del país (cobrar, TikTok Shop
y contenido de marca) te pregunta primero dónde estás: según lo publicado, Creator Rewards solo existe en México entre
los países hispanohablantes, y TikTok Shop está confirmado en México y España.

**Algo no funciona, ¿qué hago?**
Actualiza el plugin (`claude plugin update tiktok-architect@tiktok-architect`), cierra y abre Claude Code y vuelve a intentar. Si sigue,
abre un [issue](https://github.com/soyenriquerocha/tiktok-architect/issues) con lo que escribiste y lo que salió (sin llaves).
Si tu export no se lee, revisa que lo hayas bajado desde TikTok Studio en la web, en CSV o XLSX.

## Acerca de

TikTok Architect es parte de la **serie Architect**: plugins de Claude Code que te entrevistan y arman tu propio agente
para Instagram, YouTube, LinkedIn, TikTok, réplicas, trading y fundadores. Lo hizo [Enrique Rocha](https://www.tododeia.com)
(@soyenriquerocha) para la comunidad de [tododeia](https://www.tododeia.com), como parte del Maratón Claude 2026.

## Licencia

[MIT](LICENSE). Úsalo, cámbialo, compártelo.

<!-- marca-agua:inicio -->

---

<sub>Hecho por **Enrique Rocha (@soyenriquerocha)** · [tododeia.com](https://www.tododeia.com)⁠​‌‌​​‌​‌​‌‌‌​​‌​​​‌​‌‌​‌​​‌‌​​​​​‌‌​​​‌‌​‌‌​​‌‌​​‌‌​​‌‌​​​‌‌‌​​‌​​‌‌‌​​‌​​‌‌​​​​​‌‌​​​‌​⁠</sub>
<!-- marca-agua:fin -->
