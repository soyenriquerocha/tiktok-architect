#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// diagnosticar.mjs: hace las cuentas de la lectura semanal de TikTok. Mide cada video contra la mediana propia de la
// cuenta (no contra cifras ajenas), deja fuera los de menos de 48 horas, calcula guardados y compartidos por mil
// vistas y el peso de «Para ti» y de Búsqueda, marca los videos a rehacer y revisa si hay una racha que justifique
// sospechar una restricción. Las referencias públicas salen como orientación, nunca como meta. Solo librería
// estándar, sin red.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { leerArchivo } from './leer-export.mjs';

// Un video no se mide antes de 48 horas: TikTok y Zernio tardan en asentar los números (Zernio dice 24 a 48 h).
export const HORAS_MINIMAS = 48;
// Ganador: 1,5 veces la mediana propia o más. Punto de partida propio, el mismo que usa armar-lote.mjs: por debajo de
// eso la diferencia suele ser el vaivén normal de una cuenta chica. Ajústalo con tus números.
export const GANADOR = 1.5;
// Videos ganadores que se proponen para rehacer: más de tres en una semana no caben en un lote de media jornada.
export const MAX_REHACER = 3;
// Sospecha de restricción (criterio propio): de los últimos 12 videos medibles, 8 o más por debajo de 1/5 de la
// mediana de referencia. Es relativo a la cuenta para que sirva igual con 300 que con 30,000 vistas: quedarse en
// pocas vistas casi siempre es gancho o tema, no castigo, así que la vara es alta a propósito.
export const RACHA_VENTANA = 12;
export const RACHA_MINIMO = 8;
export const RACHA_FRACCION = 0.2;
// Para la referencia de la racha se usan los videos anteriores a esos 12 si hay al menos 6; con menos, la mediana de
// todos (y la confianza baja), porque una racha mala hunde su propia mediana.
const REFERENCIA_MIN = 6;
// Peso de «Para ti» bajo: si en la mitad de tus videos menos de la mitad de las vistas llega por «Para ti», TikTok casi
// no te está probando con gente nueva. 50 % es un punto de partida propio.
export const PARA_TI_BAJO = 50;
// Búsqueda baja: menos de 5 % de las vistas por búsqueda en la mediana. Propio: con la palabra clave dicha, escrita y
// en la descripción, la búsqueda suele aportar algo; si no aparece, vale revisar la palabra.
export const BUSQUEDA_BAJA = 5;
// Escala de confianza de este script según videos medibles (propia: 20 videos son unas 5 a 7 semanas a 3-4 por semana).
const CONFIANZA = [[20, 'alta'], [10, 'media'], [5, 'baja'], [0, 'sin patrón']];
// Tramos de duración para comparar «vio completo» solo entre videos parecidos (corte de 60 s porque ahí cambian
// alcance y cobro).
const TRAMOS = [[20, 'menos de 20 s'], [60, '20 a 60 s'], [Infinity, 'más de 60 s']];

// Referencias públicas para orientarse (no metas). Muestra chica de 58 creadores y 572 posts, septiembre de 2026.
export const REFERENCIAS = {
  fuente: 'Guía de analítica de TokConnect, muestra de 58 creadores y 572 posts (septiembre de 2026)',
  likes_por_mil: 45.3,
  guardados_por_mil: 3.5,
  compartidos_por_mil: 1.4,
  comentarios_por_mil: 0.53,
  vistas_sobre_seguidores: [
    { desde: 10000, hasta: 100000, pct: 30 },
    { desde: 100000, hasta: 1000000, pct: 7 },
    { desde: 1000000, hasta: Infinity, pct: 3.5 },
  ],
  nota: 'Muestra chica: sirve para orientarte, no para juzgarte. Tu vara es tu propia mediana.',
};

const red = (x, d = 2) => (x === null || x === undefined || !Number.isFinite(x) ? null : Math.round(x * 10 ** d) / 10 ** d);
export const mediana = (xs) => {
  const s = xs.filter((x) => x !== null && x !== undefined && Number.isFinite(x)).sort((a, b) => a - b);
  if (!s.length) return null;
  const k = Math.floor(s.length / 2);
  return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2;
};
const porMil = (n, vistas) => (n === null || n === undefined || !vistas ? null : red((n / vistas) * 1000));
const tramo = (d) => (d === null || d === undefined ? null : TRAMOS.find(([t]) => d < t)[1]);
const confianza = (n) => CONFIANZA.find(([m]) => n >= m)[1];

function horasEntre(fecha, hoy) {
  const f = Date.parse(`${fecha}T12:00:00Z`);
  return Number.isFinite(f) ? (hoy - f) / 3600000 : null;
}

