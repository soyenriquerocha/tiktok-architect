#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// ordenar-temas.mjs: junta lo que la persona pegó (búsquedas de Creator Search Insights, comentarios propios o de
// cuentas del nicho mirados a mano, títulos de videos atípicos y preguntas que guardó la skill comunidad), saca las
// preguntas, normaliza tildes, agrupa por palabras compartidas y ordena los temas por cuántas fuentes distintas los
// piden. Avisa cuando un tema no cae en ningún pilar. No abre TikTok ni usa red: solo lee el archivo que le pasas.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const TIPOS = ['busqueda', 'comentarios', 'atipico', 'comunidad'];

// Palabras que no dicen de qué trata una pregunta. Lista propia, escrita para preguntas cortas en español de
// comentarios de TikTok (ya sin tildes). Si una palabra útil de tu nicho cae aquí, quítala.
export const VACIAS = new Set([
  'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'lo', 'al', 'del', 'de', 'en', 'con', 'sin', 'por', 'para',
  'sobre', 'entre', 'hasta', 'desde', 'que', 'se', 'su', 'sus', 'mi', 'mis', 'tu', 'tus', 'te', 'me', 'le', 'les',
  'nos', 'yo', 'ella', 'ellos', 'usted', 'ustedes', 'es', 'son', 'ser', 'esta', 'estan', 'estoy', 'eres', 'era',
  'hay', 'muy', 'mas', 'menos', 'pero', 'como', 'cual', 'cuales', 'cuando', 'donde', 'quien', 'porque', 'pues',
  'cuanto', 'cuanta', 'cuantos', 'cuantas', 'este', 'esto', 'ese', 'esa', 'eso', 'aqui', 'ahi', 'ya', 'si', 'no',
  'tambien', 'todo', 'toda', 'todos', 'algo', 'alguien', 'hace', 'hacer', 'hago', 'haces', 'tengo', 'tiene',
  'tienes', 'puedo', 'puede', 'puedes', 'sirve', 'sabe', 'saben', 'saber', 'quiero', 'quisiera', 'gracias', 'hola',
  'favor', 'video', 'videos', 'bien', 'mejor', 'otro', 'otra', 'cosa', 'cosas', 'vez', 'ver', 'dar', 'decir', 'and',
]);

// Cómo arranca una pregunta aunque no traiga signos. Lista propia.
const ARRANQUES = /^(?:como|que|cual|cuales|cuanto|cuanta|cuantos|cuantas|donde|cuando|quien|por que|porque|se puede|sirve|vale la pena|alguien sabe|recomiendas|recomiendan|me recomiendas|tienes|hay|en que|con que|a que)\b/;

// Dos palabras con contenido en común para juntar dos preguntas en un tema: con una sola se mezclan temas que solo
// comparten «precio»; con tres casi ninguna pregunta corta se junta con otra. Punto de partida; ajústalo si tu nicho
// usa frases largas.
export const PALABRAS_EN_COMUN = 2;
// Cuántos temas imprime el modo texto (el JSON trae todos). Diez caben en una pantalla y alcanzan para un lote.
const TOP_TEXTO = 10;

const AYUDA = `ordenar-temas.mjs: ordena temas con demanda a partir de lo que pegaste

Uso:
  node ordenar-temas.mjs --fuentes <fuentes.json> [--pilares "uno;dos;tres"] [--json]

fuentes.json:
  { "pilares": ["recetas", "precios", "detrás del horno"],
    "fuentes": [
      { "tipo": "busqueda", "nombre": "Creator Search Insights 2026-12-13",
        "items": [ { "texto": "pastel de tres leches sin horno", "pocos_videos": true } ] },
      { "tipo": "comentarios", "nombre": "mi video del lunes", "texto": "¿cuánto cobras?\\n¿haces envíos?" },
      { "tipo": "atipico", "nombre": "cuenta del nicho (mirada a mano)", "items": ["Título del video que pegó"] },
      { "tipo": "comunidad", "nombre": "memoria/temas.md", "texto": "..." } ] }

  tipo: ${TIPOS.join(' · ')}. Cada fuente trae «texto» (una entrada por línea) o «items» (textos u objetos
  { texto, pocos_videos }). En comentarios y comunidad solo cuentan las preguntas; en búsquedas y atípicos, todo.

Qué hace: saca preguntas, quita tildes y palabras vacías, junta entradas que comparten ${PALABRAS_EN_COMUN} palabras
o más y ordena por fuentes distintas, luego por búsquedas con pocos videos, luego por menciones. Avisa si un tema no
cae en ningún pilar. No predice vistas: ordena demanda que ya viste.

Salida: 0 = hay temas · 1 = no salió ningún tema · 2 = error de uso.`;

