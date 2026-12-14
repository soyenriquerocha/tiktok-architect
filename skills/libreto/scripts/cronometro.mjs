#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// cronometro.mjs: mide un libreto de TikTok por tramos. Calcula los segundos de cada tramo con un ritmo de habla
// ajustable, marca los huecos de más de 4 s sin cambio en pantalla, revisa que el resultado llegue en el primer cuarto
// del video, que haya un solo cierre y avisa cuando el video cruza o roza el minuto. Solo librería estándar, sin red.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

// 160 palabras por minuto: punto de partida propio para alguien que habla a cámara sin prisa. Cámbialo con --ppm
// cuando la bitácora tenga tus tiempos reales (palabras del libreto entre segundos del video publicado).
export const PPM = 160;
// Más de 4 s seguidos sin que cambie algo en pantalla (corte, zoom, texto, objeto) es un hueco. Propio y algo laxo a
// propósito, para no forzar cortes en tutoriales donde las manos ya se mueven.
export const HUECO_MAX = 4;
// El resultado (lo que gana quien ve) llega antes de que pase el primer 25% del video. Número propio.
export const RESULTADO_ANTES = 0.25;
// El minuto importa: los videos de más de 60 s tuvieron más alcance y tiempo visto en el estudio de Buffer de 2025, y
// Creator Rewards solo paga videos de un minuto o más. A 10 s o menos del minuto conviene decidir de qué lado quedas.
export const MINUTO = 60;
export const CERCA_DEL_MINUTO = 10;
// Diferencia con la duración objetivo: más de 15% ya cambia el formato que pediste.
export const TOLERANCIA = 0.15;
export const TIPOS = ['apertura', 'contexto', 'resultado', 'prueba', 'paso', 'cierre'];

const AYUDA = `cronometro.mjs: mide un libreto de TikTok por tramos

Uso:
  node cronometro.mjs --libreto <libreto.json> [--objetivo <segundos>] [--ppm <palabras por minuto>] [--json]

libreto.json:
  { "objetivo": 45,
    "tramos": [
      { "tipo": "apertura", "dice": "…", "pantalla": "…", "cambios": 1 },
      { "tipo": "resultado", "dice": "…", "pantalla": "…", "cambios": 1 },
      { "tipo": "prueba", "dice": "…", "pantalla": "…", "cambios": 2, "segundos": 6 },
      { "tipo": "cierre", "dice": "…", "pantalla": "…" } ] }

  tipo: ${TIPOS.join(' · ')}. «cambios» = cuántas veces cambia algo en pantalla dentro del tramo, además del corte con
  que empieza. «segundos» sirve para tramos sin voz (o con pausa): se usa el mayor entre ese valor y lo que tarda en
  decirse.

Revisa: segundos por tramo a ${PPM} palabras por minuto (o --ppm) · huecos de más de ${HUECO_MAX} s sin cambio en pantalla ·
el primer tramo es «apertura» · al menos un «resultado» que empiece antes del ${RESULTADO_ANTES * 100}% del video · un solo
«cierre» y al final · cerca o pasando el minuto (${MINUTO} s) · diferencia de más de ${TOLERANCIA * 100}% con --objetivo.

Salida: 0 = sin fallas (puede haber avisos) · 1 = con fallas · 2 = error de uso.`;

function salirUso(msg) {
  process.stderr.write(`Error: ${msg}\nPrueba con --help.\n`);
  process.exit(2);
}

export const contarPalabras = (s) => (String(s ?? '').match(/[\p{L}\p{N}]+/gu) || []).length;
const r1 = (x) => Math.round(x * 10) / 10;

