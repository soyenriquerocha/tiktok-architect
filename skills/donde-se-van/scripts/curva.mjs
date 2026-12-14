#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// curva.mjs: lee la curva de retención de un video (la que trae Zernio con conexión Business, segundo a segundo) y
// dice cuánta gente se va al arranque, en qué segundo se cae más, si hay bucle y qué decía el libreto en ese segundo.
// Si solo hay datos de TikTok Studio (tiempo promedio y % que vio completo), da lo que se puede sin inventar el
// segundo. Compara «vio completo» solo contra videos de duración parecida. Solo librería estándar, sin red.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

// Arranque: el primer 10 % del video. En un video de 30 s son 3 s, en uno de 90 s son 9 s; usar una fracción y no
// segundos fijos permite comparar videos de distinta duración. Punto de partida propio.
export const ARRANQUE = 0.1;
// Tramos de duración (propios, con el corte de 60 s que cambia alcance y cobro en TikTok).
export const TRAMOS = [[20, 'menos de 20 s'], [60, '20 a 60 s'], [Infinity, 'más de 60 s']];
// Videos mínimos del mismo tramo para comparar «vio completo»: con 1 o 2 no hay con qué comparar.
const MIN_COMPARAR = 3;

const red = (x, d = 1) => (x === null || x === undefined || !Number.isFinite(x) ? null : Math.round(x * 10 ** d) / 10 ** d);
const tramo = (d) => (d === null || d === undefined ? null : TRAMOS.find(([t]) => d < t)[1]);
const mediana = (xs) => {
  const s = xs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!s.length) return null;
  const k = Math.floor(s.length / 2);
  return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2;
};

function errorDatos(msg) {
  const e = new Error(msg);
  e.codigo = 1;
  return e;
}

/** Normaliza la curva a [{ s, pct }]. Acepta lista de números, de pares o de objetos { second|time|s, value|percentage|retention }. */
export function leerCurva(dato) {
  let lista = dato;
  if (lista && !Array.isArray(lista) && typeof lista === 'object') lista = lista.retention ?? lista.retentionCurve ?? lista.curve ?? lista.curva ?? lista.data ?? null;
  if (!Array.isArray(lista)) throw errorDatos('no es una curva: espero una lista de puntos (o un objeto con «retention», «curve» o «curva»)');
  const puntos = lista.map((p, i) => {
    if (typeof p === 'number') return { s: i, pct: p };
    if (Array.isArray(p) && p.length >= 2) return { s: Number(p[0]), pct: Number(p[1]) };
    if (p && typeof p === 'object') {
      const s = p.second ?? p.seconds ?? p.time ?? p.s ?? p.segundo ?? i;
      const v = p.value ?? p.percentage ?? p.retention ?? p.pct ?? p.porcentaje ?? null;
      return { s: Number(s), pct: v === null ? NaN : Number(v) };
    }
    return { s: NaN, pct: NaN };
  });
  if (puntos.length < 2) throw errorDatos('la curva necesita al menos dos puntos');
  if (puntos.some((p) => !Number.isFinite(p.s) || !Number.isFinite(p.pct) || p.pct < 0 || p.s < 0)) {
    throw errorDatos('la curva trae puntos que no son números o son negativos');
  }
  puntos.sort((a, b) => a.s - b.s);
  // Zernio puede dar proporciones (0 a 1, o un poco más con bucle). Si el máximo no pasa de 2, se toma como fracción.
  const max = Math.max(...puntos.map((p) => p.pct));
  if (max <= 2) for (const p of puntos) p.pct = p.pct * 100;
  return puntos.map((p) => ({ s: p.s, pct: red(p.pct, 2) }));
}

function interpolar(puntos, s) {
  if (s <= puntos[0].s) return puntos[0].pct;
  for (let i = 1; i < puntos.length; i++) {
    if (puntos[i].s >= s) {
      const a = puntos[i - 1];
      const b = puntos[i];
      return a.pct + ((b.pct - a.pct) * (s - a.s)) / (b.s - a.s || 1);
    }
  }
  return puntos[puntos.length - 1].pct;
}

/** Lee tramos del libreto: renglones que empiezan con «0-3», «[0:03-0:08]», «3 a 6 s» o «00:05 – 00:09». */
export function leerLibreto(texto) {
  const seg = (t) => {
    const m = String(t).match(/^(\d+):(\d{2})$/);
    return m ? +m[1] * 60 + +m[2] : Number(t);
  };
  const out = [];
  for (const linea of String(texto).split(/\r?\n/)) {
    const m = linea.match(/^\s*(?:[-*|]\s*)?\[?\s*(\d+(?::\d{2})?)\s*s?\s*(?:-|–|—|a)\s*(\d+(?::\d{2})?)\s*s?\s*\]?\s*(?:[:·|.)-]\s*)?(.*)$/i);
    if (!m) continue;
    const desde = seg(m[1]);
    const hasta = seg(m[2]);
    if (!Number.isFinite(desde) || !Number.isFinite(hasta) || hasta <= desde) continue;
    out.push({ desde, hasta, texto: m[3].replace(/\|\s*$/, '').trim() });
  }
  return out;
}

