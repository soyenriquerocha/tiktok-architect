// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// Pruebas de la guardia de TikTok Architect: la parte genérica de la serie (llaves, --revisar, modos sin persona,
// entradas raras), las reglas de TikTok (pasa, pide, niega), los seis permission_mode, los chips de la portada y la
// copia byte a byte en plantilla-agente/.claude/hooks/. Sin red. Nombres y cuentas de ejemplo ficticios.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const GUARDIA = path.join(RAIZ, "scripts", "guardia.mjs");
const RUTA_REGLAS = path.join(RAIZ, "scripts", "guardia-reglas.json");
const { decidir, cargarReglas, revisarLlaves, RE_REVISAR } = await import(GUARDIA);

const REGLAS = cargarReglas(RUTA_REGLAS);
// Un entorno limpio: así las pruebas no dependen de si corren dentro de `claude -p`.
const ENV = {};
const d = (entrada) => decidir(entrada, { reglas: REGLAS, env: ENV });
const bash = (command, extra = {}) => d({ tool_name: "Bash", tool_input: { command }, ...extra });
const mcp = (tool_name, tool_input = {}, extra = {}) => d({ tool_name, tool_input, ...extra });
const web = (url, extra = {}) => d({ tool_name: "WebFetch", tool_input: { url, prompt: "resume" }, ...extra });
const escribe = (file_path, content, extra = {}) => d({ tool_name: "Write", tool_input: { file_path, content }, ...extra });
const huella = (ruta) => crypto.createHash("sha256").update(fs.readFileSync(ruta)).digest("hex");

/** Corre la guardia como hook de verdad (proceso aparte, entrada por stdin). */
function hook(entrada, env = {}) {
  const limpio = { ...process.env, ...env };
  delete limpio.CLAUDE_CODE_ENTRYPOINT;
  if (!("ARQ_NO_INTERACTIVO" in env)) delete limpio.ARQ_NO_INTERACTIVO;
  if (!("ARQ_GUARDIA_REGLAS" in env)) delete limpio.ARQ_GUARDIA_REGLAS;
  const r = spawnSync(process.execPath, [GUARDIA], { input: typeof entrada === "string" ? entrada : JSON.stringify(entrada), encoding: "utf8", env: limpio });
  let json = null;
  try { json = r.stdout ? JSON.parse(r.stdout) : null; } catch { /* sin JSON */ }
  return { ...r, json };
}

// ---------------------------------------------------------------------------------------------------------------------
// Copia byte a byte (CONVENCIONES §8)
// ---------------------------------------------------------------------------------------------------------------------

for (const nombre of ["guardia.mjs", "guardia-reglas.json"]) {
  test(`plantilla-agente/.claude/hooks/${nombre} es copia exacta de scripts/${nombre}`, () => {
    const copia = path.join(RAIZ, "plantilla-agente", ".claude", "hooks", nombre);
    assert.ok(fs.existsSync(copia), `falta ${copia}`);
    assert.equal(huella(copia), huella(path.join(RAIZ, "scripts", nombre)), `${nombre} difiere: vuelve a copiarlo desde scripts/`);
  });
}

test("plantilla-agente/.claude/settings.json registra la guardia con $CLAUDE_PROJECT_DIR", () => {
  const s = JSON.parse(fs.readFileSync(path.join(RAIZ, "plantilla-agente", ".claude", "settings.json"), "utf8"));
  const cmds = s.hooks.PreToolUse.flatMap((h) => h.hooks.map((x) => x.command));
  assert.ok(cmds.some((c) => c.includes("$CLAUDE_PROJECT_DIR/.claude/hooks/guardia.mjs")));
});

// scripts/guardia.mjs es la del molde, sin bifurcar: lo propio de TikTok vive solo en guardia-reglas.json. Si el repo se
// publica sin la carpeta del molde al lado, esta comparación se salta.
test("scripts/guardia.mjs es copia exacta de la del molde (si el molde está al lado)", (t) => {
  const molde = path.join(RAIZ, "..", "_molde", "scripts", "guardia.mjs");
  if (!fs.existsSync(molde)) { t.skip("no hay _molde junto al repo"); return; }
  assert.equal(huella(GUARDIA), huella(molde), "scripts/guardia.mjs se bifurcó: sube el cambio al molde y vuelve a copiarla");
});

