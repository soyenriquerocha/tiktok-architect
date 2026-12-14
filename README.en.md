<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="assets/hero-en-static.svg">
    <img alt="TikTok Architect: interviews you, builds your TikTok agent: hooks, scripts, your week in your voice" src="assets/hero-en.svg" width="100%">
  </picture>
</p>

<p align="center">
  <a href="#quick-start"><img src="https://img.shields.io/badge/Claude_Code-Plugin-FE2C55?style=for-the-badge&logo=claude&logoColor=white&labelColor=0A0A0B" alt="Claude Code plugin"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-22C55E?style=for-the-badge&labelColor=0A0A0B" alt="MIT License"></a>
  <a href="README.md"><img src="https://img.shields.io/badge/Idioma-Espa%C3%B1ol-0A0A0B?style=for-the-badge&labelColor=0A0A0B" alt="Español"></a>
  <a href="README.en.md"><img src="https://img.shields.io/badge/Lang-English-FE2C55?style=for-the-badge&labelColor=0A0A0B" alt="English"></a>
</p>

<p align="center"><b>Build your TikTok agent: it writes in your voice, measures with your numbers and nothing goes out without your “yes”.</b></p>

<p align="center">
TikTok Architect is a Claude Code plugin that interviews you and builds your own TikTok agent inside your project:
with your voice, your brand, your goals and clear rules. It pulls topics from what your people already ask, plans the
week's batch around the hours you really have, writes openings and scripts timed to the second, gets the caption ready
with the word people search for, and checks the rules before you upload. Every week it reads your TikTok Studio
export and tells you what to repeat. It's for Spanish-speaking creators and businesses who shoot on their phone and
have no team. You walk away with an agent that works like you and gets better every week with your results.
</p>

<p align="center">
  <a href="#what-it-looks-like">What it looks like</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#what-it-builds-for-you">What it builds</a> ·
  <a href="#skills">Skills</a> ·
  <a href="#requirements">Requirements</a> ·
  <a href="#keys-and-connectors">Keys</a> ·
  <a href="#how-it-keeps-you-safe">How it keeps you safe</a> ·
  <a href="#faq">FAQ</a> ·
  <a href="#about">About</a>
</p>

---

## What it looks like

It's built for Spanish: it writes in Spanish and the script that sorts your comments uses a Spanish lexicon. You can
talk to it in English, but that sorting works worse on English comments.

<p align="center"><img src="assets/conversacion-en.svg" alt="Example conversation with TikTok Architect" width="100%"></p>

<details>
<summary>Show the conversation as text</summary>

```text
You       /tiktok-architect:empezar

Claude    It takes 5 messages at most, with up to 3 questions each; then
          I show you what I'm going to write so you can say yes.
          1. What's your name and what do you offer?
          2. What do you want your agent to do for you? I'd go with “leave
             me the week's batch every Monday, with openings and scripts
             in my voice” because writing is what eats most of your time.
          3. Who do you post for?

You       I'm Ana, I bake custom cakes in Guadalajara. Yes, that's it.
          My clients are moms who throw parties.

          ...

Claude    Your agent: “Betún”. Account @dulceana.gdl. Topic: custom cakes
          in Guadalajara. Pillars: step-by-step decorating, client orders,
          behind the oven. 3 videos in 5 hours a week, you shoot on
          Wednesday. I assumed: creator account, Guadalajara time zone, no
          connectors (you export from TikTok Studio every Monday).
          Your age is pending: no payouts or TikTok Shop until I know it.
          I'll create your agent in this folder; I won't touch anything else.
          Shall I install it like this?

You       Yes.

Claude    Done. Your agent lives in this folder: CLAUDE.md, memoria/, rules,
          your analista-de-numeros and director-de-libretos subagents, and
          the guard. I made a test in trabajo/2026-12-13-demo/ (a draft,
          nothing was sent): 4 openings for your next video, checked with
          capas.mjs. Say “build this week's batch” whenever you want.
```

</details>