/**
 * Diagnóstico. `datos` es la salida de leer-export.mjs. `opciones`: { hoy (ms), seguidores }.
 */
export function diagnosticar(datos, opciones = {}) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos) || !Array.isArray(datos.videos)) {
    const e = new Error('no es un objeto JSON con «videos»: pásame la salida de leer-export.mjs');
    e.codigo = 1;
    throw e;
  }
  const hoy = opciones.hoy ?? Date.now();
  const avisos = [];
  const excluidos = [];
  const medibles = [];
  for (const v of datos.videos) {
    if (!v || typeof v !== 'object' || typeof v.vistas !== 'number') continue;
    const fecha = typeof v.fecha === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v.fecha) ? v.fecha.slice(0, 10) : null;
    const h = fecha ? horasEntre(fecha, hoy) : null;
    // Con la fecha sin hora se toma el mediodía: un video de hoy o de ayer siempre queda fuera.
    if (h !== null && h < HORAS_MINIMAS) { excluidos.push({ fila: v.fila, fecha, motivo: `tiene menos de ${HORAS_MINIMAS} horas` }); continue; }
    medibles.push({ ...v, fecha });
  }
  if (!medibles.length) {
    const e = new Error(excluidos.length ? `todos los videos tienen menos de ${HORAS_MINIMAS} horas: vuelve a medir en dos días` : 'no hay ningún video con vistas para medir');
    e.codigo = 1;
    throw e;
  }
  if (medibles.some((v) => !v.fecha)) avisos.push('hay videos sin fecha: los medí, pero no sé si tienen 48 horas');

  const med = mediana(medibles.map((v) => v.vistas));
  const seguidores = opciones.seguidores ?? null;
  const videos = medibles.map((v) => ({
    fila: v.fila,
    fecha: v.fecha,
    titulo: v.titulo ?? null,
    enlace: v.enlace ?? null,
    vistas: v.vistas,
    veces_mediana: med ? red(v.vistas / med) : null,
    vistas_sobre_seguidores_pct: seguidores ? red((v.vistas / seguidores) * 100, 1) : null,
    guardados_por_mil: porMil(v.guardados, v.vistas),
    compartidos_por_mil: porMil(v.compartidos, v.vistas),
    comentarios_por_mil: porMil(v.comentarios, v.vistas),
    likes_por_mil: porMil(v.likes, v.vistas),
    para_ti_pct: v.fuentes?.para_ti ?? null,
    busqueda_pct: v.fuentes?.busqueda ?? null,
    completo_pct: v.completo_pct ?? null,
    duracion_s: v.duracion_s ?? null,
    tramo: tramo(v.duracion_s ?? null),
    ganador: med ? v.vistas / med >= GANADOR : false,
  }));

  const ganadores = videos.filter((v) => v.ganador).sort((a, b) => b.veces_mediana - a.veces_mediana);
  const rehacer = ganadores.slice(0, MAX_REHACER).map((v) => ({ fila: v.fila, titulo: v.titulo, enlace: v.enlace, veces_mediana: v.veces_mediana }));

  const restriccion = revisarRacha(videos);
  const cuellos = buscarCuellos(videos);

  const cuenta = {
    videos_medibles: videos.length,
    excluidos_48h: excluidos.length,
    mediana_vistas: med,
    ganadores: ganadores.length,
    guardados_por_mil: mediana(videos.map((v) => v.guardados_por_mil)),
    compartidos_por_mil: mediana(videos.map((v) => v.compartidos_por_mil)),
    comentarios_por_mil: mediana(videos.map((v) => v.comentarios_por_mil)),
    likes_por_mil: mediana(videos.map((v) => v.likes_por_mil)),
    para_ti_pct: mediana(videos.map((v) => v.para_ti_pct)),
    busqueda_pct: mediana(videos.map((v) => v.busqueda_pct)),
    vistas_sobre_seguidores_pct: seguidores && med ? red((med / seguidores) * 100, 1) : null,
    completo_por_tramo: Object.fromEntries(TRAMOS.map(([, n]) => [n, mediana(videos.filter((v) => v.tramo === n).map((v) => v.completo_pct))])),
  };
  const refSeg = seguidores ? REFERENCIAS.vistas_sobre_seguidores.find((r) => seguidores >= r.desde && seguidores < r.hasta) ?? null : null;
  if (!seguidores) avisos.push('sin --seguidores no calculo vistas sobre seguidores');
  else if (!refSeg) avisos.push('no hay referencia pública de vistas sobre seguidores para cuentas de menos de 10,000: usa solo tu mediana');

  return {
    hoy: new Date(hoy).toISOString().slice(0, 10),
    confianza: confianza(videos.length),
    cuenta,
    videos: videos.sort((a, b) => (b.veces_mediana ?? 0) - (a.veces_mediana ?? 0)),
    ganadores: ganadores.map((v) => v.fila),
    rehacer,
    restriccion,
    cuellos,
    excluidos,
    referencias: { ...REFERENCIAS, vistas_sobre_seguidores: refSeg },
    avisos: [...avisos, ...(datos.avisos ?? []).filter((x) => typeof x === 'string')],
  };
}

