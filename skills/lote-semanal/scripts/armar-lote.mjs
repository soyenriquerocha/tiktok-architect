#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// armar-lote.mjs: revisa el lote de la semana contra las horas reales de la persona. Detecta ganadores en el
// historial (contra la mediana propia), revisa la mezcla de variaciones y temas nuevos de la tanda, que los videos de
// esta semana quepan en HORAS_SEMANA, que ningún pilar repita formato dos veces seguidas y propone una serie cuando
// un formato gana dos veces. Solo librería estándar, sin red.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

// Tamaño de la tanda de ideas: 8. Punto de partida propio: 8 ideas se escriben en media jornada y dan suficientes
// videos para comparar entre sí antes de decidir qué repetir. Ajústalo con tus números.
export const TANDA = 8;
// Variaciones de ganadores por tanda de 8: 3. Algo menos de la mitad repite lo que ya funcionó y el resto explora;
// si repites más, dejas de descubrir temas; si repites menos, desperdicias lo que ya sabes.
export const VARIACIONES = 3;
// Un video es ganador si hace 1,5 veces tu mediana de vistas o más: queda por encima del vaivén normal entre videos
// de una misma cuenta sin exigir un «viral». Punto de partida; ajústalo con tus números.
export const FACTOR_GANADOR = 1.5;
// Con menos de 5 videos medidos la mediana todavía no dice nada: no se declaran ganadores.
export const MIN_HISTORIAL = 5;
// Minutos por video si no traes los tuyos: 30 escribir, 30 grabar y 40 editar. Punto de partida propio; evolucionar
// lo cambia por tus tiempos reales.
export const MINUTOS_VIDEO = 100;
// Rango sostenible por semana para una cuenta chica, según el estudio de Buffer de 2025 (11.4M posts): pasar de 1 a
// 2-5 por semana es el salto que más rinde; más volumen sube el techo, no el promedio.
export const SEMANA_MIN = 3;
export const SEMANA_MAX = 5;
// Un video no se mide antes de 48 horas: antes las métricas de TikTok Studio todavía no están completas.
export const HORAS_PARA_MEDIR = 48;
// Una idea de menos de 5 palabras suele ser un tema («recetas fáciles»), no un video que se pueda grabar.
const IDEA_MIN = 5;

export const DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];
const DIAS_LARGOS = { lunes: 'lun', martes: 'mar', miercoles: 'mie', jueves: 'jue', viernes: 'vie', sabado: 'sab', domingo: 'dom' };
// Formatos de entrega (cómo se cuenta, no de qué trata). Si el tuyo no está, usa el más parecido.
export const FORMATOS = [
  'a-camara', 'voz-en-off', 'tomas-de-apoyo', 'vlog', 'pantalla-verde', 'lista-rapida', 'pov', 'reaccion', 'caso',
  'tutorial', 'carrusel',
];
export const TIPOS = ['variacion', 'nueva'];

const AYUDA = `armar-lote.mjs: revisa el lote de la semana contra tus horas reales

Uso:
  node armar-lote.mjs --lote <lote.json> [--horas <n>] [--videos <n>] [--marca memoria/marca.md] [--hoy AAAA-MM-DD] [--json]

lote.json:
  { "semana": "2026-12-14", "videos_semana": 3, "horas_semana": 5, "dia_grabacion": "mie",
    "pilares": ["recetas", "precios", "detrás del horno"],
    "historial": [ { "titulo": "…", "vistas": 820, "fecha": "2026-12-01", "formato": "a-camara", "pilar": "recetas" } ],
    "tanda": [ { "idea": "…", "pilar": "recetas", "formato": "tutorial", "tipo": "nueva", "dia": "vie", "minutos": 100 },
               { "idea": "…", "pilar": "precios", "formato": "a-camara", "tipo": "variacion", "de": "<título ganador>" } ] }

  La tanda son ${TANDA} ideas; las que traen «dia» son los videos de esta semana, y tienen que caer después del día de
  edición (el día siguiente a «dia_grabacion»): si grabas el miércoles, publicas vie, sab o dom. --marca lee la lista bajo
  «## Pilares» si el JSON no trae pilares. --horas y --videos pisan lo del JSON.

Reglas (puntos de partida propios; ajústalos con tus números):
  ganador = ${FACTOR_GANADOR} veces tu mediana de vistas o más (con ${MIN_HISTORIAL} videos medidos o más; los de menos de
  ${HORAS_PARA_MEDIR} h no cuentan) · tanda de ${TANDA} con ${VARIACIONES} variaciones si ya hay ganadores · ${MINUTOS_VIDEO} min por video si no
  traes los tuyos · ningún pilar con el mismo formato dos veces seguidas · nada se publica el día de edición o antes ·
  aviso fuera de ${SEMANA_MIN} a ${SEMANA_MAX} por semana.
  Formatos: ${FORMATOS.join(', ')}.

Salida: 0 = cabe y sin fallas (puede haber avisos) · 1 = con fallas (por ejemplo, no cabe en tus horas) · 2 = error de uso.`;