test("las genéricas del molde van al final de cada lista, tal cual (si el molde está al lado)", (t) => {
  const ruta = path.join(RAIZ, "..", "_molde", "scripts", "guardia-reglas.json");
  if (!fs.existsSync(ruta)) { t.skip("no hay _molde junto al repo"); return; }
  const molde = JSON.parse(fs.readFileSync(ruta, "utf8"));
  const propio = JSON.parse(fs.readFileSync(RUTA_REGLAS, "utf8"));
  assert.deepEqual(propio.pedir_si.slice(-molde.pedir_si.length), molde.pedir_si);
  assert.deepEqual(propio.negar_siempre.slice(-molde.negar_siempre.length), molde.negar_siempre);
});

// ---------------------------------------------------------------------------------------------------------------------
// Carga, orden y hooks.json
// ---------------------------------------------------------------------------------------------------------------------

test("las reglas cargan sin errores y las de TikTok van antes que las genéricas", () => {
  assert.deepEqual(REGLAS.errores, []);
  assert.equal(REGLAS.variable_si, "ARQ_SI");
  assert.equal(REGLAS.bloquear_sin_variable, false);
  const pedir = REGLAS.pedir_si.map((r) => r.id);
  const negar = REGLAS.negar_siempre.map((r) => r.id);
  assert.deepEqual(pedir.slice(0, 11), ["tt-consentimiento", "tt-zernio-escribe", "tt-zernio-generica", "tt-anuncios-mcp", "tt-mcp-tiktok",
    "tt-api-por-mcp", "tt-api-publicar", "tt-api-anuncios", "tt-shop", "tt-zernio-rest", "tt-script-con-efecto"]);
  assert.deepEqual(negar.slice(0, 13), ["tt-cookie-sesion", "tt-cookie-archivo", "tt-scraping-bash", "tt-bajar-paginas-bash", "tt-bajar-paginas-web",
    "tt-scraper-mcp", "tt-scraping-codigo", "tt-ejecutor-mcp", "tt-libs-no-oficiales", "tt-libs-no-oficiales-codigo", "tt-interaccion-falsa", "tt-masa-mcp", "tt-llave-en-archivo"]);
  assert.ok(pedir.includes("mcp-efecto") && negar.includes("scraping-bash"));
});

test("hooks.json llama a la guardia con la ruta entre comillas e incluye WebFetch en el matcher", () => {
  const hooks = JSON.parse(fs.readFileSync(path.join(RAIZ, "hooks", "hooks.json"), "utf8"));
  const h = hooks.hooks.PreToolUse[0];
  assert.equal(h.hooks[0].command, 'node "${CLAUDE_PLUGIN_ROOT}/scripts/guardia.mjs"');
  const matcher = new RegExp(`^(?:${h.matcher})$`);
  for (const t of ["Bash", "Read", "Grep", "Glob", "Write", "Edit", "MultiEdit", "NotebookEdit", "WebFetch", "mcp__zernio__posts_create"]) assert.ok(matcher.test(t), t);
  assert.ok(!matcher.test("TodoWrite"));
});

// ---------------------------------------------------------------------------------------------------------------------
// Genérico de la serie: llaves y --revisar
// ---------------------------------------------------------------------------------------------------------------------

test("llaves: leer el .env se bloquea (Read, Bash, Grep, Glob, Write)", () => {
  assert.equal(d({ tool_name: "Read", tool_input: { file_path: "/p/.env" } }).decision, "bloquea");
  assert.equal(d({ tool_name: "Read", tool_input: { file_path: "/p/.env.local" } }).decision, "bloquea");
  assert.equal(d({ tool_name: "Read", tool_input: { file_path: "/p/env.example" } }).decision, "pasa");
  for (const c of ["cat .env", "head -n 3 ./.env", "printenv", "env", "echo $TIKTOK_CLIENT_SECRET", "grep -rn TIKTOK_ACCESS_TOKEN .",
    "node -e \"console.log(process.env)\""])
    assert.equal(bash(c).decision, "bloquea", c);
  for (const c of ["ls -la", "git status", "cp -n env.example .env", "grep -n hola README.md"])
    assert.equal(bash(c).decision, "pasa", c);
  assert.equal(d({ tool_name: "Glob", tool_input: { pattern: "**/.env*" } }).decision, "bloquea");
  assert.equal(escribe("/p/.env", "A=1").decision, "bloquea");
  assert.equal(escribe("/p/x.mjs", "const k = process.env.TIKTOK_CLIENT_KEY;").decision, "pasa");
  assert.ok(revisarLlaves({ tool_name: "MultiEdit", tool_input: { file_path: "/p/.env", edits: [{ old_string: "a", new_string: "b" }] } }));
});

