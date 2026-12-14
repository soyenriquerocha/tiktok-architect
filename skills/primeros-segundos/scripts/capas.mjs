#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// capas.mjs: revisa las aperturas de un video de TikTok. Cada apertura tiene tres capas (lo que se ve, el texto en
// pantalla y la primera frase); el script cuenta palabras, busca la palabra clave, detecta saludos y revisa que haya
// familias distintas. Ordena borradores entre sí: no predice vistas. Solo librería estándar, sin red.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const FAMILIAS = ['duda', 'urgencia', 'directa', 'emocional'];
// Texto en pantalla de 9 palabras o menos: punto de partida propio, pensado para leerse de un vistazo en un celular
// mientras la persona todavía decide si se queda.
export const TEXTO_MAX = 9;
// Primera frase de 10 palabras o menos: punto de partida propio, unos 4 segundos a 160 palabras por minuto.
export const FRASE_MAX = 10;
// Al menos 2 familias distintas entre las aperturas: si todas son de la misma, no estás comparando nada.
export const FAMILIAS_MIN = 2;
// Cuántas aperturas se piden por video.
export const APERTURAS = 4;
// Puntos de cada revisión (suman 10). Solo sirven para ordenar tus borradores entre sí.
const PUNTOS = { capas: 3, texto: 2, frase: 2, palabra: 2, saludo: 1 };

// Arranques que gastan los primeros segundos en presentarse. Lista propia.
const SALUDO = /^(?:hola|holi|hey|que tal|buen(?:os|as)? (?:dias|tardes|noches)|bienvenid[oa]s?)\b|\ben este video\b|\bhoy (?:les|te) (?:voy a|traigo)\b|\bno olvides seguirme\b/;
// Señales de que una apertura de la familia «duda» de verdad abre una pregunta o un hueco. Lista propia.
const SENAL_DUDA = /[?¿]|\b(?:por que|como|cual|nadie|secreto|error|nunca|casi nadie|lo que no)\b/;

const AYUDA = `capas.mjs: revisa las aperturas (primeros segundos) de un video

Uso:
  node capas.mjs --aperturas <aperturas.json> [--palabra-clave "<palabra>"] [--json]

aperturas.json (o solo la lista):
  { "palabra_clave": "pastel de boda",
    "aperturas": [ { "familia": "duda", "visual": "Abro una caja vacía frente a cámara",
                     "texto": "¿Por qué tu pastel de boda se hunde?", "frase": "Este pastel de boda se hundió en la entrega." } ] }

Revisa en cada apertura: las tres capas escritas (visual, texto, frase) · texto en pantalla de ${TEXTO_MAX} palabras o
menos · primera frase de ${FRASE_MAX} palabras o menos · palabra clave dicha o escrita · sin saludo ni «en este video».
En el conjunto: familias de ${FAMILIAS.join(', ')}, al menos ${FAMILIAS_MIN} distintas, y ${APERTURAS} aperturas.
El puntaje (0 a 10) ordena tus borradores entre sí; no predice vistas. Lo que gana lo decide tu cuenta.

Salida: 0 = al menos una apertura lista y familias suficientes · 1 = no pasa · 2 = error de uso.`;

function salirUso(msg) {
  process.stderr.write(`Error: ${msg}\nPrueba con --help.\n`);
  process.exit(2);
}

export const normalizar = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9ñ?¿\s]/g, ' ').replace(/\s+/g, ' ').trim();
export const contarPalabras = (s) => (String(s ?? '').match(/[\p{L}\p{N}]+/gu) || []).length;
const raiz = (p) => (p.length > 5 && p.endsWith('es') ? p.slice(0, -2) : p.length > 4 && p.endsWith('s') ? p.slice(0, -1) : p);
const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'en', 'para', 'por', 'con', 'un', 'una', 'y', 'a']);

/** ¿El texto contiene la palabra clave? Basta con que estén todas sus palabras con contenido, en cualquier orden. */
export function contiene(texto, clave) {
  const t = new Set(normalizar(texto).replace(/[?¿]/g, ' ').split(' ').filter(Boolean).map(raiz));
  const k = normalizar(clave).replace(/[?¿]/g, ' ').split(' ').filter((w) => w && !VACIAS.has(w)).map(raiz);
  return k.length > 0 && k.every((w) => t.has(w));
}