/**
 * Análisis. opciones: { curva (dato crudo), duracion, promedio, completo, libreto (texto), videos (lista de leer-export) }.
 */
export function analizar(op) {
  const avisos = [];
  const out = { modo: null, duracion_s: null, tramo: null, arranque: null, mayor_caida: null, bucle: null, final_pct: null, libreto: null, completo: null, avisos };
  if (op.curva !== undefined && op.curva !== null) {
    const puntos = leerCurva(op.curva);
    const dur = op.duracion ?? puntos[puntos.length - 1].s;
    if (!(dur > 0)) throw errorDatos('la duración del video tiene que ser mayor que cero');
    out.modo = 'curva';
    out.duracion_s = dur;
    const corte = dur * ARRANQUE;
    const enCorte = interpolar(puntos, corte);
    const inicio = puntos[0].pct;
    out.arranque = { hasta_s: red(corte), queda_pct: red(enCorte), se_va_pct: red(Math.max(0, inicio - enCorte)) };
    let peor = null;
    for (let i = 1; i < puntos.length; i++) {
      const a = puntos[i - 1];
      const b = puntos[i];
      const caida = (a.pct - b.pct) / (b.s - a.s || 1);
      if (caida > 0 && (!peor || caida > peor.por_segundo)) peor = { desde_s: a.s, hasta_s: b.s, por_segundo: red(caida, 2), de_pct: a.pct, a_pct: b.pct };
    }
    out.mayor_caida = peor;
    const fin = puntos[puntos.length - 1].pct;
    out.final_pct = red(fin);
    out.bucle = fin > 100;
    if (out.bucle) avisos.push('la retención final pasa de 100 %: la gente lo vuelve a ver (bucle). Ese cierre vale la pena repetirlo');
    if (puntos[puntos.length - 1].s < dur * 0.9) avisos.push(`la curva llega al segundo ${puntos[puntos.length - 1].s} y el video dura ${dur}: Zernio da hasta 61 puntos, así que en videos largos puede no cubrir el final; revísalo en la respuesta del conector`);
    if (op.libreto) {
      const tramos = leerLibreto(op.libreto);
      if (!tramos.length) avisos.push('no encontré tramos con segundos en el libreto («0-3: …»): no puedo cruzar la caída con lo que decías');
      else if (peor) {
        const s = peor.desde_s;
        const t = tramos.find((x) => s >= x.desde && s < x.hasta) ?? tramos.find((x) => peor.hasta_s > x.desde && peor.hasta_s <= x.hasta) ?? null;
        out.libreto = t ? { segundo: s, tramo: `${t.desde}-${t.hasta}`, texto: t.texto } : { segundo: s, tramo: null, texto: null };
        if (!t) avisos.push(`el segundo ${s} no cae en ningún tramo del libreto`);
      }
    }
  } else if (op.promedio !== undefined || op.completo !== undefined) {
    out.modo = 'studio';
    if (!(op.duracion > 0)) throw errorDatos('con datos de Studio necesito --duracion (en segundos) para leer el tiempo promedio');
    out.duracion_s = op.duracion;
    if (op.promedio !== undefined) {
      if (op.promedio < 0) throw errorDatos('el tiempo promedio no puede ser negativo');
      out.promedio = { segundos: op.promedio, de_la_duracion_pct: red((op.promedio / op.duracion) * 100) };
      if (op.promedio > op.duracion) avisos.push('el tiempo promedio pasa la duración: hay gente que lo ve más de una vez (o la duración está mal)');
    }
    avisos.push('con el export de TikTok Studio no sale el segundo exacto en que se van: si en la analítica del video te aparece una gráfica de retención, dime el segundo; si no, conecta Zernio con la app de TikTok for Business');
  } else {
    throw errorDatos('no hay datos: pasa --curva, o --promedio y --completo con --duracion');
  }
  out.tramo = tramo(out.duracion_s);
  if (op.completo !== undefined) {
    if (op.completo < 0 || op.completo > 100) throw errorDatos('el % que vio completo va de 0 a 100');
    out.completo = { pct: op.completo, mediana_tramo: null, videos_tramo: 0, nota: null };
    if (Array.isArray(op.videos)) {
      const mismos = op.videos.filter((v) => v && tramo(v.duracion_s ?? null) === out.tramo && Number.isFinite(v.completo_pct));
      out.completo.videos_tramo = mismos.length;
      if (mismos.length >= MIN_COMPARAR) {
        const m = mediana(mismos.map((v) => v.completo_pct));
        out.completo.mediana_tramo = red(m);
        out.completo.nota = `${op.completo} % contra ${red(m)} % de mediana en tus videos de ${out.tramo}`;
      } else out.completo.nota = `hay ${mismos.length} video(s) tuyos de ${out.tramo} con ese dato; con menos de ${MIN_COMPARAR} no comparo`;
    } else out.completo.nota = 'sin --videos no comparo: «vio completo» solo se compara entre videos de duración parecida';
  }
  return out;
}

