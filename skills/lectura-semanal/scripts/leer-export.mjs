#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// leer-export.mjs: convierte el export de TikTok Studio (CSV o XLSX) o la analítica de Zernio guardada en JSON en una
// lista limpia de videos con nombres de campo fijos. Lee los encabezados por nombre (alias en español e inglés), no
// por posición, porque TikTok no publica la lista exacta de columnas. Separa el archivo de seguidores del de
// contenido y acepta fuentes de tráfico que no conoce sin romperse. El XLSX se abre con node:zlib (un XLSX es un ZIP
// con XML adentro). Solo librería estándar, sin red.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

// Renglones que se revisan buscando el encabezado: algunos exports traen un título o una fecha arriba de la tabla.
const FILAS_BUSCAR_ENCABEZADO = 10;
// Seguidores de muestra que se copian del archivo de seguidores: la tabla completa no hace falta para el diagnóstico.
const FILAS_SEGUIDORES = 50;

const normal = (s) => String(s ?? '').replace(/^﻿/, '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[()[\]%#:]/g, ' ').replace(/[\s_\-./]+/g, ' ').trim();

export const ALIAS = {
  fecha: ['fecha', 'date', 'post time', 'publish time', 'video publish time', 'fecha de publicacion', 'hora de publicacion',
    'publicado', 'published at', 'publishedat', 'create time', 'created at', 'createdat', 'posted at'],
  titulo: ['titulo', 'title', 'video title', 'descripcion', 'description', 'caption', 'video description', 'texto', 'content'],
  enlace: ['enlace', 'link', 'url', 'video link', 'permalink', 'share url', 'platform post url', 'platformposturl'],
  id: ['id', 'video id', 'post id', 'postid', 'videoid'],
  vistas: ['vistas', 'views', 'video views', 'reproducciones', 'visualizaciones', 'total views', 'plays', 'vistas del video'],
  alcance: ['alcance', 'reach', 'audiencia alcanzada', 'reached audience', 'cuentas alcanzadas'],
  likes: ['likes', 'me gusta', 'like', 'total likes', 'total de me gusta'],
  comentarios: ['comentarios', 'comments', 'comment', 'total comments', 'total de comentarios'],
  compartidos: ['compartidos', 'shares', 'veces compartido', 'share', 'total shares', 'total de compartidos'],
  guardados: ['guardados', 'saves', 'favoritos', 'favorites', 'add to favorites', 'saved', 'total saves', 'total favorites',
    'total de guardados', 'total de favoritos'],
  tiempo_promedio_s: ['tiempo promedio', 'tiempo promedio de visualizacion', 'tiempo de visualizacion promedio',
    'average watch time', 'avg watch time', 'average time watched', 'averagetimewatched', 'average watch time ms'],
  tiempo_total_s: ['tiempo total', 'tiempo total de reproduccion', 'tiempo total de visualizacion', 'total play time',
    'total watch time', 'total time watched', 'totaltimewatched'],
  completo_pct: ['vio el video completo', 'video completo', 'watched full video', 'completion rate', 'completionrate',
    'porcentaje que vio completo', 'que vio completo', 'finalizacion', 'tasa de finalizacion', 'full video watched'],
  duracion_s: ['duracion', 'duration', 'video duration', 'length', 'duracion del video'],
  seguidores_nuevos: ['seguidores nuevos', 'nuevos seguidores', 'new followers', 'newfollowers', 'followers gained',
    'seguidores ganados'],
  visitas_perfil: ['visitas al perfil', 'visitas perfil', 'profile views', 'profileviews'],
};

// Fuentes de tráfico conocidas (nombre limpio → clave). Las que no estén aquí se guardan con su propio nombre.
export const FUENTES = {
  'para ti': 'para_ti', 'for you': 'para_ti', 'foryou': 'para_ti', 'fyp': 'para_ti',
  siguiendo: 'siguiendo', following: 'siguiendo',
  'perfil personal': 'perfil', perfil: 'perfil', 'personal profile': 'perfil', profile: 'perfil',
  busqueda: 'busqueda', search: 'busqueda',
  sonido: 'sonido', sound: 'sonido',
  'mensajes directos': 'mensajes', 'direct messages': 'mensajes', dm: 'mensajes', mensajes: 'mensajes',
  otros: 'otros', other: 'otros', others: 'otros',
  hashtag: 'hashtag',
};
const PREFIJO_FUENTE = /^(?:fuente de trafico|fuente|traffic source|source|impression sources?|impressionsources?)\s+(.+)$/;
const CLAVES_SEGUIDORES = /\b(genero|gender|edad|age|territorio|territories|territory|pais|country|ciudad|city|horas? activas?|active hours?)\b/;

function errorDatos(msg) {
  const e = new Error(msg);
  e.codigo = 1;
  return e;
}

/** Número como lo escribe la gente o un export: «12,400», «12.4K», «1,2 M», «45%», «0:15», «15.3s». */
export function leerNumero(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  let t = String(v ?? '').trim().toLowerCase();
  if (!t || t === '-' || t === '--' || t === 'n/a') return null;
  const reloj = t.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.(\d+))?$/);
  if (reloj) {
    const [, a, b, c] = reloj;
    return c !== undefined ? +a * 3600 + +b * 60 + +c : +a * 60 + +b;
  }
  t = t.replace(/%$/, '').replace(/\s*(s|seg|segundos?|sec|seconds?)$/, '').trim();
  const m = t.match(/^(-?[\d.,]+)\s*(k|mil|m|mm|mill(?:on|ones)?)?\.?$/);
  if (!m) return null;
  const [, c, suf] = m;
  let n;
  if (suf) n = parseFloat(c.replace(',', '.'));
  else if (/^-?\d{1,3}([.,]\d{3})+$/.test(c)) n = parseInt(c.replace(/[.,]/g, ''), 10);
  else n = parseFloat(c.replace(',', '.'));
  if (!Number.isFinite(n)) return null;
  return n * (!suf ? 1 : suf === 'k' || suf === 'mil' ? 1e3 : 1e6);
}