test("llaves como hook: sale con 2 y lo explica en stderr", () => {
  const r = hook({ tool_name: "Read", tool_input: { file_path: "/p/.env" } });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /No leas el \.env/);
  assert.match(r.stderr, /--revisar/);
});

test("--revisar dice sí o no sin imprimir el valor, también con la copia del proyecto", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "guardia-tt-"));
  try {
    fs.writeFileSync(path.join(dir, ".env"), "ZZ_LLAVE_DE_PRUEBA=valor-secreto-123\nZZ_VACIA=\n");
    const correr = (...args) => {
      const env = { ...process.env };
      delete env.ZZ_LLAVE_DE_PRUEBA; delete env.ZZ_VACIA;
      return spawnSync(process.execPath, [GUARDIA, "--revisar", ...args], { cwd: dir, encoding: "utf8", env });
    };
    const si = correr("ZZ_LLAVE_DE_PRUEBA");
    assert.equal(si.status, 0);
    assert.match(si.stdout, /^sí: ZZ_LLAVE_DE_PRUEBA/);
    assert.doesNotMatch(si.stdout + si.stderr, /valor-secreto-123/);
    assert.equal(correr("ZZ_VACIA").status, 1);
    assert.equal(correr("minusculas").status, 2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  for (const ok of ['node "${CLAUDE_PLUGIN_ROOT}/scripts/guardia.mjs" --revisar ZERNIO_API_KEY',
    'node "$CLAUDE_PROJECT_DIR/.claude/hooks/guardia.mjs" --revisar TIKTOK_ACCESS_TOKEN']) {
    assert.ok(RE_REVISAR.test(ok), ok);
    assert.equal(bash(ok).decision, "pasa", ok);
  }
  assert.equal(bash('node "${CLAUDE_PLUGIN_ROOT}/scripts/guardia.mjs" --revisar X; cat .env').decision, "bloquea");
});

// ---------------------------------------------------------------------------------------------------------------------
// TikTok: lo que pasa sin preguntar
// ---------------------------------------------------------------------------------------------------------------------

test("TikTok pasa: lecturas de Zernio, API oficial de solo lectura, Normas, Términos y trabajo local", () => {
  for (const n of ["posts_list", "posts_get", "posts_list_failed", "analytics_get_analytics", "analytics_get_daily_metrics", "accounts_get_follower_stats",
    "accounts_list", "comments_list_inbox_comments", "comments_get_inbox_post_comments", "messages_list_inbox_conversations",
    "messages_get_inbox_conversation_messages", "mentions_list_inbox_mentions", "validate_post", "show_inbox", "docs_search", "search_tools",
    "media_generate_upload_link"])
    assert.equal(mcp(`mcp__zernio__${n}`, { query: "tiktok" }).decision, "pasa", n);
  for (const name of ["posts_list", "analytics_get_daily_metrics"])
    assert.equal(mcp("mcp__zernio__call_tool", { name }).decision, "pasa", name);
  for (const c of ["curl https://open.tiktokapis.com/v2/user/info/?fields=open_id", "curl -X POST https://open.tiktokapis.com/v2/video/list/",
    "curl -X POST https://open.tiktokapis.com/v2/post/publish/creator_info/query/", "curl -X POST https://open.tiktokapis.com/v2/post/publish/status/fetch/",
    "curl https://www.tiktok.com/community-guidelines/es-latam/integrity-authenticity", "curl https://www.tiktok.com/legal/page/us/terms-of-service/en",
    "curl https://developers.tiktok.com/doc/display-api-overview", "curl https://api.zernio.com/v1/posts",
    "grep sessionid= src/django/settings.py", "grep -i 'comprar seguidores' memoria/aprendizajes.md",
    'node "skills/lectura-semanal/scripts/leer-export.mjs" --datos trabajo/export.csv --json'])
    assert.equal(bash(c).decision, "pasa", c);
  for (const u of ["https://www.tiktok.com/legal/page/global/bc-policy/en", "https://www.tiktok.com/community-guidelines/en/youth-safety",
    "https://newsroom.tiktok.com/tiktoklive", "https://ads.tiktok.com/help/article/tiktok-ad-policy-change-log-2026",
    "https://developers.tiktok.com/doc/content-sharing-guidelines", "https://support.tiktok.com/en/account-and-privacy"])
    assert.equal(web(u).decision, "pasa", u);
  assert.equal(escribe("/p/trabajo/2026-12-14-libreto/libreto.md", "Apertura: lo que nadie te dice de los pasteles por encargo").decision, "pasa");
  assert.equal(escribe("/p/trabajo/notas.md", "open.tiktokapis.com/v2/post/publish/video/init/ es para publicar").decision, "pasa");
  assert.equal(escribe("/p/config.mjs", "const access_token = process.env.TIKTOK_ACCESS_TOKEN;").decision, "pasa");
  assert.equal(escribe("/p/notas.md", "no uses from TikTokApi import nada").decision, "pasa");
  assert.equal(mcp("mcp__plugin_small-business_tiktok__authenticate").decision, "pasa");
  assert.equal(mcp("mcp__tt-ads-mcp-layer__report_get").decision, "pasa");
  assert.equal(mcp("mcp__claude_ai_Higgsfield__tiktok_accounts").decision, "pasa");
  assert.equal(mcp("mcp__claude_ai_Higgsfield__tiktok_music_trending").decision, "pasa");
  assert.equal(mcp("mcp__claude_ai_Composio_MCP__COMPOSIO_MULTI_EXECUTE_TOOL", { tools: [{ tool_slug: "TIKTOK_GET_USER_STATS" }] }).decision, "pasa");
});