/** Revisa las aperturas. Devuelve { ok, fallas, avisos, aperturas (ordenadas), mejor }. */
export function revisar(datos, palabraClave = null) {
  const lista = Array.isArray(datos) ? datos : Array.isArray(datos?.aperturas) ? datos.aperturas : null;
  if (!lista) return { ok: false, fallas: ['no es una lista de aperturas ni un objeto con «aperturas»'], avisos: [], aperturas: [], mejor: null };
  const clave = palabraClave ?? (datos && !Array.isArray(datos) ? datos.palabra_clave : null) ?? null;
  const fallas = [];
  const avisos = [];
  if (!lista.length) fallas.push('no hay aperturas');
  else if (lista.length !== APERTURAS) avisos.push(`hay ${lista.length} aperturas; el punto de partida es ${APERTURAS}`);
  if (!clave || !String(clave).trim()) avisos.push('sin palabra clave no reviso si se dice o se escribe (pásala con --palabra-clave)');

  const revisadas = lista.map((a, i) => {
    const r = { n: i + 1, familia: a?.familia ?? null, fallas: [], avisos: [], puntaje: 0 };
    if (!a || typeof a !== 'object') { r.fallas.push('no es un objeto'); return r; }
    r.visual = String(a.visual ?? '');
    r.texto = String(a.texto ?? '');
    r.frase = String(a.frase ?? '');
    if (!FAMILIAS.includes(a.familia)) r.fallas.push(`familia «${a.familia}» desconocida; usa ${FAMILIAS.join(', ')}`);
    const faltan = ['visual', 'texto', 'frase'].filter((k) => !r[k].trim());
    if (faltan.length) r.fallas.push(`le falta la capa: ${faltan.join(', ')}`);
    r.puntaje += PUNTOS.capas * ((3 - faltan.length) / 3);
    r.palabras_texto = contarPalabras(r.texto);
    r.palabras_frase = contarPalabras(r.frase);
    if (r.palabras_texto > TEXTO_MAX) r.fallas.push(`texto en pantalla de ${r.palabras_texto} palabras (máximo ${TEXTO_MAX}): no se alcanza a leer`);
    else if (r.texto.trim()) r.puntaje += PUNTOS.texto;
    if (r.palabras_frase > FRASE_MAX) r.fallas.push(`primera frase de ${r.palabras_frase} palabras (máximo ${FRASE_MAX}): tarda demasiado en llegar al punto`);
    else if (r.frase.trim()) r.puntaje += PUNTOS.frase;
    if (clave && String(clave).trim()) {
      r.palabra_clave = contiene(r.texto, clave) || contiene(r.frase, clave);
      if (r.palabra_clave) r.puntaje += PUNTOS.palabra;
      else r.fallas.push(`no dice ni escribe «${clave}»: sin eso, la búsqueda no sabe de qué trata`);
    }
    const saluda = SALUDO.test(normalizar(r.frase)) || SALUDO.test(normalizar(r.texto));
    if (saluda) r.fallas.push('arranca con saludo o «en este video»: los primeros segundos van directo al punto');
    else r.puntaje += PUNTOS.saludo;
    if (a.familia === 'duda' && !SENAL_DUDA.test(normalizar(`${r.texto} ${r.frase}`))) {
      r.avisos.push('es de la familia «duda» pero no se nota la pregunta o el hueco');
    }
    r.puntaje = Math.round(r.puntaje * 10) / 10;
    r.lista = r.fallas.length === 0;
    return r;
  });

  const familias = new Set(revisadas.map((r) => r.familia).filter((f) => FAMILIAS.includes(f)));
  if (lista.length && familias.size < FAMILIAS_MIN) fallas.push(`solo hay ${familias.size} familia distinta; usa al menos ${FAMILIAS_MIN} (${FAMILIAS.join(', ')})`);
  const textos = revisadas.map((r) => normalizar(r.frase)).filter(Boolean);
  if (new Set(textos).size < textos.length) avisos.push('hay dos aperturas con la misma primera frase');
  const ordenadas = [...revisadas].sort((a, b) => Number(b.lista) - Number(a.lista) || b.puntaje - a.puntaje || a.n - b.n);
  const mejor = ordenadas.find((r) => r.lista) ?? null;
  if (lista.length && !mejor) fallas.push('ninguna apertura queda lista: arregla las fallas de la mejor y vuelve a correr');
  return { ok: !fallas.length && !!mejor, fallas, avisos, palabra_clave: clave, aperturas: ordenadas, mejor: mejor ? mejor.n : null };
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
    else if (a === '--aperturas') o.aperturas = valor();
    else if (a === '--palabra-clave') o.clave = valor();
    else salirUso(`no conozco la opción «${a}»`);
  }
  if (!o.aperturas) salirUso('falta --aperturas');
  const r = revisar(leerJson(o.aperturas), o.clave ?? null);
  if (o.json) process.stdout.write(JSON.stringify(r, null, 2) + '\n');
  else {
    const l = [`Aperturas: ${r.aperturas.length}${r.mejor ? ` · la mejor es la ${r.mejor}` : ''}`];
    for (const x of r.aperturas) {
      l.push(`  ${x.n}. [${x.familia ?? '¿?'}] ${x.puntaje}/10 ${x.lista ? 'lista' : 'con fallas'} · ${x.frase ?? ''}`);
      for (const f of x.fallas) l.push(`     - ${f}`);
      for (const v of x.avisos) l.push(`     · ${v}`);
    }
    for (const f of r.fallas) l.push(`Falla: ${f}`);
    for (const v of r.avisos) l.push(`Aviso: ${v}`);
    process.stdout.write(l.join('\n') + '\n');
  }
  process.exit(r.ok ? 0 : 1);
}