const MESES = { ene: 1, jan: 1, feb: 2, mar: 3, abr: 4, apr: 4, may: 5, jun: 6, jul: 7, ago: 8, aug: 8, sep: 9, set: 9,
  oct: 10, nov: 11, dic: 12, dec: 12 };
const dos = (n) => String(n).padStart(2, '0');

/** Fecha a «AAAA-MM-DD». Acepta ISO, dd/mm/aaaa (como se escribe en LATAM y España), «2 nov 2026», «Nov 2, 2026» y
 *  el número de serie de Excel. Devuelve null si no la entiende. */
export function leerFecha(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number' || /^\d{5}(\.\d+)?$/.test(String(v).trim())) {
    const n = Number(v);
    // Serie de Excel: días desde 1899-12-30. 20000 a 80000 cubre de 1954 a 2119; fuera de eso no es fecha.
    if (n > 20000 && n < 80000) {
      const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(n) * 86400000);
      return `${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}-${dos(d.getUTCDate())}`;
    }
    if (n > 1e9 && n < 1e13) {
      const d = new Date(n < 1e11 ? n * 1000 : n);
      return `${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}-${dos(d.getUTCDate())}`;
    }
    return null;
  }
  const t = String(v).trim().toLowerCase();
  let m = t.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) return valida(+m[1], +m[2], +m[3]);
  m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (m) return valida(+m[3], +m[2], +m[1]);
  m = t.match(/^(\d{1,2})\s*(?:de\s+)?([a-z]{3})[a-z]*\.?\s*(?:de\s+)?(\d{4})/);
  if (m && MESES[m[2]]) return valida(+m[3], MESES[m[2]], +m[1]);
  m = t.match(/^([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/);
  if (m && MESES[m[1]]) return valida(+m[3], MESES[m[1]], +m[2]);
  return null;
}

function valida(a, me, d) {
  if (me < 1 || me > 12 || d < 1 || d > 31) return null;
  const f = new Date(Date.UTC(a, me - 1, d));
  if (f.getUTCMonth() !== me - 1) return null;
  return `${a}-${dos(me)}-${dos(d)}`;
}

/** Parte CSV o TSV con comillas (los títulos de video pueden traer comas y saltos de línea). */
export function partirCsv(texto) {
  const limpio = String(texto).replace(/^﻿/, '');
  // El separador se elige con los primeros renglones, no solo con el primero: algunos exports traen arriba un título sin
  // comas («Contenido exportado») o una fecha. Gana el que da más campos en su mejor renglón; a empate, el orden de la
  // lista (tabulador, punto y coma, coma).
  const renglones = limpio.slice(0, 20000).replace(/"(?:[^"]|"")*"/g, '').split(/\r?\n|\r/).slice(0, FILAS_BUSCAR_ENCABEZADO);
  const campos = (sep) => Math.max(...renglones.map((r) => r.split(sep).length));
  const sep = ['\t', ';', ','].reduce((mejor, s) => (campos(s) > campos(mejor) ? s : mejor));
  const filas = [];
  let campo = '';
  let fila = [];
  let q = false;
  for (let i = 0; i < limpio.length; i++) {
    const ch = limpio[i];
    if (ch === '"') {
      if (q && limpio[i + 1] === '"') { campo += '"'; i++; } else q = !q;
    } else if (ch === sep && !q) { fila.push(campo.trim()); campo = ''; }
    else if ((ch === '\n' || ch === '\r') && !q) {
      if (ch === '\r' && limpio[i + 1] === '\n') i++;
      fila.push(campo.trim());
      if (fila.some((x) => x !== '')) filas.push(fila);
      fila = []; campo = '';
    } else campo += ch;
  }
  if (q) throw errorDatos('hay unas comillas que abren y nunca cierran: el CSV está cortado o mal guardado');
  fila.push(campo.trim());
  if (fila.some((x) => x !== '')) filas.push(fila);
  return filas;
}