function revisarRacha(videos) {
  const conFecha = videos.filter((v) => v.fecha).sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (conFecha.length < RACHA_VENTANA) {
    return { evaluada: false, sospecha: false, nota: `hacen falta ${RACHA_VENTANA} videos medibles con fecha para revisar una racha; hay ${conFecha.length}. Pocas vistas casi siempre es gancho o tema, no castigo.` };
  }
  const ultimos = conFecha.slice(-RACHA_VENTANA);
  const anteriores = conFecha.slice(0, -RACHA_VENTANA);
  const usaAnteriores = anteriores.length >= REFERENCIA_MIN;
  const referencia = mediana((usaAnteriores ? anteriores : conFecha).map((v) => v.vistas));
  const umbral = referencia * RACHA_FRACCION;
  const bajo = ultimos.filter((v) => v.vistas < umbral).length;
  const sospecha = bajo >= RACHA_MINIMO;
  return {
    evaluada: true,
    sospecha,
    bajo_umbral: bajo,
    de: RACHA_VENTANA,
    referencia_vistas: referencia,
    umbral_vistas: red(umbral, 0),
    referencia_de: usaAnteriores ? `los ${anteriores.length} videos anteriores` : 'todos los videos (confianza baja: la racha hunde su propia mediana)',
    nota: sospecha
      ? `${bajo} de tus últimos ${RACHA_VENTANA} videos quedaron bajo 1/5 de tu mediana de referencia. Revisa en TikTok Studio si algún video tiene una falta de Normas o si sale «no elegible para Para ti», y pasa Content Check Lite antes de subir el siguiente.`
      : `No hay racha que haga pensar en una restricción (${bajo} de ${RACHA_VENTANA} bajo 1/5 de tu mediana). Lo que toca revisar es gancho, tema y constancia.`,
  };
}

function buscarCuellos(videos) {
  const out = [];
  const pt = videos.map((v) => v.para_ti_pct).filter((x) => x !== null);
  if (pt.length >= 3 && mediana(pt) < PARA_TI_BAJO) {
    out.push({ id: 'para-ti-bajo', mensaje: `En la mitad de tus videos menos del ${PARA_TI_BAJO} % de las vistas llega por «Para ti» (mediana ${red(mediana(pt), 1)} %). TikTok casi no te prueba con gente nueva: trabaja los primeros segundos y un solo tema.` });
  }
  const bq = videos.map((v) => v.busqueda_pct).filter((x) => x !== null);
  if (bq.length >= 3 && mediana(bq) < BUSQUEDA_BAJA) {
    out.push({ id: 'busqueda-baja', mensaje: `La búsqueda te trae menos del ${BUSQUEDA_BAJA} % de las vistas (mediana ${red(mediana(bq), 1)} %). Revisa que la palabra clave se diga, salga en pantalla y vaya en la descripción (skill palabra-clave).` });
  }
  const gp = mediana(videos.map((v) => v.guardados_por_mil));
  if (gp !== null && gp < REFERENCIAS.guardados_por_mil) {
    out.push({ id: 'guardados-bajos', mensaje: `Tus guardados (${gp} por mil vistas) están bajo la referencia pública de ${REFERENCIAS.guardados_por_mil} por mil. Es orientación de una muestra chica: prueba temas que la gente quiera volver a ver (pasos, listas, recetas).` });
  }
  const cp = mediana(videos.map((v) => v.compartidos_por_mil));
  if (cp !== null && cp < REFERENCIAS.compartidos_por_mil) {
    out.push({ id: 'compartidos-bajos', mensaje: `Tus compartidos (${cp} por mil vistas) están bajo la referencia pública de ${REFERENCIAS.compartidos_por_mil} por mil. Orientación, no meta: piensa en a quién le mandaría alguien tu video.` });
  }
  const ganadores = videos.filter((v) => v.ganador).length;
  if (videos.length >= 5 && ganadores === 0) {
    out.push({ id: 'sin-ganadores', mensaje: `Ningún video llegó a ${GANADOR} veces tu mediana: tus resultados están parejos. Prueba aperturas de familias distintas para encontrar qué despega.` });
  }
  return out;
}

