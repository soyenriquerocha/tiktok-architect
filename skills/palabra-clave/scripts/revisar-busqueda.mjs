#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// revisar-busqueda.mjs: revisa que un video de TikTok se pueda encontrar buscando. La palabra clave tiene que estar
// dicha, en pantalla y en la descripción; los hashtags van de 3 a 5; el perfil (nombre visible, bio y listas) la
// repite; y los términos de búsqueda copiados de Creator Search Insights o de TikTok Studio solo se comparan entre
// ventanas del mismo largo. Solo librería estándar, sin red.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

// De 3 a 5 hashtags: TikTok solo cuenta 5 desde mediados de 2025, y en el estudio de Buffer de 2026 (9.5M posts) el
// efecto fue chico con 1 y medible con 3 y con 5.
export const HASHTAGS_MIN = 3;
export const HASHTAGS_MAX = 5;
export const LUGARES = ['dicho', 'pantalla', 'descripcion'];

const AYUDA = `revisar-busqueda.mjs: revisa que tu video aparezca cuando alguien busca

Uso:
  node revisar-busqueda.mjs --ficha <busqueda.json> [--json]

busqueda.json:
  { "palabra_clave": "pastel de boda",
    "dicho": "Este pastel de boda se hundió…",          (la primera frase o el libreto)
    "pantalla": "¿Por qué se hunde un pastel de boda?",  (texto en pantalla)
    "descripcion": "Por qué se hunde un pastel de boda y cómo lo evito #pasteldeboda …",
    "hashtags": ["#pasteldeboda", "#reposteria"],        (opcional; también se leen de la descripción)
    "perfil": { "nombre_visible": "…", "bio": "…", "listas": ["…"] },   (opcional, se revisa una vez)
    "comparar": [ { "video": "…", "ventana_dias": 14, "terminos": [ { "termino": "…", "porcentaje": 12.5 } ] } ] }

Revisa: la palabra clave (todas sus palabras con contenido, en cualquier orden) en ${LUGARES.join(', ')} · de
${HASHTAGS_MIN} a ${HASHTAGS_MAX} hashtags sin repetir y al menos uno con la palabra clave · nombre visible, bio y listas del perfil
si los pasas · que «comparar» use ventanas del mismo largo (TikTok no explica cómo calcula el porcentaje: sirve para
comparar tus videos entre sí, no como volumen de búsqueda).

Salida: 0 = sin fallas (puede haber avisos) · 1 = con fallas · 2 = error de uso.`;

function salirUso(msg) {
  process.stderr.write(`Error: ${msg}\nPrueba con --help.\n`);
  process.exit(2);
}