const AYUDA = `curva.mjs: en qué segundo se te va la gente

Uso:
  node curva.mjs --curva <curva.json> [--duracion S] [--libreto libreto.md] [--completo PCT] [--videos numeros.json] [--json]
  node curva.mjs --duracion S [--promedio S] [--completo PCT] [--videos numeros.json] [--json]

--curva     curva de retención segundo a segundo (la de Zernio con conexión Business): lista de números, de pares
            [segundo, %] o de objetos { second, value }. Acepta % o proporción (0 a 1).
--duracion  duración del video en segundos (si falta, la toma del último punto de la curva).
--libreto   el libreto con tramos «0-3: …» para decir qué pasaba en el segundo de la caída.
--promedio  tiempo promedio de visualización (de TikTok Studio), en segundos.
--completo  % que vio el video completo.
--videos    la salida de leer-export.mjs, para comparar «vio completo» con tus videos de duración parecida.

Calcula: cuánto se va en el primer ${ARRANQUE * 100} % del video, el tramo con la mayor caída por segundo, si la
retención final pasa de 100 % (bucle) y el tramo de duración (menos de 20 s, 20 a 60 s, más de 60 s).

Salida: 0 = ok · 1 = datos que no sirven · 2 = error de uso.`;

function main(argv) {
  const a = { json: false };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x === '--help' || x === '-h') { process.stdout.write(AYUDA + '\n'); return 0; }
    if (x === '--json') { a.json = true; continue; }
    if (['--curva', '--duracion', '--libreto', '--promedio', '--completo', '--videos'].includes(x)) {
      const v = argv[++i];
      if (v === undefined || v.startsWith('--')) return uso(`${x} necesita un valor`);
      a[x.slice(2)] = v;
      continue;
    }
    return uso(`opción desconocida: ${x}`);
  }
  const op = {};
  for (const k of ['duracion', 'promedio', 'completo']) {
    if (a[k] === undefined) continue;
    const n = Number(String(a[k]).replace(',', '.').replace(/%$/, ''));
    if (!Number.isFinite(n)) return uso(`--${k} tiene que ser un número: ${a[k]}`);
    op[k] = n;
  }
  try {
    if (a.curva) op.curva = leerJson(a.curva);
    if (a.libreto) {
      if (!fs.existsSync(a.libreto)) return uso(`no existe ${a.libreto}`);
      op.libreto = fs.readFileSync(a.libreto, 'utf8');
    }
    if (a.videos) {
      const d = leerJson(a.videos);
      op.videos = Array.isArray(d) ? d : d?.videos;
      if (!Array.isArray(op.videos)) throw errorDatos('--videos no trae una lista «videos» (usa la salida de leer-export.mjs)');
    }
    if (!a.curva && op.promedio === undefined && op.completo === undefined) return uso('pasa --curva, o --promedio o --completo con --duracion');
    const r = analizar(op);
    process.stdout.write((a.json ? JSON.stringify(r, null, 2) : texto(r)) + '\n');
    return 0;
  } catch (e) {
    if (e.codigo === undefined) throw e;
    process.stderr.write(`${e.codigo === 2 ? 'Error' : 'No pasa'}: ${e.message}\n`);
    return e.codigo;
  }
}

function leerJson(ruta) {
  if (!fs.existsSync(ruta)) throw Object.assign(new Error(`no existe ${ruta}`), { codigo: 2 });
  try { return JSON.parse(fs.readFileSync(ruta, 'utf8')); } catch { throw errorDatos(`${ruta} no es un JSON válido`); }
}

function texto(r) {
  const l = [`Video de ${r.duracion_s} s (${r.tramo}) · datos: ${r.modo === 'curva' ? 'curva de retención' : 'TikTok Studio'}`];
  if (r.arranque) l.push(`Arranque (primeros ${r.arranque.hasta_s} s): se va ${r.arranque.se_va_pct} %, queda ${r.arranque.queda_pct} %`);
  if (r.mayor_caida) l.push(`Mayor caída: del segundo ${r.mayor_caida.desde_s} al ${r.mayor_caida.hasta_s} (${r.mayor_caida.de_pct} % → ${r.mayor_caida.a_pct} %)`);
  if (r.libreto?.texto) l.push(`En el libreto (${r.libreto.tramo} s): ${r.libreto.texto}`);
  if (r.final_pct !== null) l.push(`Retención final: ${r.final_pct} %${r.bucle ? ' (bucle)' : ''}`);
  if (r.promedio) l.push(`Tiempo promedio: ${r.promedio.segundos} s (${r.promedio.de_la_duracion_pct} % de la duración)`);
  if (r.completo) l.push(`Vio completo: ${r.completo.nota}`);
  for (const x of r.avisos) l.push(`Aviso: ${x}`);
  return l.join('\n');
}

function uso(msg) {
  process.stderr.write(`Error: ${msg}\nPrueba con --help.\n`);
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) process.exitCode = main(process.argv.slice(2));