// ---- XLSX ------------------------------------------------------------------------------------------------------

/** Lee las entradas de un ZIP desde su directorio central. Devuelve Map nombre → Buffer. Sin ZIP64. */
export function leerZip(buf) {
  let fin = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { fin = i; break; }
  }
  if (fin < 0) throw errorDatos('el archivo .xlsx no parece un Excel válido (no encuentro el índice del ZIP)');
  const total = buf.readUInt16LE(fin + 10);
  let p = buf.readUInt32LE(fin + 16);
  if (p === 0xffffffff) throw errorDatos('el .xlsx usa ZIP64 y no lo leo: guárdalo como CSV desde Excel o Numbers');
  const out = new Map();
  for (let k = 0; k < total; k++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw errorDatos('el índice del .xlsx está dañado');
    const metodo = buf.readUInt16LE(p + 10);
    const tam = buf.readUInt32LE(p + 20);
    const ln = buf.readUInt16LE(p + 28);
    const le = buf.readUInt16LE(p + 30);
    const lc = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const nombre = buf.toString('utf8', p + 46, p + 46 + ln);
    p += 46 + ln + le + lc;
    const inicio = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const datos = buf.subarray(inicio, inicio + tam);
    if (metodo === 0) out.set(nombre, datos);
    else if (metodo === 8) out.set(nombre, zlib.inflateRawSync(datos));
  }
  return out;
}

const entidades = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&amp;/g, '&');
const textoDe = (xml) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => entidades(m[1])).join('');