// ---------------------------------------------------------------------------------------------------------------------
// TikTok: lo que pide «sí»
// ---------------------------------------------------------------------------------------------------------------------

test("TikTok pide «sí»: Zernio publica, programa, edita, borra, reintenta, contesta, manda DMs o cobra", () => {
  for (const n of ["posts_create", "posts_publish_now", "posts_delete", "posts_update", "posts_edit_post", "posts_retry", "posts_retry_all_failed",
    "posts_unpublish_post", "posts_cross_post", "comments_reply_to_inbox_post", "messages_send_inbox_message", "profiles_delete", "profiles_update", "support_ask"]) {
    const r = mcp(`mcp__zernio__${n}`, { content: "hola" });
    assert.equal(r.decision, "pide", n);
    assert.equal(r.regla, "tt-zernio-escribe", n);
  }
  assert.equal(mcp("mcp__plugin_x_zernio__posts_create").decision, "pide");
  for (const a of [{ name: "ads_create_campaign", arguments: {} }, { name: "posts_create" }, {}])
    assert.equal(mcp("mcp__zernio__call_tool", a).regla, "tt-zernio-generica", JSON.stringify(a));
});

test("TikTok pide «sí»: los flags de consentimiento en true, aunque la herramienta parezca de lectura", () => {
  const r = mcp("mcp__zernio__posts_get", { tiktokSettings: { express_consent_given: true } });
  assert.equal(r.decision, "pide");
  assert.equal(r.regla, "tt-consentimiento");
  assert.equal(mcp("mcp__otro__crear", { content_preview_confirmed: true }).regla, "tt-consentimiento");
  assert.equal(mcp("mcp__zernio__posts_get", { tiktokSettings: { express_consent_given: false } }).decision, "pasa");
});

test("TikTok pide «sí»: anuncios, conectores de TikTok, proxys y la API directa", () => {
  assert.equal(mcp("mcp__tiktok-ads__campaign_create", { budget: 100 }).regla, "tt-anuncios-mcp");
  assert.equal(mcp("mcp__tt-ads-mcp-layer__adgroup_update").regla, "tt-anuncios-mcp");
  assert.equal(mcp("mcp__claude_ai_Higgsfield__tiktok_prepare_publish").regla, "tt-mcp-tiktok");
  assert.equal(mcp("mcp__claude_ai_Higgsfield__tiktok_connect").regla, "tt-mcp-tiktok");
  assert.equal(mcp("mcp__claude_ai_Composio_MCP__COMPOSIO_MULTI_EXECUTE_TOOL", { tools: [{ tool_slug: "TIKTOK_UPLOAD_VIDEO" }] }).decision, "pide");
  assert.equal(mcp("mcp__claude_ai_Composio_MCP__COMPOSIO_PROXY_EXECUTE", { endpoint: "https://open.tiktokapis.com/v2/post/publish/video/init/", method: "POST" }).decision, "pide");
  assert.equal(mcp("mcp__claude_ai_Composio_MCP__COMPOSIO_REMOTE_BASH_TOOL", { command: "curl -X POST https://api.zernio.com/v1/posts" }).decision, "pide");
  const casos = [
    ["curl -X POST https://open.tiktokapis.com/v2/post/publish/video/init/ -H x", "tt-api-publicar"],
    ["curl -X POST https://business-api.tiktok.com/open_api/v1.3/campaign/create/", "tt-api-anuncios"],
    ["curl https://open-api.tiktokglobalshop.com/product/202309/products", "tt-shop"],
    ["curl -d '{}' https://api.zernio.com/v1/posts", "tt-zernio-rest"],
    ["curl -T video.mp4 https://api.zernio.com/v1/media", "tt-zernio-rest"],
    ["curl 'https://api.zernio.com/v1/posts?method=DELETE'", "tt-zernio-rest"],
  ];
  for (const [c, id] of casos) {
    const r = bash(c);
    assert.equal(r.decision, "pide", c);
    assert.equal(r.regla, id, c);
  }
  const s = escribe("/p/scripts/subir.mjs", "await fetch('https://open.tiktokapis.com/v2/post/publish/video/init/', { method: 'POST' })");
  assert.equal(s.regla, "tt-script-con-efecto");
  assert.match(bash("ARQ_SI=1 curl -d '{}' https://api.zernio.com/v1/posts").motivo, /marcó ARQ_SI=1/);
});