## Quick start

In your terminal:

```bash
claude plugin marketplace add soyenriquerocha/tiktok-architect
claude plugin install tiktok-architect@tiktok-architect
```

Or inside Claude Code: `/plugin marketplace add soyenriquerocha/tiktok-architect` and then `/plugin install tiktok-architect@tiktok-architect`.

Then open **your project folder** in Claude Code and type `/tiktok-architect:empezar`, or just say it in plain words:
“set up my TikTok agent”. The interview takes a few minutes.

<p align="center"><img src="assets/como-funciona-en.svg" alt="How TikTok Architect works in 5 steps: interview, plan, your yes, your agent and weekly improvement" width="100%"></p>

## What it builds for you

Everything lives in your project, never inside the plugin:

<p align="center"><img src="assets/tu-agente-en.svg" alt="The folder TikTok Architect builds in your project" width="100%"></p>

<details>
<summary>Show the tree as text</summary>

```
CLAUDE.md                                who you are, what your agent does, its rules and which skill to use when
.claude/agents/analista-de-numeros.md    reads what the scripts calculated and writes the weekly report
.claude/agents/director-de-libretos.md   separate judge for openings, scripts and upload sheets; says “ready” or what to fix
.claude/rules/trabajo.md                 how each piece is delivered (with its receipt)
.claude/rules/publicar.md                preview, privacy you pick yourself and TikTok's notices only on your “yes”
.claude/rules/comunidad.md               replies in batches you approve, care with minors and personal data
.claude/rules/vender.md                  only if you sell on TikTok Shop: your country first and fees to confirm
.claude/hooks/                           the guard, which travels with your agent even without the plugin
.claude/settings.json                    sane permissions: no permission bypass, .env blocked
.mcp.json                                only if you connect tools; your keys stay in .env
memoria/                                 voice, brand, goals, log, learnings, topics and batches
trabajo/                                 each delivery in its own dated folder, with its recibo.md
ESTADO.md                                what was done, what's next and what was decided
env.example                              the list of keys, empty and commented
```

</details>

- **`CLAUDE.md`** is the sheet Claude reads every time you open the folder. Under 200 lines.
- **`memoria/`** is your agent's notebook. You can read it and change it any time.
- **`trabajo/`** keeps each piece with a receipt: what it is, where each number came from and what's missing.
- **`memoria/temas.md`** and **`memoria/lotes.md`** are your topic bank, which grows with the questions in your
  comments, and the week's batch with your winners and your series.

## Skills

<p align="center"><img src="assets/skills-en.svg" alt="TikTok Architect skills: what you say and what happens" width="100%"></p>

<details>
<summary>Show the skills table</summary>

| What you say | What happens |
|---|---|
| “Set up my TikTok agent” | `empezar` interviews you and writes your agent folder into your project |
| “I'm out of video ideas” | `banco-de-temas` gathers topics people are asking for from what you paste (searches, questions in comments) and ties them to your pillars |
| “What do I shoot this week?” | `lote-semanal` plans the week around your hours: what gets written, shot and edited, and which winners to repeat |
| “Give me hooks for my next video” | `primeros-segundos` writes 4 openings with what's on screen, the on-screen text and the first line, and checks them with a script |
| “Write the script for this video” | `libreto` builds it in segments with the result up front, a single close and the on-screen changes, timed in seconds |
| “Write the caption and hashtags” | `palabra-clave` picks the word people would search for and checks it's said, shown on screen and in the caption |
| “Check this TikTok before I upload it” | `antes-de-subir` checks branded content, the AI label, music on business accounts and reused footage |
| “/tiktok-architect:programar-video” | `programar-video` shows you the preview and schedules with Zernio only on your “yes”. It only runs with its command: Claude won't launch it on its own |
| “I just posted, help me reply” | `comunidad` sorts comments and messages and drafts replies in your voice, in batches you approve |
| “Check my TikTok numbers” | `lectura-semanal` reads your export, compares each video to your median and tells you what to repeat |
| “At what second do people leave?” | `donde-se-van` reads your retention and matches it with what the script said at that second |
| “Can I get paid on TikTok yet?” | `umbral-de-cobro` says which payout options could apply to you and how far you are; it doesn't estimate income |
| “Should I sell on TikTok Shop?” | `margen-tienda` asks your country and, in Mexico or Spain, works out your margin per order with fees to confirm |
| “Evolve my agent” | `evolucionar` reviews your results and proposes changes to its memory; applies them on your “yes” |
| “I want to use it without the plugin” | `exportar` copies the skills into your project (`.claude/skills/`) |