function columnaIndice(ref) {
  const letras = (ref.match(/^[A-Z]+/) || ['A'])[0];
  let n = 0;
  for (const ch of letras) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

/** Devuelve las hojas del libro: [{ nombre, filas: string[][] }]. */
export function leerXlsx(buf) {
  const zip = leerZip(buf);
  const txt = (n) => (zip.has(n) ? zip.get(n).toString('utf8') : null);
  const compartidas = [];
  const ss = txt('xl/sharedStrings.xml');
  if (ss) for (const m of ss.matchAll(/<si>([\s\S]*?)<\/si>/g)) compartidas.push(textoDe(m[1]));
  const libro = txt('xl/workbook.xml') ?? '';
  const rels = txt('xl/_rels/workbook.xml.rels') ?? '';
  const destino = {};
  for (const m of rels.matchAll(/<Relationship\b[^>]*>/g)) {
    const id = (m[0].match(/\bId="([^"]+)"/) || [])[1];
    const t = (m[0].match(/\bTarget="([^"]+)"/) || [])[1];
    if (id && t) destino[id] = t.replace(/^\/?xl\//, '').replace(/^\//, '');
  }
  const hojas = [];
  for (const m of libro.matchAll(/<sheet\b[^>]*>/g)) {
    const nombre = entidades((m[0].match(/\bname="([^"]*)"/) || [])[1] ?? '');
    const rid = (m[0].match(/\br:id="([^"]+)"/) || [])[1];
    const ruta = rid && destino[rid] ? `xl/${destino[rid]}` : null;
    if (ruta && zip.has(ruta)) hojas.push({ nombre, ruta });
  }
  if (!hojas.length) {
    for (const n of [...zip.keys()].filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()) hojas.push({ nombre: n, ruta: n });
  }
  if (!hojas.length) throw errorDatos('el .xlsx no trae hojas que pueda leer');
  return hojas.map(({ nombre, ruta }) => {
    const xml = txt(ruta);
    const filas = [];
    for (const r of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const fila = [];
      for (const c of r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const attrs = c[1];
        const ref = (attrs.match(/\br="([A-Z]+\d+)"/) || [])[1];
        const tipo = (attrs.match(/\bt="([^"]+)"/) || [])[1];
        const dentro = c[2] ?? '';
        const v = (dentro.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
        let valor = '';
        if (tipo === 's') valor = compartidas[+v] ?? '';
        else if (tipo === 'inlineStr') valor = textoDe(dentro);
        else if (v !== undefined) valor = entidades(v);
        fila[ref ? columnaIndice(ref) : fila.length] = valor;
      }
      filas.push(Array.from(fila, (x) => (x === undefined ? '' : String(x).trim())));
    }
    return { nombre, filas: filas.filter((f) => f.some((x) => x !== '')) };
  });
}

// ---- Tabla a videos --------------------------------------------------------------------------------------------

/** Traduce un encabezado: { campo } conocido, { fuente } de tráfico, o null. */
export function traducirEncabezado(h) {
  const n = normal(h);
  if (!n) return null;
  for (const [campo, lista] of Object.entries(ALIAS)) if (lista.includes(n)) return { campo };
  const pref = n.match(PREFIJO_FUENTE);
  if (pref) return { fuente: FUENTES[pref[1]] ?? pref[1].replace(/\s+/g, '_') };
  if (FUENTES[n]) return { fuente: FUENTES[n] };
  return null;
}

const esEncabezadoContenido = (fila) => fila.some((c) => traducirEncabezado(c)?.campo === 'vistas');
const esEncabezadoSeguidores = (fila) => fila.some((c) => CLAVES_SEGUIDORES.test(normal(c)));

function encontrarEncabezado(filas, prueba) {
  for (let i = 0; i < Math.min(FILAS_BUSCAR_ENCABEZADO, filas.length); i++) if (prueba(filas[i])) return i;
  return -1;
}

const TOTAL = /^(total|totales|suma|sum|overall|resumen)$/;

/** Convierte una tabla (con encabezado) en videos con campos fijos. */
export function tablaAVideos(filas, avisos = []) {
  const ie = encontrarEncabezado(filas, esEncabezadoContenido);
  if (ie < 0) return null;
  const enc = filas[ie];
  const mapa = enc.map(traducirEncabezado);
  const reconocidas = [];
  const ignoradas = [];
  enc.forEach((h, j) => { if (!h) return; (mapa[j] ? reconocidas : ignoradas).push(h); });
  const videos = [];
  let descartadas = 0;
  const columnasPct = {};
  filas.slice(ie + 1).forEach((fila, k) => {
    const v = { fila: k + 1, fuentes: {} };
    let crudoVistas = null;
    mapa.forEach((m, j) => {
      if (!m) return;
      const celda = fila[j] ?? '';
      if (m.fuente) {
        const n = leerNumero(celda);
        if (n !== null) { v.fuentes[m.fuente] = n; columnasPct[m.fuente] = columnasPct[m.fuente] || /%/.test(celda); }
        return;
      }
      if (m.campo === 'fecha') {
        // Puede haber dos columnas de fecha («Date» y «Post time»): una fecha que sí se entiende gana y no se pisa
        // con la otra columna (por ejemplo, solo la hora «18:00»).
        const f = leerFecha(celda);
        if (f) { if (!/^\d{4}-\d{2}-\d{2}$/.test(v.fecha ?? '')) v.fecha = f; }
        else if (!v.fecha && celda) v.fecha = celda;
      }
      else if (['titulo', 'enlace', 'id'].includes(m.campo)) v[m.campo] = celda || null;
      else {
        v[m.campo] = leerNumero(celda);
        if (m.campo === 'vistas') crudoVistas = celda;
        if (m.campo === 'completo_pct') columnasPct.__completo = columnasPct.__completo || /%/.test(celda);
      }
    });
    const primera = normal(fila.find((x) => x) ?? '');
    if (v.vistas === null || v.vistas === undefined || TOTAL.test(primera)) {
      if (fila.some((x) => x)) descartadas++;
      return;
    }
    if (crudoVistas !== null && v.vistas < 0) { descartadas++; return; }
    videos.push(v);
  });
  normalizarPorcentajes(videos, columnasPct);
  if (descartadas) avisos.push(`descarté ${descartadas} fila(s) sin un número de vistas que pudiera leer (o filas de total)`);
  return { videos, reconocidas, ignoradas };
}

/** Un export puede dar 0.45 o 45%: si toda una columna está entre 0 y 1 y no trae «%», se toma como fracción. */
function normalizarPorcentajes(videos, columnasPct) {
  const comp = videos.map((v) => v.completo_pct).filter((x) => x !== null && x !== undefined);
  if (comp.length && !columnasPct.__completo && comp.every((x) => x <= 1)) videos.forEach((v) => { if (v.completo_pct != null) v.completo_pct = redondear(v.completo_pct * 100); });
  const claves = new Set(videos.flatMap((v) => Object.keys(v.fuentes)));
  for (const c of claves) {
    const xs = videos.map((v) => v.fuentes[c]).filter((x) => x !== undefined);
    if (xs.length && !columnasPct[c] && xs.every((x) => x <= 1)) videos.forEach((v) => { if (v.fuentes[c] !== undefined) v.fuentes[c] = redondear(v.fuentes[c] * 100); });
  }
}

const redondear = (x, d = 2) => (x === null || !Number.isFinite(x) ? null : Math.round(x * 10 ** d) / 10 ** d);

function tablaASeguidores(filas) {
  const ie = encontrarEncabezado(filas, esEncabezadoSeguidores);
  if (ie < 0) return null;
  const enc = filas[ie];
  return filas.slice(ie + 1, ie + 1 + FILAS_SEGUIDORES).map((f) => Object.fromEntries(enc.map((h, j) => [h || `col${j + 1}`, f[j] ?? ''])));
}

// ---- Zernio JSON ----------------------------------------------------------------------------------------------

const ZERNIO = {
  fecha: ['publishedAt', 'published_at', 'createdAt', 'created_at', 'date', 'scheduledFor', 'fecha'],
  titulo: ['content', 'title', 'caption', 'text', 'description', 'titulo'],
  enlace: ['platformPostUrl', 'url', 'permalink', 'link', 'shareUrl', 'enlace'],
  id: ['id', '_id', 'postId', 'platformPostId'],
  vistas: ['views', 'videoViews', 'video_views', 'plays', 'vistas'],
  alcance: ['reach', 'alcance'],
  likes: ['likes', 'likeCount'],
  comentarios: ['comments', 'commentCount', 'comentarios'],
  compartidos: ['shares', 'shareCount', 'compartidos'],
  guardados: ['saves', 'favorites', 'saved', 'guardados'],
  tiempo_promedio_ms: ['averageTimeWatched', 'averageWatchTime', 'avgTimeWatched', 'average_time_watched'],
  tiempo_total_ms: ['totalTimeWatched', 'totalWatchTime', 'total_time_watched'],
  completo: ['completionRate', 'fullVideoWatchedRate', 'completion_rate'],
  duracion_s: ['duration', 'videoDuration', 'duracion'],
  seguidores_nuevos: ['newFollowers', 'followersGained', 'new_followers'],
  visitas_perfil: ['profileViews', 'profile_views'],
};

function plano(obj, prefijo = '', out = {}) {
  for (const [k, v] of Object.entries(obj ?? {})) {
    if (v && typeof v === 'object' && !Array.isArray(v) && !/impression|source|fuente/i.test(k)) plano(v, '', out);
    else if (!(k in out)) out[k] = v;
  }
  return out;
}

export function zernioAVideos(dato, avisos = []) {
  const lista = Array.isArray(dato) ? dato : (dato.posts ?? dato.data ?? dato.items ?? dato.results ?? null);
  if (!Array.isArray(lista)) throw errorDatos('el JSON no trae una lista de posts (busqué «posts», «data», «items» o una lista suelta)');
  const videos = [];
  let descartadas = 0;
  lista.forEach((crudo, k) => {
    if (!crudo || typeof crudo !== 'object') { descartadas++; return; }
    const p = plano(crudo);
    const tomar = (claves) => { for (const c of claves) if (p[c] !== undefined && p[c] !== null) return p[c]; return null; };
    const v = { fila: k + 1, fuentes: {} };
    v.fecha = leerFecha(tomar(ZERNIO.fecha)) ?? (tomar(ZERNIO.fecha) ? String(tomar(ZERNIO.fecha)) : null);
    for (const c of ['titulo', 'enlace', 'id']) { const x = tomar(ZERNIO[c]); v[c] = x === null ? null : String(x); }
    for (const c of ['vistas', 'alcance', 'likes', 'comentarios', 'compartidos', 'guardados', 'duracion_s', 'seguidores_nuevos', 'visitas_perfil']) v[c] = leerNumero(tomar(ZERNIO[c]));
    // Zernio da los tiempos en milisegundos y la finalización de 0 a 1.
    const tp = leerNumero(tomar(ZERNIO.tiempo_promedio_ms));
    const tt = leerNumero(tomar(ZERNIO.tiempo_total_ms));
    v.tiempo_promedio_s = tp === null ? null : redondear(tp / 1000);
    v.tiempo_total_s = tt === null ? null : redondear(tt / 1000);
    const comp = leerNumero(tomar(ZERNIO.completo));
    v.completo_pct = comp === null ? null : redondear(comp <= 1 ? comp * 100 : comp);
    const fuentes = crudo.impressionSources ?? crudo.analytics?.impressionSources ?? crudo.metrics?.impressionSources ?? null;
    if (fuentes && typeof fuentes === 'object') {
      const pares = Array.isArray(fuentes) ? fuentes.map((f) => [f.source ?? f.name ?? f.type, f.value ?? f.percentage ?? f.share]) : Object.entries(fuentes);
      for (const [nom, val] of pares) {
        const n = leerNumero(val);
        if (n === null || nom === undefined) continue;
        const limpio = normal(String(nom).replace(/([a-z])([A-Z])/g, '$1 $2'));
        v.fuentes[FUENTES[limpio] ?? limpio.replace(/\s+/g, '_')] = redondear(n <= 1 ? n * 100 : n);
      }
    }
    if (v.vistas === null) { descartadas++; return; }
    videos.push(v);
  });
  if (descartadas) avisos.push(`descarté ${descartadas} post(s) del JSON sin vistas que pudiera leer`);
  if (videos.length && videos.every((v) => v.vistas === 0)) avisos.push('todos los posts salen con 0 vistas: Zernio tarda de 24 a 48 horas en traer métricas; vuelve a pedirlas más tarde');
  return videos;
}

// ---- Entrada principal ----------------------------------------------------------------------------------------

/** Lee un archivo (ruta) y devuelve el resultado normalizado. Lanza errores con codigo 1 (datos) o 2 (uso). */
export function leerArchivo(ruta) {
  if (!fs.existsSync(ruta)) { const e = new Error(`no existe el archivo ${ruta}`); e.codigo = 2; throw e; }
  const buf = fs.readFileSync(ruta);
  const avisos = [];
  const ext = (ruta.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase();
  if (ext === 'xls') throw errorDatos('el formato .xls viejo no lo leo: guárdalo como .xlsx o .csv');
  if (ext === 'xlsx' || (buf.length > 4 && buf.readUInt32LE(0) === 0x04034b50)) {
    const hojas = leerXlsx(buf);
    let contenido = null;
    let seguidores = null;
    const resumen = [];
    for (const h of hojas) {
      const t = contenido ? null : tablaAVideos(h.filas, avisos);
      if (t) { contenido = { ...t, hoja: h.nombre }; continue; }
      const s = tablaASeguidores(h.filas);
      if (s && !seguidores) { seguidores = { hoja: h.nombre, filas: s }; continue; }
      resumen.push(h.nombre);
    }
    return armar('studio-xlsx', contenido, seguidores, resumen, avisos);
  }
  const texto = buf.toString('utf8');
  if (ext === 'json' || /^\s*[[{]/.test(texto)) {
    let dato;
    try { dato = JSON.parse(texto); } catch { throw errorDatos('el archivo parece JSON pero no se puede leer (¿está cortado?)'); }
    if (!dato || typeof dato !== 'object') throw errorDatos('no es un objeto JSON: espero la lista de posts de Zernio');
    const videos = zernioAVideos(dato, avisos);
    return armar('zernio-json', { videos, reconocidas: [], ignoradas: [] }, null, [], avisos);
  }
  const filas = partirCsv(texto);
  const t = tablaAVideos(filas, avisos);
  const s = t ? null : tablaASeguidores(filas);
  return armar('studio-csv', t, s ? { hoja: null, filas: s } : null, [], avisos);
}

function armar(fuente, contenido, seguidores, resumen, avisos) {
  if (!contenido && seguidores) {
    avisos.push('este archivo es el de seguidores: sirve para saber edad, países y horas, pero para medir videos necesito el de contenido');
  }
  if (!contenido && !seguidores) {
    throw errorDatos('no encontré una columna de vistas («Views», «Vistas», «Video views»…) en los primeros renglones. Pásame el archivo de contenido del export de TikTok Studio o el JSON de Zernio.');
  }
  const videos = contenido?.videos ?? [];
  if (contenido && !videos.length) avisos.push('la tabla de contenido no trae ningún video con vistas');
  if (videos.length && videos.every((v) => !v.fecha)) avisos.push('no encontré la fecha de cada video: sin fecha no puedo dejar fuera los de menos de 48 horas');
  if (videos.some((v) => v.fuentes.hashtag !== undefined)) avisos.push('el archivo trae la fuente «Hashtag», que TikTok ya no muestra: puede ser un export viejo');
  avisos.push('TikTok Studio guarda unos 60 días de datos por video: exporta cada mes y guarda el archivo, lo que sale de esa ventana no se recupera');
  return {
    fuente,
    hoja: contenido?.hoja ?? null,
    videos,
    columnas_reconocidas: contenido?.reconocidas ?? [],
    columnas_ignoradas: contenido?.ignoradas ?? [],
    seguidores,
    otras_hojas: resumen,
    avisos,
  };
}

const AYUDA = `leer-export.mjs: limpia tu export de TikTok Studio o la analítica de Zernio

Uso:
  node leer-export.mjs --archivo <export.csv|export.xlsx|zernio.json> [--salida numeros.json] [--json]

Lee:
  · CSV o XLSX de TikTok Studio (tiktok.com → TikTok Studio → Analytics → Export Data, en computadora).
  · JSON con la analítica de posts que Claude trajo de Zernio.
Columnas por nombre, en español o inglés: fecha, título, enlace, vistas, alcance, likes, comentarios, compartidos,
guardados, tiempo promedio, tiempo total, vio completo, duración, seguidores nuevos, visitas al perfil y fuentes de
tráfico (Para ti, Siguiendo, Perfil, Búsqueda, Sonido, Mensajes, Otros; las que no conozca se guardan con su nombre).
El archivo de seguidores se separa del de contenido.

--salida guarda el resultado en un archivo JSON (lo lee diagnosticar.mjs).

Salida: 0 = ok · 1 = no encontré vistas o el archivo está dañado · 2 = error de uso.`;

function main(argv) {
  const a = { json: false };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x === '--help' || x === '-h') { process.stdout.write(AYUDA + '\n'); return 0; }
    if (x === '--json') a.json = true;
    else if (x === '--archivo' || x === '--salida') {
      const v = argv[++i];
      if (!v || v.startsWith('--')) return uso(`${x} necesita un valor`);
      a[x.slice(2)] = v;
    } else return uso(`opción desconocida: ${x}`);
  }
  if (!a.archivo) return uso('falta --archivo');
  let r;
  try { r = leerArchivo(a.archivo); } catch (e) {
    process.stderr.write(`${e.codigo === 2 ? 'Error' : 'No pasa'}: ${e.message}\n`);
    return e.codigo ?? 1;
  }
  if (a.salida) fs.writeFileSync(a.salida, JSON.stringify(r, null, 2) + '\n');
  if (a.json) process.stdout.write(JSON.stringify(r, null, 2) + '\n');
  else {
    const l = [`Fuente: ${r.fuente}${r.hoja ? ` (hoja «${r.hoja}»)` : ''}`, `Videos leídos: ${r.videos.length}`];
    if (r.columnas_reconocidas.length) l.push(`Columnas que entendí: ${r.columnas_reconocidas.join(', ')}`);
    if (r.columnas_ignoradas.length) l.push(`Columnas que no uso: ${r.columnas_ignoradas.join(', ')}`);
    if (r.seguidores) l.push(`Seguidores: ${r.seguidores.filas.length} renglones aparte`);
    for (const av of r.avisos) l.push(`Aviso: ${av}`);
    if (a.salida) l.push(`Guardado en ${a.salida}`);
    process.stdout.write(l.join('\n') + '\n');
  }
  return 0;
}

function uso(msg) {
  process.stderr.write(`Error: ${msg}\nPrueba con --help.\n`);
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) process.exitCode = main(process.argv.slice(2));
