#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// ordenar-comentarios.mjs: preclasifica comentarios y mensajes de TikTok con un léxico propio en español: pregunta,
// interés de compra, crítica, aplauso y ruido. Marca aparte a quien parece menor de edad y los mensajes con datos
// personales (y los oculta en la salida). Cuenta cada montón y devuelve las preguntas más repetidas como ideas de
// video. Lo que no reconoce queda «sin clasificar» para que Claude lo lea. Solo librería estándar, sin red.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

// Ideas de video que se devuelven: cinco caben en el banco de temas de una semana sin inflarlo.
export const MAX_IDEAS = 5;
// Palabras con menos de 4 letras no sirven para agrupar preguntas («qué», «hay», «los»).
const MIN_LETRAS = 4;
export const MONTONES = ['compra', 'pregunta', 'critica', 'aplauso', 'ruido'];

const sinTildes = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Léxico propio, en minúsculas y sin tildes. El orden de revisión importa: ruido evidente, compra, crítica,
// pregunta con «?», aplauso y al final pregunta sin signo.
const SPAM = /(https?:\/\/|www\.|\bsigueme\b|\bsiganme\b|follow\s*me|check\s*my|\bgana\s+dinero\b|\binvierte\b|\bcripto\b|\bpromo\s+gratis\b|\bf4f\b|\bl4l\b)/;
const COMPRA = /(\bprecio\b|\bcuanto\s+(cuesta|sale|cobras|vale|es)\b|\bcosto\b|\bdonde\s+(lo\s+|la\s+|los\s+)?(compro|consigo|venden|vendes)\b|\bhacen\s+envios?\b|\benvias?\b|\benvios?\b|\ba\s+domicilio\b|\bpasa(me)?\s+(el\s+)?(link|enlace)\b|\blo\s+quiero\b|\bla\s+quiero\b|\bme\s+interesa\b|\binfo\b|\binformes\b|\bcatalogo\b|\bpedido\b|\bapartar\b|\bdisponible\b|\btallas?\b|\bmayoreo\b|\bventa\b)/;
const CRITICA = /(\bmentira\b|\bfalso\b|\bno\s+sirve\b|\bno\s+funciona\b|\bpesimo\b|\bmalisimo\b|\bhorrible\b|\bestafa\b|\bfraude\b|\bque\s+asco\b|\bclickbait\b|\baburrido\b|\beso\s+no\s+es\s+asi\b|\bno\s+estoy\s+de\s+acuerdo\b|\bte\s+equivocas\b|\bno\s+sabes\b|\bpura\s+basura\b|\bmal\s+hecho\b)/;
const INICIO_PREGUNTA = /^(como|que|por\s*que|cual|cuales|cuando|donde|quien|se\s+puede|sirve|funciona|tienes|hay|puedo|me\s+recomiendas|recomiendas|alguien\s+sabe)\b/;
const APLAUSO = /(\bgracias\b|\bme\s+encanta\b|\bme\s+encanto\b|\bgenial\b|\bexcelente\b|\bbuenisimo\b|\bincreible\b|\bque\s+(?:bonito|bonita|bien|padre|lindo|linda|chulo|chula|bello|bella)\b|\bhermoso\b|\bte\s+amo\b|\blo\s+amo\b|\bcrack\b|\bbravo\b|\blo\s+maximo\b|\bfelicidades\b|\bsuper\b|\bque\s+rico\b|\bmuy\s+bien\b|\bme\s+sirvio\b|\bbuen\s+video\b|\bbuen\s+contenido\b|\btop\b)/;
const MENOR = /(\btengo\s+(?:[5-9]|1[0-5])\s*(?:anos|anitos)\b|\bsoy\s+menor\b|\bmi\s+(?:mama|papa|mami|papi)\s+no\s+me\s+deja\b|\ben\s+(?:la\s+)?(?:primaria|secundaria)\b|\bvoy\s+en\s+(?:\d|primero|segundo|tercero)\s+de\s+(?:primaria|secundaria)\b)/;
const CORREO = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const TELEFONO = /(?:\+?\d[\d\s().-]{7,}\d)/g;
const OTRO_DATO = /(\bmi\s+direccion\b|\bvivo\s+en\s+la\s+calle\b|\bcurp\b|\bnumero\s+de\s+(?:tarjeta|cuenta)\b|\bclabe\b)/;