function salirUso(msg) {
  process.stderr.write(`Error: ${msg}\nPrueba con --help.\n`);
  process.exit(2);
}

/** Minúsculas, sin tildes ni signos. */
export function normalizar(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9ñ\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Raíz simple para juntar singular y plural («pasteles» y «pastel»). */
export function raiz(p) {
  if (p.length > 5 && p.endsWith('es')) return p.slice(0, -2);
  if (p.length > 4 && p.endsWith('s')) return p.slice(0, -1);
  return p;
}

export function palabras(s) {
  return [...new Set(normalizar(s).split(' ').filter((w) => w.length > 2 && !VACIAS.has(w)).map(raiz))];
}

export function esPregunta(s) {
  const t = String(s ?? '');
  if (/[?¿]/.test(t)) return true;
  // «¡Qué bonito!» arranca como pregunta pero es un aplauso: con signos de exclamación y sin «?» no cuenta.
  if (/[!¡]/.test(t)) return false;
  return ARRANQUES.test(normalizar(t));
}

function entradasDe(fuente) {
  const crudas = [];
  if (Array.isArray(fuente.items)) {
    for (const it of fuente.items) {
      if (typeof it === 'string') crudas.push({ texto: it, pocos_videos: false });
      else if (it && typeof it === 'object') crudas.push({ texto: String(it.texto ?? ''), pocos_videos: it.pocos_videos === true });
    }
  }
  if (typeof fuente.texto === 'string') {
    for (const linea of fuente.texto.split(/\r?\n/)) crudas.push({ texto: linea, pocos_videos: false });
  }
  // Una línea con dos preguntas («¿cuánto cobras? ¿y envíos?») se parte en dos.
  const partidas = [];
  for (const c of crudas) {
    for (const trozo of c.texto.split(/(?<=\?)\s+/)) {
      const t = trozo.replace(/^[\s\-*•·\d.)]+/, '').trim();
      if (t) partidas.push({ texto: t, pocos_videos: c.pocos_videos });
    }
  }
  return partidas;
}