/** Mide un libreto. Devuelve { ok, fallas, avisos, total, tramos, ppm, objetivo }. */
export function medir(libreto, opciones = {}) {
  if (!libreto || typeof libreto !== 'object' || Array.isArray(libreto)) {
    return { ok: false, fallas: ['no es un objeto JSON con «tramos»'], avisos: [], total: 0, tramos: [] };
  }
  const ppm = opciones.ppm ?? PPM;
  const objetivo = opciones.objetivo ?? libreto.objetivo ?? null;
  const fallas = [];
  const avisos = [];
  const tramos = Array.isArray(libreto.tramos) ? libreto.tramos : [];
  if (!tramos.length) fallas.push('el libreto no trae tramos');
  if (objetivo !== null && !(Number.isFinite(objetivo) && objetivo >= 3 && objetivo <= 600)) {
    fallas.push(`«objetivo» tiene que ser un número de segundos entre 3 y 600 (trae «${objetivo}»)`);
  }

  let t = 0;
  const medidos = tramos.map((x, i) => {
    const q = `tramo ${i + 1}`;
    if (!x || typeof x !== 'object') { fallas.push(`${q}: no es un objeto`); return { n: i + 1, inicio: r1(t), fin: r1(t), segundos: 0 }; }
    if (!TIPOS.includes(x.tipo)) fallas.push(`${q}: tipo «${x.tipo}» desconocido; usa ${TIPOS.join(', ')}`);
    const palabras = contarPalabras(x.dice);
    const habla = (palabras * 60) / ppm;
    let extra = 0;
    if (x.segundos !== undefined && x.segundos !== null) {
      if (Number.isFinite(x.segundos) && x.segundos > 0) extra = x.segundos;
      else fallas.push(`${q}: «segundos» tiene que ser un número mayor que cero (trae «${x.segundos}»)`);
    }
    const seg = Math.max(habla, extra);
    if (seg === 0) fallas.push(`${q}: no dice nada ni trae «segundos»`);
    let cambios = 0;
    if (x.cambios !== undefined && x.cambios !== null) {
      if (Number.isInteger(x.cambios) && x.cambios >= 0) cambios = x.cambios;
      else fallas.push(`${q}: «cambios» tiene que ser un entero de 0 en adelante (trae «${x.cambios}»)`);
    }
    const hueco = seg / (cambios + 1);
    if (hueco > HUECO_MAX) {
      const faltan = Math.ceil(seg / HUECO_MAX) - 1 - cambios;
      fallas.push(`${q} (${x.tipo ?? '¿?'}): ${r1(seg)} s con ${cambios} ${cambios === 1 ? 'cambio' : 'cambios'} en pantalla, huecos de ${r1(hueco)} s; agrega ${faltan} ${faltan === 1 ? 'cambio' : 'cambios'} o pártelo`);
    }
    if (!String(x.pantalla ?? '').trim()) avisos.push(`${q} (${x.tipo ?? '¿?'}): no dice qué se ve en pantalla`);
    const m = { n: i + 1, tipo: x.tipo ?? null, palabras, inicio: r1(t), segundos: r1(seg), fin: r1(t + seg), cambios, hueco: r1(hueco) };
    t += seg;
    return m;
  });
  const total = r1(t);

  if (medidos.length) {
    if (medidos[0].tipo !== 'apertura') fallas.push('el primer tramo tiene que ser la «apertura» (la que eligió primeros-segundos)');
    const cierres = medidos.filter((m) => m.tipo === 'cierre');
    if (cierres.length === 0) fallas.push('no hay «cierre»: un solo pedido al final (seguir, guardar, comentar…)');
    else if (cierres.length > 1) fallas.push(`hay ${cierres.length} cierres: deja uno solo`);
    else if (medidos[medidos.length - 1].tipo !== 'cierre') fallas.push('el «cierre» tiene que ser el último tramo');
    const resultado = medidos.find((m) => m.tipo === 'resultado');
    if (!resultado) fallas.push('no hay tramo «resultado»: di pronto qué gana quien ve');
    else if (total > 0 && resultado.inicio > total * RESULTADO_ANTES) {
      fallas.push(`el resultado empieza en el segundo ${resultado.inicio} de ${total}: tiene que llegar antes del ${r1(total * RESULTADO_ANTES)} (primer ${RESULTADO_ANTES * 100}%)`);
    }
    if (!medidos.some((m) => m.tipo === 'prueba')) avisos.push('no hay tramo «prueba»: muestra algo que respalde lo que dices');
  }
  let minuto = 'corto';
  if (total >= MINUTO) {
    minuto = 'largo';
    avisos.push(`dura ${total} s: pasa del minuto; vale si el tema da sin relleno (y en tu país aplica Creator Rewards, cuenta para el programa)`);
  } else if (total >= MINUTO - CERCA_DEL_MINUTO) {
    minuto = 'cerca';
    avisos.push(`dura ${total} s, a ${r1(MINUTO - total)} s del minuto: decide si lo dejas corto y completo o si lo pasas con contenido, no con relleno`);
  }
  if (Number.isFinite(objetivo) && objetivo > 0 && total > 0) {
    const dif = (total - objetivo) / objetivo;
    if (Math.abs(dif) > TOLERANCIA) fallas.push(`dura ${total} s contra ${objetivo} s de objetivo (${dif > 0 ? '+' : ''}${Math.round(dif * 100)}%): recorta o agrega para quedar a ${TOLERANCIA * 100}% o menos`);
  }
  return { ok: !fallas.length, fallas, avisos, total, minuto, ppm, objetivo, tramos: medidos };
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
    else if (a === '--libreto') o.libreto = valor();
    else if (a === '--objetivo') {
      const v = Number(valor());
      if (!(Number.isFinite(v) && v >= 3 && v <= 600)) salirUso('--objetivo tiene que ser un número de segundos entre 3 y 600');
      o.objetivo = v;
    } else if (a === '--ppm') {
      const v = Number(valor());
      if (!(Number.isFinite(v) && v >= 80 && v <= 260)) salirUso('--ppm tiene que ser un número entre 80 y 260');
      o.ppm = v;
    } else salirUso(`no conozco la opción «${a}»`);
  }
  if (!o.libreto) salirUso('falta --libreto');
  const r = medir(leerJson(o.libreto), o);
  if (o.json) process.stdout.write(JSON.stringify(r, null, 2) + '\n');
  else {
    const l = [`Libreto: ${r.total} s a ${r.ppm ?? PPM} palabras por minuto${r.objetivo ? ` (objetivo ${r.objetivo} s)` : ''}`];
    for (const m of r.tramos) l.push(`  ${m.n}. ${m.tipo ?? '¿?'} · ${m.inicio}-${m.fin} s · ${m.palabras ?? 0} palabras · hueco máx. ${m.hueco ?? 0} s`);
    l.push(r.ok ? 'Sin fallas.' : `Fallas (${r.fallas.length}):`);
    for (const f of r.fallas) l.push(`  - ${f}`);
    if (r.avisos.length) l.push(`Avisos (${r.avisos.length}):`);
    for (const a of r.avisos) l.push(`  · ${a}`);
    process.stdout.write(l.join('\n') + '\n');
  }
  process.exit(r.ok ? 0 : 1);
}