const STOP = new Set(['para', 'como', 'esto', 'esta', 'este', 'estas', 'estos', 'tiene', 'tienes', 'puedo', 'puede', 'pueden',
  'hacer', 'cual', 'cuales', 'cuando', 'donde', 'porque', 'quien', 'sirve', 'funciona', 'algo', 'alguien', 'sabe', 'tambien',
  'pero', 'solo', 'cada', 'otro', 'otra', 'mucho', 'mucha', 'todo', 'toda', 'todos', 'video', 'videos', 'gracias', 'hola',
  'favor', 'mejor', 'sera', 'seria', 'hace', 'haces', 'entonces', 'aqui', 'bien', 'recomiendas', 'recomienda', 'sobre',
  'desde', 'hasta', 'entre', 'tengo', 'quiero', 'saber', 'decir', 'dices', 'eres', 'estoy', 'cuanto', 'cuanta',
  'cuantos', 'cuantas', 'hago', 'haria', 'evito', 'evitas', 'evitar', 'usas', 'usar', 'usan', 'uses', 'usaste']);

/** Oculta correos, teléfonos y números largos antes de mostrar un texto. */
export function ocultarDatos(t) {
  return String(t ?? '').replace(CORREO, '[dato oculto]').replace(TELEFONO, (m) => (m.replace(/\D/g, '').length >= 8 ? '[dato oculto]' : m));
}

export function marcas(texto) {
  const n = sinTildes(texto);
  const out = [];
  if (MENOR.test(n)) out.push('posible_menor');
  const tel = (String(texto).match(TELEFONO) || []).some((m) => m.replace(/\D/g, '').length >= 8);
  if (CORREO.test(String(texto)) || tel || OTRO_DATO.test(n)) out.push('datos_personales');
  CORREO.lastIndex = 0;
  return out;
}

/** Montón por léxico, o null si no lo reconoce. */
export function clasificar(texto) {
  const crudo = String(texto ?? '').trim();
  const n = sinTildes(crudo);
  const letras = n.replace(/[^a-zñ]/g, '');
  if (letras.length < 3) return 'ruido';
  if (/^(primero|first|primer|1ro|1ero)\b/.test(n) || /(.)\1{5,}/.test(letras)) return 'ruido';
  // Risa sola («jajaja», «jsjs», «xd»): no pide respuesta.
  if (/^(?:j[aeiou]|[aeiou]j|ha|he|js|sj|xd|lol)+[jh]?$/.test(letras)) return 'ruido';
  if (SPAM.test(n)) return 'ruido';
  if (COMPRA.test(n)) return 'compra';
  if (CRITICA.test(n)) return 'critica';
  if (/[?¿]/.test(crudo)) return 'pregunta';
  // Sin signo de pregunta, «qué bonito», «qué rico» o «cómo me encanta» son exclamaciones: el aplauso va antes y un
  // «!» le quita a «qué» o «cómo» el sentido de pregunta.
  if (APLAUSO.test(n)) return 'aplauso';
  if (INICIO_PREGUNTA.test(n) && !/[!¡]/.test(crudo)) return 'pregunta';
  return null;
}