const AYUDA = `diagnosticar.mjs: qué repetir y por qué te quedas en pocas vistas

Uso:
  node diagnosticar.mjs --numeros <numeros.json> [--seguidores N] [--hoy AAAA-MM-DD] [--json]
  node diagnosticar.mjs --archivo <export.csv|.xlsx|zernio.json> [...]

--numeros   la salida de leer-export.mjs (--salida numeros.json).
--archivo   el export directo (se lee con leer-export.mjs).
--seguidores tus seguidores de hoy, para vistas sobre seguidores.
--hoy       fecha de corte para la regla de ${HORAS_MINIMAS} horas (por defecto, hoy).

Calcula: veces tu mediana de vistas, guardados, compartidos, comentarios y likes por mil vistas, peso de «Para ti» y
de Búsqueda, «vio completo» por tramo de duración (menos de 20 s, 20 a 60 s, más de 60 s).
Ganador: ${GANADOR} veces tu mediana o más (se proponen hasta ${MAX_REHACER} para rehacer).
Sospecha de restricción: ${RACHA_MINIMO} o más de tus últimos ${RACHA_VENTANA} videos bajo 1/5 de tu mediana de referencia.
Las referencias públicas son orientación de una muestra chica, no metas.

Salida: 0 = ok · 1 = no hay videos medibles o el JSON no sirve · 2 = error de uso.`;

function main(argv) {
  const a = { json: false };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x === '--help' || x === '-h') { process.stdout.write(AYUDA + '\n'); return 0; }
    if (x === '--json') { a.json = true; continue; }
    if (['--numeros', '--archivo', '--seguidores', '--hoy'].includes(x)) {
      const v = argv[++i];
      if (!v || v.startsWith('--')) return uso(`${x} necesita un valor`);
      a[x.slice(2)] = v;
      continue;
    }
    return uso(`opción desconocida: ${x}`);
  }
  if (!a.numeros && !a.archivo) return uso('falta --numeros o --archivo');
  let hoy;
  if (a.hoy) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(a.hoy) || !Number.isFinite(Date.parse(`${a.hoy}T12:00:00Z`)) || new Date(`${a.hoy}T12:00:00Z`).toISOString().slice(0, 10) !== a.hoy) return uso(`--hoy no es una fecha válida (AAAA-MM-DD): ${a.hoy}`);
    hoy = Date.parse(`${a.hoy}T23:59:59Z`);
  }
  let seguidores = null;
  if (a.seguidores !== undefined) {
    if (!/^\d+$/.test(a.seguidores) || +a.seguidores <= 0) return uso('--seguidores va como entero positivo, sin comas («12000»)');
    seguidores = +a.seguidores;
  }
  let datos;
  try {
    if (a.archivo) datos = leerArchivo(a.archivo);
    else {
      if (!fs.existsSync(a.numeros)) return uso(`no existe ${a.numeros}`);
      try { datos = JSON.parse(fs.readFileSync(a.numeros, 'utf8')); } catch { throw Object.assign(new Error('no es un JSON válido'), { codigo: 1 }); }
    }
    const r = diagnosticar(datos, { hoy, seguidores });
    if (a.json) process.stdout.write(JSON.stringify(r, null, 2) + '\n');
    else process.stdout.write(texto(r) + '\n');
    return 0;
  } catch (e) {
    if (e.codigo === undefined) throw e;
    process.stderr.write(`${e.codigo === 2 ? 'Error' : 'No pasa'}: ${e.message}\n`);
    return e.codigo;
  }
}

function texto(r) {
  const c = r.cuenta;
  const l = [`Lectura al ${r.hoy} · ${c.videos_medibles} videos medibles (${c.excluidos_48h} fuera por tener menos de ${HORAS_MINIMAS} h) · confianza ${r.confianza}`,
    `Tu mediana de vistas: ${c.mediana_vistas}`,
    `Ganadores (${GANADOR}× tu mediana o más): ${c.ganadores}`];
  for (const v of r.rehacer) l.push(`  Rehacer: fila ${v.fila} · ${v.titulo ?? v.enlace ?? 'sin título'} · ${v.veces_mediana}×`);
  l.push(`Restricción: ${r.restriccion.nota}`);
  for (const k of r.cuellos) l.push(`Cuello: ${k.mensaje}`);
  for (const a of r.avisos) l.push(`Aviso: ${a}`);
  return l.join('\n');
}

function uso(msg) {
  process.stderr.write(`Error: ${msg}\nPrueba con --help.\n`);
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) process.exitCode = main(process.argv.slice(2));
