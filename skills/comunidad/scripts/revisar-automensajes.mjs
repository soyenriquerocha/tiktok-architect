#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// revisar-automensajes.mjs: revisa los mensajes automáticos nativos de TikTok (cuentas de negocio) antes de que la
// persona los pegue en Business suite > Message center. Topes oficiales del centro de ayuda de TikTok (mayo de
// 2026): bienvenida de 250 caracteres; palabra clave de 40 con respuesta de hasta 500; pregunta sugerida de 80 con
// respuesta de 200. Cada palabra clave tiene que ser única y ningún mensaje pide datos personales ni manda a otra
// app. No configura nada: solo revisa el texto. Solo librería estándar, sin red.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const TOPES = {
  bienvenida: 250,
  palabra: 40,
  respuesta_palabra: 500,
  pregunta: 80,
  respuesta_pregunta: 200,
};

const sinTildes = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
// Caracteres como los cuenta una persona: un emoji o una letra con tilde es uno.
export const largo = (s) => [...String(s ?? '').normalize('NFC')].length;

// Pedir datos por mensaje automático expone a quien escribe (y puede ser menor de 16). Léxico propio.
const PIDE_DATOS = /(\btu\s+(?:correo|email|e-mail|mail|telefono|celular|numero|whats(?:app)?|direccion|domicilio|curp|ine|rfc|tarjeta|contrasena|clave|fecha\s+de\s+nacimiento)\b|\b(?:mandame|enviame|pasame|dame|comparteme|escribe)\s+(?:tu|tus)\s+(?:datos|correo|numero|telefono|direccion)\b|\bdatos\s+(?:personales|bancarios|de\s+tu\s+tarjeta)\b)/;
// Mandar a otra app de mensajería o red saca la conversación de TikTok: va contra lo que piden sus guías para menores
// y no se puede moderar. Léxico propio.
const OTRA_APP = /(\bwhats\s*app\b|\bwhatsapp\b|\bwa\.me\b|\btelegram\b|\bt\.me\b|\bmessenger\b|\binstagram\b|\binbox\s+de\s+ig\b|\bsnapchat\b|\bsignal\b|\bdiscord\b|\bescribeme\s+al\s+\d|\bmarcame\b|\bllamame\b)/;
const ENLACE = /(https?:\/\/|www\.)/;