/** Lee comentarios: líneas «@usuario: texto», CSV con columnas usuario y texto, o JSON (lista o { comments | data | messages }). */
export function leerComentarios(texto, ext) {
  const t = String(texto ?? '').replace(/^﻿/, '');
  if (ext === 'json' || /^\s*[[{]/.test(t)) {
    let d;
    try { d = JSON.parse(t); } catch { throw Object.assign(new Error('el archivo parece JSON pero no se puede leer'), { codigo: 1 }); }
    const lista = Array.isArray(d) ? d : d && typeof d === 'object' ? (d.comments ?? d.data ?? d.messages ?? d.items ?? null) : null;
    if (!Array.isArray(lista)) throw Object.assign(new Error('no es un objeto JSON con una lista de comentarios («comments», «data» o «messages»)'), { codigo: 1 });
    return lista.filter((x) => x && typeof x === 'object').map((x, i) => ({
      id: String(x.id ?? x.commentId ?? x.messageId ?? i + 1),
      usuario: String(x.usuario ?? x.username ?? x.author?.username ?? x.author?.name ?? x.from?.username ?? x.author ?? 'sin usuario'),
      texto: String(x.texto ?? x.text ?? x.message ?? x.content ?? x.body ?? ''),
    })).filter((c) => c.texto.trim());
  }
  const lineas = t.split(/\r?\n/).filter((l) => l.trim());
  const enc = (lineas[0] ?? '').toLowerCase();
  if (/(usuario|user|username|autor|author)/.test(enc) && /(texto|text|comentario|comment|mensaje|message)/.test(enc) && /[,;\t]/.test(enc)) {
    const sep = [',', ';', '\t'].sort((a, b) => enc.split(b).length - enc.split(a).length)[0];
    const cols = enc.split(sep).map((c) => c.trim().replace(/^"|"$/g, ''));
    const iu = cols.findIndex((c) => /(usuario|user|username|autor|author)/.test(c));
    const it = cols.findIndex((c) => /(texto|text|comentario|comment|mensaje|message)/.test(c));
    return lineas.slice(1).map((l, i) => {
      const campos = partirLinea(l, sep);
      // Si el texto es la última columna, una coma sin comillas dentro del comentario no lo corta.
      const texto = it === cols.length - 1 ? campos.slice(it).join(sep === ',' ? ', ' : sep) : campos[it] ?? '';
      return { id: String(i + 1), usuario: campos[iu] ?? 'sin usuario', texto: texto.trim() };
    }).filter((c) => c.texto);
  }
  return lineas.map((l, i) => {
    const m = l.match(/^\s*@?([\w.]{1,30})\s*[:\-–]\s*(.+)$/);
    return m ? { id: String(i + 1), usuario: `@${m[1]}`, texto: m[2].trim() } : { id: String(i + 1), usuario: 'sin usuario', texto: l.trim() };
  });
}

function partirLinea(l, sep) {
  const out = [];
  let c = '';
  let q = false;
  for (let i = 0; i < l.length; i++) {
    const ch = l[i];
    if (ch === '"') { if (q && l[i + 1] === '"') { c += '"'; i++; } else q = !q; }
    else if (ch === sep && !q) { out.push(c.trim()); c = ''; }
    else c += ch;
  }
  out.push(c.trim());
  return out;
}

function palabras(texto) {
  return sinTildes(ocultarDatos(texto)).replace(/[^a-zñ\s]/g, ' ').split(/\s+/).filter((w) => w.length >= MIN_LETRAS && !STOP.has(w));
}

/** Agrupa preguntas por sus dos palabras con más peso en todo el lote y devuelve las más repetidas. */
export function ideas(preguntas) {
  const frec = new Map();
  for (const p of preguntas) for (const w of new Set(palabras(p.texto))) frec.set(w, (frec.get(w) ?? 0) + 1);
  const grupos = new Map();
  for (const p of preguntas) {
    const ws = [...new Set(palabras(p.texto))].sort((a, b) => (frec.get(b) - frec.get(a)) || a.localeCompare(b));
    if (!ws.length) continue;
    const clave = ws.slice(0, frec.get(ws[1]) > 1 ? 2 : 1).sort().join(' + ');
    if (!grupos.has(clave)) grupos.set(clave, { tema: clave, veces: 0, ejemplos: [], orden: grupos.size });
    const g = grupos.get(clave);
    g.veces++;
    if (g.ejemplos.length < 3) g.ejemplos.push(ocultarDatos(p.texto));
  }
  return [...grupos.values()].sort((a, b) => b.veces - a.veces || a.orden - b.orden).slice(0, MAX_IDEAS).map(({ orden, ...g }) => g);
}

export function ordenar(comentarios, etiquetas = {}) {
  const conteos = Object.fromEntries([...MONTONES, 'sin_clasificar'].map((m) => [m, 0]));
  const alertas = { posible_menor: [], datos_personales: [] };
  const lista = comentarios.map((c) => {
    let monton = clasificar(c.texto);
    let origen = monton ? 'lexico' : null;
    const et = etiquetas[c.id];
    if (et !== undefined) {
      if (!MONTONES.includes(et)) throw Object.assign(new Error(`la etiqueta de ${c.id} («${et}») no es un montón válido (${MONTONES.join(', ')})`), { codigo: 1 });
      monton = et; origen = 'etiqueta';
    }
    const ms = marcas(c.texto);
    for (const m of ms) alertas[m].push(c.id);
    conteos[monton ?? 'sin_clasificar']++;
    return { id: c.id, usuario: c.usuario, texto: ocultarDatos(c.texto), monton: monton ?? null, origen, marcas: ms };
  });
  return {
    total: lista.length,
    conteos,
    comentarios: lista,
    sin_clasificar: lista.filter((c) => !c.monton).map((c) => c.id),
    alertas,
    ideas: ideas(comentarios.filter((c, i) => lista[i].monton === 'pregunta')),
  };
}

const AYUDA = `ordenar-comentarios.mjs: ordena comentarios y mensajes de TikTok en montones

Uso:
  node ordenar-comentarios.mjs --archivo <entrada.txt|.csv|.json> [--etiquetas etiquetas.json] [--json]

Entrada: líneas «@usuario: texto», un CSV con columnas usuario y texto, o el JSON que trajo Claude del conector
(lista o { comments | data | messages }).
Montones: ${MONTONES.join(', ')}. Lo que el léxico no reconoce queda en «sin_clasificar».
Marcas aparte: posible_menor y datos_personales (correos, teléfonos y números largos salen ocultos).
Ideas: las ${MAX_IDEAS} preguntas más repetidas, agrupadas por palabras en común, para el banco de temas.
--etiquetas: { "<id>": "<montón>" } con lo que clasificó Claude; manda sobre el léxico.

Salida: 0 = ok · 1 = no hay comentarios o el archivo no sirve · 2 = error de uso.`;

function main(argv) {
  const a = { json: false };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x === '--help' || x === '-h') { process.stdout.write(AYUDA + '\n'); return 0; }
    if (x === '--json') { a.json = true; continue; }
    if (x === '--archivo' || x === '--etiquetas') {
      const v = argv[++i];
      if (!v || v.startsWith('--')) return uso(`${x} necesita un valor`);
      a[x.slice(2)] = v;
      continue;
    }
    return uso(`opción desconocida: ${x}`);
  }
  if (!a.archivo) return uso('falta --archivo');
  if (!fs.existsSync(a.archivo)) return uso(`no existe ${a.archivo}`);
  try {
    const ext = (a.archivo.match(/\.([a-z]+)$/i) || [])[1]?.toLowerCase();
    const comentarios = leerComentarios(fs.readFileSync(a.archivo, 'utf8'), ext);
    if (!comentarios.length) throw Object.assign(new Error('no encontré ningún comentario con texto'), { codigo: 1 });
    let etiquetas = {};
    if (a.etiquetas) {
      if (!fs.existsSync(a.etiquetas)) return uso(`no existe ${a.etiquetas}`);
      try { etiquetas = JSON.parse(fs.readFileSync(a.etiquetas, 'utf8')); } catch { throw Object.assign(new Error('las etiquetas no son un JSON válido'), { codigo: 1 }); }
      if (!etiquetas || typeof etiquetas !== 'object' || Array.isArray(etiquetas)) throw Object.assign(new Error('las etiquetas no son un objeto JSON { "id": "montón" }'), { codigo: 1 });
    }
    const r = ordenar(comentarios, etiquetas);
    if (a.json) process.stdout.write(JSON.stringify(r, null, 2) + '\n');
    else {
      const l = [`Comentarios: ${r.total}`, ...Object.entries(r.conteos).map(([k, v]) => `  ${k}: ${v}`)];
      if (r.alertas.posible_menor.length) l.push(`Posible menor (no ofertas, no datos, no DMs): ${r.alertas.posible_menor.join(', ')}`);
      if (r.alertas.datos_personales.length) l.push(`Traen datos personales (no los copies a memoria): ${r.alertas.datos_personales.join(', ')}`);
      for (const i of r.ideas) l.push(`Idea (${i.veces}×): ${i.tema} · «${i.ejemplos[0]}»`);
      process.stdout.write(l.join('\n') + '\n');
    }
    return 0;
  } catch (e) {
    if (e.codigo === undefined) throw e;
    process.stderr.write(`No pasa: ${e.message}\n`);
    return e.codigo;
  }
}

function uso(msg) {
  process.stderr.write(`Error: ${msg}\nPrueba con --help.\n`);
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) process.exitCode = main(process.argv.slice(2));