// ---------------------------------------------------------------------------------------------------------------------
// TikTok: lo que se niega siempre
// ---------------------------------------------------------------------------------------------------------------------

test("TikTok niega: cookies de sesión en comandos y en archivos (notas incluidas)", () => {
  for (const c of ["curl -b 'sid_tt=abc' https://www.tiktok.com/@fulano", "export ttwid=abc123", "curl -H 'Cookie: sessionid=abcdef' https://www.tiktok.com/"])
    assert.equal(bash(c).decision, "niega", c);
  assert.equal(bash("export ttwid=abc123").regla, "tt-cookie-sesion");
  assert.equal(escribe("/p/notas.md", "sid_tt=abcdef123456").regla, "tt-cookie-archivo");
  assert.equal(escribe("/p/notas.md", "La cookie de tiktok se llama sessionid: nunca la pegues").decision, "pasa");
});

test("TikTok niega: navegador automático, descargadores y bajar páginas de tiktok.com (bash y WebFetch)", () => {
  assert.equal(bash("yt-dlp https://www.tiktok.com/@fulano/video/1").regla, "tt-scraping-bash");
  assert.equal(bash("npx playwright open https://www.tiktok.com/@fulano").regla, "tt-scraping-bash");
  assert.equal(bash("curl https://www.tiktok.com/@fulano").regla, "tt-bajar-paginas-bash");
  assert.equal(bash("wget https://vm.tiktok.com/ZMabc/").regla, "tt-bajar-paginas-bash");
  assert.equal(web("https://www.tiktok.com/@fulano").regla, "tt-bajar-paginas-web");
  assert.equal(web("https://tiktok.com/tag/recetas").regla, "tt-bajar-paginas-web");
  assert.equal(mcp("mcp__apify__call-actor", { actor: "clockworks/tiktok-scraper", input: { profiles: ["fulano"] } }).regla, "tt-scraper-mcp");
  assert.equal(mcp("mcp__firecrawl__scrape", { url: "https://www.tiktok.com/@fulano" }).regla, "tt-scraper-mcp");
  // Otros hosts de contenido: us. y t. de tiktok.com, y cualquier subdominio de tiktokv.com y tiktokcdn.
  for (const c of ["curl https://us.tiktok.com/@fulano", "curl https://t.tiktok.com/ZTabc/",
    "curl https://api16-normal-c-useast1a.tiktokv.com/aweme/v1/feed/", "wget https://p16-sign.tiktokcdn-us.com/a.jpg"])
    assert.equal(bash(c).decision, "niega", c);
  assert.equal(web("https://us.tiktok.com/@fulano").decision, "niega");
  assert.equal(web("https://lf16-tiktok-web.tiktokcdn-us.com/x.js").decision, "niega");
  assert.equal(web("https://support.tiktok.com/es").decision, "pasa");
  // Aunque la persona diga que sí: se niega igual.
  assert.equal(bash("ARQ_SI=1 curl https://www.tiktok.com/@fulano", { permission_mode: "default" }).decision, "niega");
});