function salirUso(msg) {
  process.stderr.write(`Error: ${msg}\nPrueba con --help.\n`);
  process.exit(2);
}

const normalizar = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const contarPalabras = (s) => (String(s ?? '').match(/[\p{L}\p{N}]+/gu) || []).length;

export function dia(d) {
  const n = normalizar(d);
  if (DIAS.includes(n)) return n;
  return DIAS_LARGOS[n] ?? null;
}

export function mediana(nums) {
  const v = nums.filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

/** Lee la lista de «## Pilares» de memoria/marca.md. */
export function pilaresDeMarca(texto) {
  const m = String(texto ?? '').match(/^##\s*Pilares[^\n]*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/im);
  if (!m) return [];
  return m[1].split('\n').map((l) => l.match(/^\s*(?:[-*]|\d+[.)])\s+(.+?)\s*$/)?.[1]).filter(Boolean);
}

function fechaValida(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s ?? ''))) return null;
  const d = new Date(`${s}T12:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? null : d;
}

/** Revisa un lote. Devuelve { ok, fallas, avisos, sugerencias, ganadores, mediana, minutos, tope_minutos, semana, agenda }. */
export function revisar(lote, opciones = {}) {
  if (!lote || typeof lote !== 'object' || Array.isArray(lote)) {
    return { ok: false, fallas: ['no es un objeto JSON con «tanda»'], avisos: [], sugerencias: [], ganadores: [], semana: [] };
  }
  const fallas = [];
  const avisos = [];
  const sugerencias = [];
  const videos = opciones.videos ?? lote.videos_semana;
  const horas = opciones.horas ?? lote.horas_semana;
  if (!(Number.isInteger(videos) && videos >= 1 && videos <= 14)) fallas.push(`«videos_semana» tiene que ser un entero de 1 a 14 (trae «${videos}»)`);
  if (!(typeof horas === 'number' && Number.isFinite(horas) && horas >= 1 && horas <= 60)) fallas.push(`«horas_semana» tiene que ser un número de 1 a 60 (trae «${horas}»)`);
  if (Number.isInteger(videos) && (videos < SEMANA_MIN || videos > SEMANA_MAX)) {
    avisos.push(`${videos} videos por semana queda fuera de ${SEMANA_MIN} a ${SEMANA_MAX}: publicar más sube el techo (la probabilidad de un video que pegue), no el promedio; publicar menos da pocos datos para aprender`);
  }
  let pilares = Array.isArray(lote.pilares) ? lote.pilares.map(String) : [];
  if (!pilares.length && opciones.pilares) pilares = opciones.pilares;
  if (!pilares.length) avisos.push('sin pilares no reviso la rotación por tema; pásalos en «pilares» o con --marca');

  // Ganadores del historial contra la mediana propia.
  const hoy = opciones.hoy ? fechaValida(opciones.hoy) : null;
  const historial = Array.isArray(lote.historial) ? lote.historial : [];
  let recientes = 0;
  const medidos = historial.filter((h) => {
    if (!h || !Number.isFinite(h.vistas) || h.vistas < 0) return false;
    const f = fechaValida(h.fecha);
    if (hoy && f && (hoy - f) / 36e5 < HORAS_PARA_MEDIR) { recientes++; return false; }
    return true;
  });
  if (recientes) avisos.push(`${recientes} ${recientes === 1 ? 'video tiene' : 'videos tienen'} menos de ${HORAS_PARA_MEDIR} h: todavía no cuentan para elegir ganadores`);
  const descartados = historial.length - medidos.length - recientes;
  if (descartados) avisos.push(`${descartados} ${descartados === 1 ? 'fila del historial no trae' : 'filas del historial no traen'} «vistas» numéricas: no cuentan`);
  const med = medidos.length >= MIN_HISTORIAL ? mediana(medidos.map((h) => h.vistas)) : null;
  const ganadores = med === null ? [] : medidos.filter((h) => h.vistas >= FACTOR_GANADOR * med && h.vistas > 0)
    .map((h) => ({ titulo: String(h.titulo ?? ''), vistas: h.vistas, veces: Math.round((h.vistas / med) * 10) / 10, formato: h.formato ?? null, pilar: h.pilar ?? null }));
  if (historial.length && med === null) avisos.push(`con ${medidos.length} videos medidos todavía no hay mediana confiable (hacen falta ${MIN_HISTORIAL}): toda la tanda va como temas nuevos`);

  // Serie: un mismo formato que gana dos veces.
  const porFormato = {};
  for (const g of ganadores) if (g.formato) porFormato[g.formato] = (porFormato[g.formato] || 0) + 1;
  for (const [f, n] of Object.entries(porFormato)) {
    if (n >= 2) sugerencias.push(`el formato «${f}» ganó ${n} veces: vuélvelo una serie con nombre y día fijo`);
  }

  // La tanda.
  const tanda = Array.isArray(lote.tanda) ? lote.tanda : [];
  if (!tanda.length) fallas.push('la tanda no trae ideas');
  else if (tanda.length !== TANDA) avisos.push(`la tanda trae ${tanda.length} ideas; el punto de partida es ${TANDA}`);
  const titulosGanadores = new Set(ganadores.map((g) => normalizar(g.titulo)));
  let variaciones = 0;
  tanda.forEach((t, i) => {
    const q = `idea ${i + 1}`;
    if (!t || typeof t !== 'object') { fallas.push(`${q}: no es un objeto`); return; }
    const n = contarPalabras(t.idea);
    if (n < IDEA_MIN) avisos.push(`${q}: «${t.idea ?? ''}» tiene ${n} palabras; con menos de ${IDEA_MIN} suele ser un tema, no un video`);
    if (!TIPOS.includes(t.tipo)) fallas.push(`${q}: tipo «${t.tipo}» no válido; usa ${TIPOS.join(' o ')}`);
    if (!FORMATOS.includes(t.formato)) fallas.push(`${q}: formato «${t.formato}» desconocido; usa ${FORMATOS.join(', ')}`);
    if (pilares.length && !pilares.includes(t.pilar)) fallas.push(`${q}: el pilar «${t.pilar ?? ''}» no está en tus pilares (${pilares.join(', ')})`);
    if (t.dia !== undefined && t.dia !== null && !dia(t.dia)) fallas.push(`${q}: día «${t.dia}» no válido; usa ${DIAS.join(', ')}`);
    if (t.minutos !== undefined && t.minutos !== null && !(Number.isFinite(t.minutos) && t.minutos > 0)) {
      fallas.push(`${q}: «minutos» tiene que ser un número mayor que cero (trae «${t.minutos}»)`);
    }
    if (t.tipo === 'variacion') {
      variaciones++;
      if (!ganadores.length) avisos.push(`${q}: es variación pero todavía no hay ganadores medidos; trátala como tema nuevo`);
      else if (!titulosGanadores.has(normalizar(t.de))) avisos.push(`${q}: «de» («${t.de ?? ''}») no es ninguno de tus ganadores`);
    }
  });
  if (ganadores.length && tanda.length) {
    const esperadas = Math.round((tanda.length * VARIACIONES) / TANDA);
    if (variaciones !== esperadas) avisos.push(`la tanda trae ${variaciones} variaciones de ganadores; con ${tanda.length} ideas el punto de partida es ${esperadas}`);
  }

  // Los videos de esta semana: los que traen día.
  const semana = tanda.filter((t) => t && typeof t === 'object' && dia(t.dia))
    .map((t, i) => ({ ...t, dia: dia(t.dia), _i: i }))
    .sort((a, b) => DIAS.indexOf(a.dia) - DIAS.indexOf(b.dia) || a._i - b._i);
  if (tanda.length && !semana.length) fallas.push('ninguna idea trae «dia»: marca cuáles salen esta semana');
  if (Number.isInteger(videos) && semana.length > videos) fallas.push(`${semana.length} videos esta semana con ${videos} sostenibles: mejor ${videos} cumplidos que ${semana.length} prometidos`);
  else if (Number.isInteger(videos) && semana.length && semana.length < videos) avisos.push(`esta semana salen ${semana.length} de ${videos} videos`);
  const vistosDia = {};
  for (const s of semana) vistosDia[s.dia] = (vistosDia[s.dia] || 0) + 1;
  for (const [d, n] of Object.entries(vistosDia)) if (n > 1) avisos.push(`${n} videos el mismo día (${d}): repártelos para tener más días con algo nuevo`);
  const minutos = semana.reduce((a, s) => a + (Number.isFinite(s.minutos) && s.minutos > 0 ? s.minutos : MINUTOS_VIDEO), 0);
  const tope = typeof horas === 'number' && Number.isFinite(horas) ? Math.round(horas * 60) : null;
  if (tope !== null && minutos > tope) fallas.push(`${minutos} minutos de trabajo con ${horas} h (${tope} min): no cabe; quita un video o recorta minutos`);

  // Rotación: un pilar no repite formato la siguiente vez que aparece. Arranca con el último formato de cada pilar en
  // el historial (por fecha), para que el lunes no repita lo del viernes pasado.
  const ultimoFormato = {};
  for (const h of [...historial].filter((h) => h && h.pilar && h.formato && fechaValida(h.fecha))
    .sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)))) ultimoFormato[h.pilar] = h.formato;
  for (const s of semana) {
    if (s.pilar && ultimoFormato[s.pilar] && ultimoFormato[s.pilar] === s.formato) {
      fallas.push(`el pilar «${s.pilar}» repite el formato «${s.formato}» dos veces seguidas (${s.dia}, contando tu último video de ese pilar): cambia cómo lo cuentas`);
    }
    if (s.pilar) ultimoFormato[s.pilar] = s.formato;
  }
  if (pilares.length >= 2 && semana.length >= 3 && new Set(semana.map((s) => s.pilar)).size === 1) {
    avisos.push('toda la semana es del mismo pilar: rota al menos dos');
  }

  // Agenda de tareas: escribir el día antes de grabar y editar el día después.
  const dg = dia(lote.dia_grabacion);
  let agenda = null;
  if (dg) {
    const k = DIAS.indexOf(dg);
    agenda = { escribir: DIAS[(k + 6) % 7], grabar: dg, editar: DIAS[(k + 1) % 7] };
    // Un video no se publica antes de estar grabado y editado: en la semana de lunes a domingo, el día de publicar
    // tiene que caer después del día de edición. Si grabas el domingo, se edita el lunes siguiente y nada de esta
    // semana alcanza.
    const editarIdx = k + 1;
    const antes = semana.filter((s) => DIAS.indexOf(s.dia) <= editarIdx);
    if (antes.length) {
      const dias = [...new Set(antes.map((s) => s.dia))].join(', ');
      const despues = DIAS.slice(editarIdx + 1);
      fallas.push(`se publica ${dias} y el lote se graba el ${dg} y se edita el ${agenda.editar}: ese video todavía no estará listo. `
        + (despues.length ? `Publica después de editar (${despues.join(', ')}), graba antes en la semana` : 'Graba antes en la semana')
        + ' o deja este lote para la semana siguiente con sus días reales');
    }
  } else if (lote.dia_grabacion !== undefined && normalizar(lote.dia_grabacion) !== 'variable') {
    fallas.push(`«dia_grabacion» «${lote.dia_grabacion}» no válido; usa ${DIAS.join(', ')} o «variable»`);
  }

  return {
    ok: !fallas.length,
    fallas,
    avisos,
    sugerencias,
    mediana: med,
    ganadores,
    variaciones,
    minutos,
    tope_minutos: tope,
    semana: semana.map(({ _i, ...s }) => ({ ...s, minutos: Number.isFinite(s.minutos) && s.minutos > 0 ? s.minutos : MINUTOS_VIDEO })),
    agenda,
  };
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
    else if (a === '--lote') o.lote = valor();
    else if (a === '--horas') {
      const v = Number(valor().replace(',', '.'));
      if (!Number.isFinite(v)) salirUso('--horas tiene que ser un número');
      o.horas = v;
    } else if (a === '--videos') {
      const v = Number(valor());
      if (!Number.isInteger(v)) salirUso('--videos tiene que ser un entero');
      o.videos = v;
    } else if (a === '--marca') {
      const r = valor();
      try {
        o.pilares = pilaresDeMarca(fs.readFileSync(r, 'utf8'));
      } catch (e) {
        salirUso(`no pude leer ${r}: ${e.message}`);
      }
    } else if (a === '--hoy') {
      o.hoy = valor();
      if (!fechaValida(o.hoy)) salirUso(`--hoy «${o.hoy}» no es una fecha AAAA-MM-DD válida`);
    } else salirUso(`no conozco la opción «${a}»`);
  }
  if (!o.lote) salirUso('falta --lote');
  const r = revisar(leerJson(o.lote), o);
  if (o.json) process.stdout.write(JSON.stringify(r, null, 2) + '\n');
  else {
    const l = [`Semana: ${r.semana.length} videos · ${r.minutos ?? 0} minutos (caben ${r.tope_minutos ?? '¿?'})`];
    if (r.mediana !== null && r.mediana !== undefined) l.push(`Tu mediana: ${r.mediana} vistas · ganadores: ${r.ganadores.length}`);
    for (const s of r.semana) l.push(`  ${s.dia} · ${s.pilar ?? 'sin pilar'} · ${s.formato} · ${s.tipo} · ${s.idea}`);
    if (r.agenda) l.push(`Agenda: escribir ${r.agenda.escribir} · grabar ${r.agenda.grabar} · editar ${r.agenda.editar}`);
    l.push(r.ok ? 'Sin fallas.' : `Fallas (${r.fallas.length}):`);
    for (const f of r.fallas) l.push(`  - ${f}`);
    if (r.avisos.length) l.push(`Avisos (${r.avisos.length}):`);
    for (const a of r.avisos) l.push(`  · ${a}`);
    for (const s of r.sugerencias) l.push(`Sugerencia: ${s}`);
    process.stdout.write(l.join('\n') + '\n');
  }
  process.exit(r.ok ? 0 : 1);
}