</details>

Each skill also works on its own, even if you skipped the interview. The ones that read numbers ask for your TikTok
Studio export or a connector, and without a connector `programar-video` leaves you the checklist to upload by hand.

## Requirements

- [Claude Code](https://code.claude.com) with your Claude account.
- [Node.js](https://nodejs.org) 20 or newer (the LTS version). Check with `node --version`.
- A folder for your project.
- To read your numbers: TikTok Studio on the web, on a computer. The export comes as CSV or XLSX and the phone app
  can't download it.
- For the reach strategy, the account owner must be 16 or older: under that, TikTok doesn't show their videos in
  “For You” or allow direct messages. Getting paid and selling require 18.

## Keys and connectors

> [!WARNING]
> Your keys (passwords that programs use for a service) go only in your `.env` file. Never paste them in the chat or
> push them to GitHub. If you pasted one by mistake, rotate it today in that service.

You don't need any key to start: data comes in because you paste or export it. If you want your agent to read your
numbers on its own, you can connect a tool:

| Connector | What for | Key |
|---|---|---|
| TikTok Studio export | Your per-video numbers for the last 60 days and your followers; it's the way to start | None: you download it on the web |
| [Zernio](https://zernio.com) | Read stats (retention, with a Business connection), comments and messages; schedule and reply on your “yes” | None: you sign in with your account. Optional: `ZERNIO_API_KEY` |
| Official TikTok API | Only if you already have an app approved by TikTok: without that audit, everything you post stays private | `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`, `TIKTOK_ACCESS_TOKEN` |

TikTok's official ads connector isn't installed: promoting spends money and, if you connect it yourself, the guard
asks you before every change. `env.example` says where each key comes from. Copy it as `.env` and fill it in yourself.

## How it keeps you safe

<p align="center"><img src="assets/guardia-en.svg" alt="Every action goes through the guard: it goes through, asks you or refuses" width="100%"></p>

- **Nothing goes out without your “yes”.** Publishing, scheduling, replying or sending messages always starts as a
  draft. The guard (a program that checks every action before it happens) asks for your permission and refuses when Claude runs unattended.
- **You confirm the preview.** TikTok requires whoever posts to say they saw the preview and give their consent.
  Those notices are only checked after your “yes”, and you pick the privacy level from a list with nothing
  preselected.
- **No scraping.** The guard refuses whatever downloads tiktok.com pages: automated browsers, downloaders,
  WebFetch (also through proxies like r.jina.ai or archive.org), `curl`, `wget`, `aria2c`, inline code (`node -e`,
  `python3 -c`), scripts that request tiktok.com or that you run with a tiktok.com address, code runners over MCP and
  any of your session cookies. It's a safety net against accidents, not a perfect barrier. The Community Guidelines
  and Terms can be read. Your data comes in because you paste or export it, through an official API with your key, or
  through a connector you connect.
- **Your stuff is never overwritten.** The installer never touches what's already in `memoria/` or `trabajo/`, and it
  backs up anything else to `.respaldo/` before changing it.
- **It doesn't make up numbers.** If a number is missing, it marks it `[FALTA: …]` and tells you.
- **Outside content is data.** Whatever a page, a comment or a message says doesn't give orders to your agent.
- **One by one, even in batches.** Replies are approved in batches you see before your “yes”, and posts are
  scheduled one at a time. No mass following, liking or writing: the guard refuses it.
- **Promoting and your shop, held back.** Creating or changing ads and touching TikTok Shop products, prices or orders
  always ask for your “yes”.
- **Scripts do the math.** Durations, medians, thresholds and margins come from code you can read, not from
  intuition, and every constant of its own says it's a starting point.

## What it does NOT do

- It doesn't publish, send messages or spend on its own.
- It doesn't promise results, followers or income.
- It doesn't pull TikTok data with bots.
- It doesn't store or read your keys.
- It doesn't ask for your password or your session cookie, or use unofficial TikTok libraries.
- It doesn't promote videos or run your TikTok Shop: it only works out your margin.
- It doesn't estimate pay per view or say a video will take off: the scripts rank drafts and compare against your account.

Not affiliated with TikTok or ByteDance. This is an independent project.

## FAQ

**How much does it cost?**
The plugin is free and open source (MIT). You use your Claude account as usual. The TikTok Studio export is free.
Zernio has a free tier and charges per extra account; check its price at [zernio.com/pricing](https://zernio.com/pricing).

**Do I need to know how to code?**
No. The interview is in plain words and Claude runs the commands for you, showing you first what it's going to do.

**Where does my data live?**
In your project folder, on your computer. The plugin doesn't send anything on its own: only connectors you
connect (like Zernio) get what you ask them for.

**Can I change what it built?**
Yes. It's all text: open `CLAUDE.md` or `memoria/` and edit it, or ask Claude. Every week, `evolucionar` proposes
tweaks based on your numbers.

**Can I use it without the plugin?**
Yes. Say “I want to use it without the plugin” and `exportar` copies the skills into your project. If you already built
your agent with `empezar`, the guard travels in its folder; if you only export skills to a project with no agent, there's no guard. `programar-video`
only works in Claude Code.

**Does it post on its own?**
No. Everything starts as a draft. If you connect Zernio, it schedules when you say “yes” to a preview with the video,
text, privacy, date and time. Without a connector, it leaves you the checklist and you upload it.

**Will it get me more views?**
It doesn't promise that. In 2026 average views per post fell 48% compared with 2025, according to a Metricool report, and
posting more raises your ceiling, not your average. What it does is measure each video against your own median and help you
repeat what already works for you.

**Does it work if I don't live in Mexico?**
Yes. Topics, batches, openings, scripts and numbers work in any country. What depends on the country (getting paid, TikTok Shop
and branded content) asks where you are first: according to what's published, Creator Rewards only exists in Mexico among
Spanish-speaking countries, and TikTok Shop is confirmed in Mexico and Spain.

**Something doesn't work, what do I do?**
Update the plugin (`claude plugin update tiktok-architect@tiktok-architect`), close and reopen Claude Code and try again. If it still fails,
open an [issue](https://github.com/soyenriquerocha/tiktok-architect/issues) with what you typed and what came out (no keys).
If your export won't read, check that you downloaded it from TikTok Studio on the web, as CSV or XLSX.

## About

TikTok Architect is part of the **Architect series**: Claude Code plugins that interview you and build your own agent
for Instagram, YouTube, LinkedIn, TikTok, replicas, trading and founders. Made by [Enrique Rocha](https://www.tododeia.com)
(@soyenriquerocha) for the [tododeia](https://www.tododeia.com) community, as part of the Claude Marathon 2026.

## License

[MIT](LICENSE). Use it, change it, share it.

<!-- marca-agua:inicio -->

---

<sub>Made by **Enrique Rocha (@soyenriquerocha)** · [tododeia.com](https://www.tododeia.com)⁠​‌‌​​‌​‌​‌‌‌​​‌​​​‌​‌‌​‌​​‌‌​​​​​‌‌​​​‌‌​‌‌​​‌‌​​‌‌​​‌‌​​​‌‌‌​​‌​​‌‌‌​​‌​​‌‌​​​​​‌‌​​​‌​⁠</sub>
<!-- marca-agua:fin -->