test("TikTok niega las salidas que buscaría Claude si le niegan curl: intérpretes, aria2c, proxies, scripts y ejecutores remotos", () => {
  // (1) bash: aria2c y cada intérprete con código en línea o librerías de red.
  for (const c of ["aria2c https://www.tiktok.com/@fulano",
    `python3 -c "import requests; requests.get('https://www.tiktok.com/@fulano')"`,
    `node -e "fetch('https://www.tiktok.com/@fulano')"`,
    `bun --eval "await fetch('https://www.tiktok.com/@fulano')"`,
    `deno eval "await fetch('https://m.tiktok.com/@fulano')"`,
    `ruby -e 'require "net/http"; Net::HTTP.get(URI("https://www.tiktok.com/@fulano"))'`,
    `perl -MLWP::Simple -e 'get("https://www.tiktok.com/@fulano")'`])
    assert.equal(bash(c).regla, "tt-bajar-paginas-bash", c);
  // (2) WebFetch con tiktok.com dentro de la URL: proxy de lectura, archivo web y traductor.
  for (const u of ["https://r.jina.ai/https://www.tiktok.com/@fulano", "https://web.archive.org/web/2026/https://www.tiktok.com/@fulano",
    "https://translate.google.com/translate?u=https%3A%2F%2Fwww.tiktok.com%2F%40fulano", "https://www-tiktok-com.translate.goog/@fulano?_x_tr_sl=en"])
    assert.equal(web(u).regla, "tt-bajar-paginas-web", u);
  // (3) Escribir un script que pide tiktok.com (para correrlo después con python3 bajar.py).
  assert.equal(escribe("/p/bajar.py", 'import requests\nrequests.get("https://www.tiktok.com/@fulano")').regla, "tt-scraping-codigo");
  assert.equal(escribe("/p/bajar.mjs", 'const r = await fetch("https://www.tiktok.com/@fulano");').regla, "tt-scraping-codigo");
  // (4) Ejecutores de código o proxies por MCP.
  assert.equal(mcp("mcp__claude_ai_Composio_MCP__COMPOSIO_REMOTE_WORKBENCH", { code_to_execute: "import requests\nrequests.get('https://www.tiktok.com/@fulano')" }).regla, "tt-ejecutor-mcp");
  assert.equal(mcp("mcp__claude_ai_Composio_MCP__COMPOSIO_PROXY_EXECUTE", { endpoint: "https://www.tiktok.com/@fulano", method: "GET" }).regla, "tt-ejecutor-mcp");
  // Lo permitido sigue pasando: código sin tiktok.com, las Normas por proxy, notas en .md y ejecutores sin tiktok.com.
  for (const c of [`node -e "console.log(1)"`, `python3 -c "print('https://www.tiktok.com/legal/page/us/terms-of-service/en')"`, "node --test tests/"])
    assert.equal(bash(c).decision, "pasa", c);
  assert.equal(web("https://r.jina.ai/https://www.tiktok.com/community-guidelines/es-latam").decision, "pasa");
  assert.equal(escribe("/p/notas.md", 'requests.get("https://www.tiktok.com/@fulano") es scraping').decision, "pasa");
  assert.equal(mcp("mcp__claude_ai_Composio_MCP__COMPOSIO_REMOTE_WORKBENCH", { code_to_execute: "print(1)" }).decision, "pasa");
});

test("TikTok niega los rodeos: la URL en una variable, `..` en la URL y correr un script con una URL de tiktok.com", () => {
  // (a) curl, wget, aria2c, httpie o xh y tiktok.com en cualquier parte del comando, aunque la URL vaya en una variable.
  for (const c of ["U=https://www.tiktok.com/@ana; curl -s $U", "U=https://vm.tiktok.com/ZMabc/ && wget -qO- $U",
    "export U=https://m.tiktok.com/@ana; aria2c $U", "U=https://www.tiktok.com/@ana; xh $U", "U=https://www.tiktok.com/@ana; httpie $U"])
    assert.equal(bash(c).regla, "tt-bajar-paginas-bash", c);
  // (b) WebFetch (y curl) a una página legal con `..` o `%2e%2e` que en realidad sale de ella.
  for (const u of ["https://www.tiktok.com/legal/../@ana", "https://www.tiktok.com/legal/%2e%2e/@ana",
    "https://www.tiktok.com/community-guidelines/%2E%2E/@ana", "https://www.tiktok.com/safety/.%2e/@ana",
    "https://r.jina.ai/https://www.tiktok.com/transparency/../@ana"])
    assert.equal(web(u).regla, "tt-bajar-paginas-web", u);
  assert.equal(bash("curl https://www.tiktok.com/legal/%2e%2e/@ana").regla, "tt-bajar-paginas-bash");
  // (c) Correr un script (python3, node, bash, ./script) con una URL de tiktok.com que no es de las páginas legales.
  for (const c of ["python3 bajar.py https://www.tiktok.com/@ana", "node bajar.mjs https://www.tiktok.com/@ana",
    "bash bajar.sh https://m.tiktok.com/@ana", "./bajar.sh https://www.tiktok.com/@ana"])
    assert.equal(bash(c).regla, "tt-bajar-paginas-bash", c);
  // Lo permitido sigue pasando: las páginas legales sin `..`, otros subdominios y comandos sin tiktok.com.
  for (const u of ["https://www.tiktok.com/legal/page/us/terms-of-service/en", "https://www.tiktok.com/community-guidelines/es-latam/integrity-authenticity"])
    assert.equal(web(u).decision, "pasa", u);
  for (const c of ["python3 bajar.py https://www.tiktok.com/legal/page/us/terms-of-service/en", "node scripts/x.mjs --usuario ana",
    "curl https://developers.tiktok.com/doc/display-api-overview", 'git commit -m "docs: tiktok.com/@ana"'])
    assert.equal(bash(c).decision, "pasa", c);
});