/** Ordena los temas. Devuelve { ok, temas, avisos, entradas, descartadas }. */
export function ordenar(datos, pilaresExtra = null) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    return { ok: false, temas: [], avisos: [], fallas: ['no es un objeto JSON con «fuentes»'], entradas: 0, descartadas: 0 };
  }
  const fallas = [];
  const avisos = [];
  const fuentes = Array.isArray(datos.fuentes) ? datos.fuentes : [];
  if (!fuentes.length) fallas.push('no hay «fuentes»: pega búsquedas, comentarios o títulos de videos');
  const pilares = (pilaresExtra ?? (Array.isArray(datos.pilares) ? datos.pilares : [])).map(String).filter((p) => p.trim());
  if (!pilares.length) avisos.push('sin pilares no puedo decir a cuál pertenece cada tema; pásalos con «pilares» o --pilares');

  const entradas = [];
  let descartadas = 0;
  fuentes.forEach((f, i) => {
    if (!f || typeof f !== 'object') { fallas.push(`fuente ${i + 1}: no es un objeto`); return; }
    if (!TIPOS.includes(f.tipo)) { fallas.push(`fuente ${i + 1}: tipo «${f.tipo}» desconocido; usa ${TIPOS.join(', ')}`); return; }
    const clave = `${f.tipo}:${f.nombre ?? i + 1}`;
    const soloPreguntas = f.tipo === 'comentarios' || f.tipo === 'comunidad';
    for (const e of entradasDe(f)) {
      if (soloPreguntas && !esPregunta(e.texto)) { descartadas++; continue; }
      const ps = palabras(e.texto);
      if (!ps.length) { descartadas++; continue; }
      entradas.push({ texto: e.texto, palabras: ps, fuente: clave, tipo: f.tipo, pocos_videos: f.tipo === 'busqueda' && e.pocos_videos });
    }
  });

  // Agrupar: cada entrada se une al grupo con el que más palabras comparte (contra la entrada que lo abrió).
  const grupos = [];
  for (const e of entradas) {
    let mejor = null;
    let comun = 0;
    for (const g of grupos) {
      const n = e.palabras.filter((p) => g.semilla.includes(p)).length;
      if (n > comun) { comun = n; mejor = g; }
    }
    const necesita = Math.min(PALABRAS_EN_COMUN, e.palabras.length, mejor ? mejor.semilla.length : PALABRAS_EN_COMUN);
    if (mejor && comun >= necesita) mejor.entradas.push(e);
    else grupos.push({ semilla: e.palabras, entradas: [e], orden: grupos.length });
  }

  const pilaresN = pilares.map((p) => ({ nombre: p, palabras: palabras(p) }));
  const temas = grupos.map((g) => {
    const cuenta = {};
    for (const e of g.entradas) for (const p of e.palabras) cuenta[p] = (cuenta[p] || 0) + 1;
    const todas = Object.keys(cuenta);
    let pilar = null;
    let mejor = 0;
    for (const p of pilaresN) {
      const n = p.palabras.filter((w) => todas.includes(w)).length;
      if (n > mejor) { mejor = n; pilar = p.nombre; }
    }
    return {
      tema: g.entradas[0].texto,
      palabras: todas.sort((a, b) => cuenta[b] - cuenta[a] || a.localeCompare(b)).slice(0, 5),
      fuentes_distintas: new Set(g.entradas.map((e) => e.fuente)).size,
      tipos: [...new Set(g.entradas.map((e) => e.tipo))],
      menciones: g.entradas.length,
      pocos_videos: g.entradas.some((e) => e.pocos_videos),
      pilar,
      ejemplos: [...new Set(g.entradas.map((e) => e.texto))].slice(0, 3),
      orden: g.orden,
    };
  });
  temas.sort((a, b) => b.fuentes_distintas - a.fuentes_distintas || Number(b.pocos_videos) - Number(a.pocos_videos) ||
    b.menciones - a.menciones || a.orden - b.orden);
  temas.forEach((t, i) => { t.lugar = i + 1; delete t.orden; });
  if (pilares.length) {
    for (const t of temas) if (!t.pilar) avisos.push(`«${t.tema}» no cae en ningún pilar: amárralo a uno o déjalo fuera`);
  }
  if (descartadas) avisos.push(`líneas descartadas (no eran preguntas o no traían palabras con contenido): ${descartadas}`);
  if (!temas.length && !fallas.length) fallas.push('no salió ningún tema: en comentarios solo cuentan las preguntas');
  return { ok: !fallas.length && temas.length > 0, temas, fallas, avisos, entradas: entradas.length, descartadas };
}

function leerJson(r) {
  let texto;
  try {
    texto = fs.readFileSync(r, 'utf8');
  } catch (e) {
    salirUso(`no pude leer ${r}: ${e.message}`);
  }
  try {
    return JSON.parse(texto);
  } catch (e) {
    salirUso(`${r} no es JSON válido: ${e.message}`);
  }
}

const esPrincipal = (() => {
  try {
    return !!process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();
if (esPrincipal) {
  const o = { json: false };
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const valor = () => {
      const v = argv[++i];
      if (v === undefined || v.startsWith('--')) salirUso(`a ${a} le falta el valor`);
      return v;
    };
    if (a === '--help' || a === '-h') { process.stdout.write(AYUDA + '\n'); process.exit(0); }
    else if (a === '--json') o.json = true;
    else if (a === '--fuentes') o.fuentes = valor();
    else if (a === '--pilares') o.pilares = valor().split(';').map((s) => s.trim()).filter(Boolean);
    else salirUso(`no conozco la opción «${a}»`);
  }
  if (!o.fuentes) salirUso('falta --fuentes');
  const r = ordenar(leerJson(o.fuentes), o.pilares ?? null);
  if (o.json) process.stdout.write(JSON.stringify(r, null, 2) + '\n');
  else {
    const l = [`Temas: ${r.temas.length} (de ${r.entradas} entradas)`];
    for (const t of r.temas.slice(0, TOP_TEXTO)) {
      l.push(`  ${t.lugar}. ${t.tema} · ${t.fuentes_distintas} ${t.fuentes_distintas === 1 ? 'fuente' : 'fuentes'} · ${t.menciones} ${t.menciones === 1 ? 'mención' : 'menciones'}${t.pocos_videos ? ' · pocos videos' : ''} · pilar: ${t.pilar ?? 'ninguno'}`);
    }
    for (const f of r.fallas) l.push(`Falla: ${f}`);
    for (const a of r.avisos) l.push(`Aviso: ${a}`);
    process.stdout.write(l.join('\n') + '\n');
  }
  process.exit(r.ok ? 0 : 1);
}