function revisarTexto(texto, tope, que, problemas, avisos) {
  const t = typeof texto === 'string' ? texto : '';
  const n = largo(t);
  if (!t.trim()) problemas.push(`${que}: está vacío`);
  else if (n > tope) problemas.push(`${que}: ${n} caracteres, el tope es ${tope} (sobran ${n - tope})`);
  if (/\[FALTA/i.test(t)) problemas.push(`${que}: todavía trae un [FALTA: …]`);
  const s = sinTildes(t);
  if (PIDE_DATOS.test(s)) problemas.push(`${que}: pide datos personales; por mensaje automático no se piden`);
  if (OTRA_APP.test(s)) problemas.push(`${que}: manda a otra app; la conversación se queda en TikTok`);
  else if (ENLACE.test(s)) avisos.push(`${que}: trae un enlace; revisa que sea tu propia página y no otra app`);
  return n;
}

/** Revisa el archivo de automensajes. a: { bienvenida, palabras_clave: [{ palabra, respuesta }], preguntas: [{ pregunta, respuesta }] }. */
export function revisar(a) {
  if (!a || typeof a !== 'object' || Array.isArray(a)) throw Object.assign(new Error('no es un objeto JSON con «bienvenida», «palabras_clave» o «preguntas»'), { codigo: 1 });
  const problemas = [];
  const avisos = [];
  const piezas = [];
  if (a.bienvenida !== undefined) {
    const n = revisarTexto(a.bienvenida, TOPES.bienvenida, 'bienvenida', problemas, avisos);
    piezas.push({ que: 'bienvenida', largo: n, tope: TOPES.bienvenida });
  }
  const vistas = new Map();
  if (a.palabras_clave !== undefined && !Array.isArray(a.palabras_clave)) problemas.push('«palabras_clave» tiene que ser una lista');
  (Array.isArray(a.palabras_clave) ? a.palabras_clave : []).forEach((p, i) => {
    const etiqueta = `palabra clave ${i + 1}${p?.palabra ? ` («${p.palabra}»)` : ''}`;
    if (!p || typeof p !== 'object') { problemas.push(`${etiqueta}: no es un objeto { palabra, respuesta }`); return; }
    const np = revisarTexto(p.palabra, TOPES.palabra, `${etiqueta}, palabra`, problemas, avisos);
    const nr = revisarTexto(p.respuesta, TOPES.respuesta_palabra, `${etiqueta}, respuesta`, problemas, avisos);
    const clave = sinTildes(p.palabra).replace(/\s+/g, ' ');
    if (clave) {
      if (vistas.has(clave)) problemas.push(`${etiqueta}: repite la palabra de la ${vistas.get(clave)}; cada palabra clave tiene que ser única`);
      else vistas.set(clave, `palabra clave ${i + 1}`);
    }
    piezas.push({ que: etiqueta, largo_palabra: np, tope_palabra: TOPES.palabra, largo_respuesta: nr, tope_respuesta: TOPES.respuesta_palabra });
  });
  if (a.preguntas !== undefined && !Array.isArray(a.preguntas)) problemas.push('«preguntas» tiene que ser una lista');
  (Array.isArray(a.preguntas) ? a.preguntas : []).forEach((p, i) => {
    const etiqueta = `pregunta ${i + 1}`;
    if (!p || typeof p !== 'object') { problemas.push(`${etiqueta}: no es un objeto { pregunta, respuesta }`); return; }
    const np = revisarTexto(p.pregunta, TOPES.pregunta, `${etiqueta}, texto`, problemas, avisos);
    const nr = revisarTexto(p.respuesta, TOPES.respuesta_pregunta, `${etiqueta}, respuesta`, problemas, avisos);
    piezas.push({ que: etiqueta, largo_pregunta: np, tope_pregunta: TOPES.pregunta, largo_respuesta: nr, tope_respuesta: TOPES.respuesta_pregunta });
  });
  if (!piezas.length) problemas.push('no hay ningún mensaje que revisar');
  avisos.push('cada mensaje pasa por la moderación de TikTok de 1 a 5 días hábiles, no se edita mientras está en revisión y cualquier cambio vuelve a revisión');
  avisos.push('solo lo tienen cuentas comerciales verificadas o con acceso avanzado, y hay que permitir mensajes de todos en Configuración y privacidad');
  avisos.push('la palabra clave responde cuando el mensaje coincide exacto con ella: elige palabras cortas que la gente escriba tal cual');
  return { pasa: problemas.length === 0, problemas, avisos, piezas };
}

const AYUDA = `revisar-automensajes.mjs: revisa tus mensajes automáticos de TikTok antes de pegarlos

Uso:
  node revisar-automensajes.mjs --archivo <automensajes.json> [--json]

automensajes.json:
  { "bienvenida": "texto",
    "palabras_clave": [ { "palabra": "precio", "respuesta": "texto" } ],
    "preguntas": [ { "pregunta": "¿Hacen envíos?", "respuesta": "texto" } ] }

Topes oficiales: bienvenida ${TOPES.bienvenida} · palabra clave ${TOPES.palabra} con respuesta de ${TOPES.respuesta_palabra} · pregunta ${TOPES.pregunta} con
respuesta de ${TOPES.respuesta_pregunta} (caracteres; un emoji cuenta uno).
Además: palabras clave únicas, ningún mensaje pide datos personales ni manda a otra app (WhatsApp, Telegram…).

Salida: 0 = pasa · 1 = algo no cabe o no se permite · 2 = error de uso.`;

function main(argv) {
  const a = { json: false };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x === '--help' || x === '-h') { process.stdout.write(AYUDA + '\n'); return 0; }
    if (x === '--json') { a.json = true; continue; }
    if (x === '--archivo') {
      const v = argv[++i];
      if (!v || v.startsWith('--')) return uso('--archivo necesita un valor');
      a.archivo = v;
      continue;
    }
    return uso(`opción desconocida: ${x}`);
  }
  if (!a.archivo) return uso('falta --archivo');
  if (!fs.existsSync(a.archivo)) return uso(`no existe ${a.archivo}`);
  let dato;
  try { dato = JSON.parse(fs.readFileSync(a.archivo, 'utf8')); } catch {
    process.stderr.write('No pasa: el archivo no es un JSON válido\n');
    return 1;
  }
  let r;
  try { r = revisar(dato); } catch (e) {
    if (e.codigo === undefined) throw e;
    process.stderr.write(`No pasa: ${e.message}\n`);
    return 1;
  }
  if (a.json) process.stdout.write(JSON.stringify(r, null, 2) + '\n');
  else {
    const l = [r.pasa ? 'Pasa: todo cabe y nada pide datos ni manda a otra app.' : 'No pasa:'];
    for (const p of r.problemas) l.push(`  - ${p}`);
    for (const x of r.avisos) l.push(`Aviso: ${x}`);
    process.stdout.write(l.join('\n') + '\n');
  }
  return r.pasa ? 0 : 1;
}

function uso(msg) {
  process.stderr.write(`Error: ${msg}\nPrueba con --help.\n`);
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) process.exitCode = main(process.argv.slice(2));