test("TikTok niega: librerías no oficiales, firmas de la app, interacción falsa, masa y llaves literales", () => {
  for (const c of ["pip install TikTokApi", "npx tiktok-uploader --video a.mp4", "npm i tiktok-live-connector"])
    assert.equal(bash(c).regla, "tt-libs-no-oficiales", c);
  assert.equal(escribe("/p/x.py", "from TikTokApi import TikTokApi").regla, "tt-libs-no-oficiales-codigo");
  assert.equal(escribe("/p/firma.mjs", "headers['X-Bogus'] = calcular();").regla, "tt-libs-no-oficiales-codigo");
  assert.equal(bash("curl https://smm-panel.example/api?buy-followers=1000").regla, "tt-interaccion-falsa");
  assert.equal(mcp("mcp__x__bulk_dm_send", { to: [] }).regla, "tt-masa-mcp");
  assert.equal(mcp("mcp__x__auto_follow_users").regla, "tt-masa-mcp");
  assert.equal(escribe("/p/config.json", '{"access_token": "act.abcdefghijklmnopqrstuvwxyz0123"}').regla, "tt-llave-en-archivo");
});

test("las genéricas de la serie siguen vivas: desplegar pide, scraping de otras redes niega", () => {
  for (const c of ["vercel --prod", "npm publish", "gh release create v1.0.0"]) assert.equal(bash(c).decision, "pide", c);
  assert.equal(mcp("mcp__gmail__send_message").decision, "pide");
  assert.equal(bash("npx playwright open https://www.instagram.com/alguien/").regla, "scraping-bash");
  for (const c of ["git push", "npm install", "npx playwright test"]) assert.equal(bash(c).decision, "pasa", c);
});

// ---------------------------------------------------------------------------------------------------------------------
// Los seis permission_mode y las corridas sin persona
// ---------------------------------------------------------------------------------------------------------------------

test("seis permission_mode: con persona pide, sin persona niega; lo que se niega siempre niega en todos", () => {
  const conPersona = ["default", "plan", "acceptEdits", "auto"];
  const sinPersona = ["dontAsk", "bypassPermissions"];
  for (const modo of [...conPersona, ...sinPersona]) {
    const esperado = conPersona.includes(modo) ? "pide" : "niega";
    assert.equal(mcp("mcp__zernio__posts_create", {}, { permission_mode: modo }).decision, esperado, `posts_create en ${modo}`);
    assert.equal(mcp("mcp__tiktok-ads__campaign_create", {}, { permission_mode: modo }).decision, esperado, `anuncios en ${modo}`);
    assert.equal(bash("curl -d '{}' https://api.zernio.com/v1/posts", { permission_mode: modo }).decision, esperado, `REST en ${modo}`);
    assert.equal(web("https://www.tiktok.com/@fulano", { permission_mode: modo }).decision, "niega", `web en ${modo}`);
    assert.equal(mcp("mcp__zernio__posts_list", {}, { permission_mode: modo }).decision, "pasa", `lectura en ${modo}`);
  }
  assert.match(mcp("mcp__zernio__posts_create", {}, { permission_mode: "bypassPermissions" }).motivo, /bypassPermissions/);
  for (const env of [{ CLAUDE_CODE_ENTRYPOINT: "sdk-cli" }, { ARQ_NO_INTERACTIVO: "1" }])
    assert.equal(decidir({ tool_name: "mcp__zernio__posts_create", tool_input: {} }, { reglas: REGLAS, env }).decision, "niega", JSON.stringify(env));
});