const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'en', 'para', 'por', 'con', 'un', 'una', 'y', 'a', 'o', 'que', 'mi', 'tu']);
export const normalizar = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9ñ#\s]/g, ' ').replace(/\s+/g, ' ').trim();
const raiz = (p) => (p.length > 5 && p.endsWith('es') ? p.slice(0, -2) : p.length > 4 && p.endsWith('s') ? p.slice(0, -1) : p);
const claveDe = (k) => normalizar(k).replace(/#/g, ' ').split(' ').filter((w) => w && !VACIAS.has(w)).map(raiz);

/** ¿El texto trae todas las palabras con contenido de la palabra clave? Los hashtags juntos («#pasteldeboda») cuentan. */
export function contiene(texto, clave) {
  const k = claveDe(clave);
  if (!k.length) return false;
  const n = normalizar(texto);
  const sueltas = new Set(n.replace(/#/g, ' ').split(' ').filter(Boolean).map(raiz));
  if (k.every((w) => sueltas.has(w))) return true;
  const pegadas = (n.match(/#[a-z0-9ñ]+/g) || []).map((h) => h.slice(1));
  return pegadas.some((h) => k.every((w) => h.includes(w)));
}

export function hashtagsDe(ficha) {
  const lista = [];
  if (Array.isArray(ficha.hashtags)) for (const h of ficha.hashtags) lista.push(String(h));
  for (const m of String(ficha.descripcion ?? '').matchAll(/#[\p{L}\p{N}_]+/gu)) lista.push(m[0]);
  return lista.map((h) => h.trim()).filter(Boolean);
}

/** Revisa la ficha de búsqueda. Devuelve { ok, fallas, avisos, lugares, hashtags, comparacion }. */
export function revisar(ficha) {
  if (!ficha || typeof ficha !== 'object' || Array.isArray(ficha)) {
    return { ok: false, fallas: ['no es un objeto JSON con «palabra_clave»'], avisos: [], lugares: {}, hashtags: [] };
  }
  const fallas = [];
  const avisos = [];
  const clave = String(ficha.palabra_clave ?? '').trim();
  if (!clave) fallas.push('falta «palabra_clave»: la frase que alguien escribiría en el buscador');
  else if (!claveDe(clave).length) fallas.push(`«${clave}» no trae palabras con contenido`);
  else if (claveDe(clave).length > 5) avisos.push(`«${clave}» es larga: la gente busca con 2 a 4 palabras`);

  const lugares = {};
  for (const l of LUGARES) {
    const texto = String(ficha[l] ?? '');
    if (!texto.trim()) { lugares[l] = false; fallas.push(`falta «${l}»`); continue; }
    lugares[l] = clave ? contiene(texto, clave) : false;
    const donde = { dicho: 'no la dices en voz alta', pantalla: 'no sale en el texto en pantalla', descripcion: 'no está en la descripción' }[l];
    if (clave && !lugares[l]) fallas.push(`«${clave}»: ${donde}`);
  }

  // Hashtags.
  const crudos = hashtagsDe(ficha);
  const vistos = new Map();
  for (const h of crudos) {
    const k = normalizar(h.startsWith('#') ? h : `#${h}`);
    if (!/^#[a-z0-9ñ_]+$/.test(k)) { avisos.push(`«${h}» no es un hashtag válido (sin espacios ni signos)`); continue; }
    if (vistos.has(k)) continue;
    vistos.set(k, h.startsWith('#') ? h : `#${h}`);
  }
  const hashtags = [...vistos.values()];
  if (crudos.length > hashtags.length && hashtags.length) avisos.push('hay hashtags repetidos: cuentan una vez');
  if (hashtags.length > HASHTAGS_MAX) fallas.push(`${hashtags.length} hashtags: TikTok cuenta ${HASHTAGS_MAX}; quédate con los ${HASHTAGS_MAX} más relevantes`);
  else if (hashtags.length < HASHTAGS_MIN) avisos.push(`${hashtags.length} hashtags: el punto de partida es de ${HASHTAGS_MIN} a ${HASHTAGS_MAX} relevantes`);
  if (clave && hashtags.length && !hashtags.some((h) => contiene(h, clave) || claveDe(clave).some((w) => normalizar(h).includes(w)))) {
    avisos.push('ningún hashtag repite la palabra clave');
  }

  // Perfil (una vez).
  if (ficha.perfil !== undefined) {
    const p = ficha.perfil;
    if (!p || typeof p !== 'object') fallas.push('«perfil» tiene que ser un objeto con nombre_visible, bio y listas');
    else if (clave) {
      if (!contiene(p.nombre_visible, clave) && !claveDe(clave).some((w) => normalizar(p.nombre_visible).split(' ').map(raiz).includes(w))) {
        avisos.push('el nombre visible del perfil no trae ninguna palabra del tema (el usuario no basta)');
      }
      if (!claveDe(clave).some((w) => normalizar(p.bio).split(' ').map(raiz).includes(w))) avisos.push('la bio no menciona el tema con palabras que alguien buscaría');
      const listas = Array.isArray(p.listas) ? p.listas : [];
      if (!listas.length) avisos.push('no hay listas en el perfil: agrupar videos con un título buscable ayuda a que te encuentren');
      else if (!listas.some((x) => claveDe(clave).some((w) => normalizar(x).split(' ').map(raiz).includes(w)))) {
        avisos.push('ninguna lista del perfil tiene un título con palabras del tema');
      }
    }
  }

  // Comparar términos de búsqueda solo entre ventanas iguales.
  let comparacion = null;
  if (ficha.comparar !== undefined) {
    const c = Array.isArray(ficha.comparar) ? ficha.comparar : [];
    if (!c.length) fallas.push('«comparar» tiene que ser una lista de videos con «ventana_dias» y «terminos»');
    const ventanas = new Set(c.map((v) => v?.ventana_dias));
    if (c.some((v) => !(Number.isInteger(v?.ventana_dias) && v.ventana_dias > 0))) fallas.push('cada video de «comparar» necesita «ventana_dias» (entero)');
    else if (ventanas.size > 1) fallas.push(`ventanas distintas (${[...ventanas].join(', ')} días): compara siempre el mismo largo, por ejemplo los primeros 14 días`);
    else if (c.length) {
      const porTermino = {};
      for (const v of c) {
        for (const t of Array.isArray(v.terminos) ? v.terminos : []) {
          if (!t || !String(t.termino ?? '').trim() || !Number.isFinite(t.porcentaje)) continue;
          const k = normalizar(t.termino);
          (porTermino[k] ??= { termino: String(t.termino).trim(), videos: [] }).videos.push({ video: String(v.video ?? ''), porcentaje: t.porcentaje });
        }
      }
      comparacion = {
        ventana_dias: [...ventanas][0],
        nota: 'TikTok no explica cómo calcula el porcentaje: compáralo entre tus videos, no lo leas como cuánta gente lo busca',
        terminos: Object.values(porTermino).sort((a, b) => b.videos.length - a.videos.length || Math.max(...b.videos.map((x) => x.porcentaje)) - Math.max(...a.videos.map((x) => x.porcentaje))),
      };
    }
  }
  return { ok: !fallas.length, fallas, avisos, palabra_clave: clave, lugares, hashtags, comparacion };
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
    else if (a === '--ficha') o.ficha = valor();
    else salirUso(`no conozco la opción «${a}»`);
  }
  if (!o.ficha) salirUso('falta --ficha');
  const r = revisar(leerJson(o.ficha));
  if (o.json) process.stdout.write(JSON.stringify(r, null, 2) + '\n');
  else {
    const si = (b) => (b ? 'sí' : 'no');
    const l = [`Palabra clave: «${r.palabra_clave ?? ''}» · dicha: ${si(r.lugares?.dicho)} · en pantalla: ${si(r.lugares?.pantalla)} · en descripción: ${si(r.lugares?.descripcion)}`];
    l.push(`Hashtags (${r.hashtags.length}): ${r.hashtags.join(' ') || 'ninguno'}`);
    if (r.comparacion) {
      l.push(`Términos (ventana de ${r.comparacion.ventana_dias} días; ${r.comparacion.nota}):`);
      for (const t of r.comparacion.terminos.slice(0, 10)) l.push(`  ${t.termino} · ${t.videos.map((v) => `${v.video} ${v.porcentaje}%`).join(' · ')}`);
    }
    l.push(r.ok ? 'Sin fallas.' : `Fallas (${r.fallas.length}):`);
    for (const f of r.fallas) l.push(`  - ${f}`);
    if (r.avisos.length) l.push(`Avisos (${r.avisos.length}):`);
    for (const a of r.avisos) l.push(`  · ${a}`);
    process.stdout.write(l.join('\n') + '\n');
  }
  process.exit(r.ok ? 0 : 1);
}