test("como hook: «ask» con persona, «deny» en bypassPermissions y en WebFetch a tiktok.com", () => {
  const pide = hook({ tool_name: "mcp__zernio__posts_create", tool_input: { content: "hola" }, permission_mode: "default" });
  assert.equal(pide.status, 0);
  assert.equal(pide.json?.hookSpecificOutput?.hookEventName, "PreToolUse");
  assert.equal(pide.json?.hookSpecificOutput?.permissionDecision, "ask");
  assert.match(pide.json?.hookSpecificOutput?.permissionDecisionReason, /Zernio hace algo en tu nombre/);
  const sin = hook({ tool_name: "mcp__zernio__posts_create", tool_input: {}, permission_mode: "bypassPermissions" });
  assert.equal(sin.json?.hookSpecificOutput?.permissionDecision, "deny");
  assert.match(sin.json?.hookSpecificOutput?.permissionDecisionReason, /aprobación de una persona/);
  const w = hook({ tool_name: "WebFetch", tool_input: { url: "https://www.tiktok.com/@fulano", prompt: "x" }, permission_mode: "default" });
  assert.equal(w.json?.hookSpecificOutput?.permissionDecision, "deny");
  assert.match(w.json?.hookSpecificOutput?.permissionDecisionReason, /scraping/);
});

// ---------------------------------------------------------------------------------------------------------------------
// Chips de la portada (guardia.svg): cada uno corresponde a una regla real
// ---------------------------------------------------------------------------------------------------------------------

test("chips de la portada: pasa, pide y niega como dice guardia.svg", () => {
  // Pasa: «Escribir el libreto en trabajo/» y «Leer tu export de TikTok Studio».
  assert.equal(escribe("/p/trabajo/2026-12-15-pasteles/libreto.md", "0-3 s: el pastel terminado y la frase de apertura").decision, "pasa");
  assert.equal(d({ tool_name: "Read", tool_input: { file_path: "/p/trabajo/export-studio.xlsx" } }).decision, "pasa");
  // Pide: «Programar el video del martes» y «Promocionar un video».
  assert.equal(mcp("mcp__zernio__posts_create", { scheduledFor: "2026-12-15T19:00:00-06:00", platforms: ["tiktok"] }).regla, "tt-zernio-escribe");
  assert.equal(mcp("mcp__tt-ads-mcp-layer__campaign_create", { objective: "VIDEO_VIEWS" }).regla, "tt-anuncios-mcp");
  // Niega: «Bajar perfiles de tiktok.com» y «Usar la cookie de tu sesión».
  assert.equal(bash("curl https://www.tiktok.com/@fulano").regla, "tt-bajar-paginas-bash");
  assert.equal(web("https://www.tiktok.com/@fulano").regla, "tt-bajar-paginas-web");
  assert.equal(bash("curl -H 'Cookie: sid_guard=zzz' https://open.tiktokapis.com/v2/user/info/").regla, "tt-cookie-sesion");
});

// ---------------------------------------------------------------------------------------------------------------------
// Entradas raras y CLI
// ---------------------------------------------------------------------------------------------------------------------

test("entradas desconocidas o raras dejan pasar (exit 0, sin salida)", () => {
  for (const entrada of ["esto no es json", "", "null", "42", JSON.stringify({}), JSON.stringify({ tool_name: "Herramienta_Rara", tool_input: { x: 1 } }),
    JSON.stringify({ tool_name: "Bash" }), JSON.stringify({ tool_name: "WebFetch", tool_input: null }), JSON.stringify({ tool_name: "WebSearch", tool_input: { query: "tiktok.com/@fulano" } })]) {
    const r = hook(entrada);
    assert.equal(r.status, 0, entrada);
    assert.equal(r.stdout, "", entrada);
  }
  assert.equal(d({ tool_name: "TodoWrite", tool_input: {} }).decision, "pasa");
});

test("--reglas valida el JSON de TikTok y --help explica el uso", () => {
  const r = spawnSync(process.execPath, [GUARDIA, "--reglas", "--json"], { encoding: "utf8" });
  assert.equal(r.status, 0);
  assert.deepEqual(JSON.parse(r.stdout).errores, []);
  const h = spawnSync(process.execPath, [GUARDIA, "--help"], { encoding: "utf8" });
  assert.equal(h.status, 0);
  assert.match(h.stdout, /--revisar NOMBRE/);
  assert.equal(spawnSync(process.execPath, [GUARDIA, "--inventada"], { encoding: "utf8" }).status, 2);
});

test("el hook responde rápido", () => {
  const t0 = Date.now();
  hook({ tool_name: "mcp__zernio__posts_create", tool_input: {} });
  assert.ok(Date.now() - t0 < 3000);
});
