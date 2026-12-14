#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// umbrales.mjs: dice qué formas de cobrar en TikTok podrían aplicarte según país, edad, tipo de cuenta y tus números,
// y cuánto te falta para cada umbral publicado. Cada umbral lleva su fuente y fecha. Responde «cumples», «no cumples»
// o «no se sabe en tu país», siempre «según lo publicado; confírmalo en TikTok Studio > Monetización». Nunca calcula
// dinero ni pago por vista: TikTok no publica tarifas. Solo librería estándar, sin red.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

// Países donde opera Creator Rewards según las fuentes de 2026 (lista de blogs, no de TikTok: por eso se confirma en
// Studio). México es el único de habla hispana.
export const PAISES_REWARDS = ['US', 'GB', 'DE', 'FR', 'JP', 'KR', 'BR', 'MX'];
// Duración mínima de un video que cuenta para Creator Rewards (un minuto o más).
export const MIN_SEGUNDOS_REWARDS = 60;
// Ventana de días para «vistas en 30 días» y para el video reciente de afiliados (180 días).
const DIAS_VISTAS = 30;
const DIAS_AFILIADOS = 180;

const CONFIRMA = 'según lo publicado; confírmalo en TikTok Studio > Monetización';

// Tabla de umbrales. null en un requisito = TikTok no publica la cifra. «paises: null» = sin lista pública.
export const UMBRALES = [
  {
    id: 'creator_rewards', nombre: 'Creator Rewards (pago por videos de un minuto o más)',
    edad: 18, seguidores: 10000, vistas30: 100000, videos_largos: 1, paises: PAISES_REWARDS, no_empresa: true,
    fuente: 'Newsroom de TikTok (2024-03-18); México: Bloomberg Línea y Expansión (2025-10-01); países: resumen de fuentes de 2026 (2026-07-26)',
    nota: 'Solo videos originales de un minuto o más; no cuentan anuncios, contenido patrocinado, duetos, stitches ni fotos. En México pide cuenta personal y pública.',
  },
  {
    id: 'tiktok_one', nombre: 'TikTok One (colaboraciones con marcas)',
    edad: 18, seguidores: 1000, paises: null,
    fuente: 'Centro de ayuda de TikTok for Business (actualizado en julio de 2026)',
    nota: 'No hay lista pública de países: usa «Comprobar elegibilidad» en TikTok Studio. Cada proyecto puede pedir más.',
  },
  {
    id: 'live', nombre: 'Transmitir en LIVE',
    edad: 18, seguidores: null, paises: null,
    fuente: 'Newsroom de TikTok (2024-05-24), lo más reciente oficial',
    nota: 'TikTok pide un mínimo de seguidores que no publica y que prueba con valores distintos: revisa en la app si ya tienes LIVE.',
  },
  {
    id: 'regalos_live', nombre: 'Recompensas por regalos en LIVE',
    edad: 18, seguidores: 1000, paises: ['MX'],
    fuente: 'Expansión, 9 formas de cobrar en México (2025-10-03)',
    nota: 'Umbral de una nota de prensa para México, sin documento oficial enlazado.',
  },
  {
    id: 'afiliados_shop', nombre: 'Afiliados de TikTok Shop (comisión por vender productos de otros)',
    edad: 18, seguidores: 1000, video_reciente_dias: DIAS_AFILIADOS, paises: ['MX'],
    fuente: 'Expansión (2025-10-03); al lanzar Shop en 2025 la cifra reportada era 5,000',
    nota: 'Pide un video publicado en los últimos 180 días. Shop solo está confirmado en México y España entre países de habla hispana.',
  },
  {
    id: 'misiones_de_marca', nombre: 'Misiones de marca',
    edad: 18, seguidores: 1000, videos30: 3, vistas30: 1000, paises: ['MX'],
    fuente: 'Expansión (2025-10-03)',
    nota: 'Pide 3 videos y 1,000 vistas en los últimos 30 días, según la nota.',
  },
  {
    id: 'suscripciones', nombre: 'Suscripciones',
    edad: 18, seguidores: 10000, vistas30: 100000, paises: ['MX'],
    fuente: 'Expansión (2025-10-03)',
    nota: 'Pide 100,000 vistas en el último mes natural, según la nota.',
  },
  {
    id: 'regalos_videos', nombre: 'Regalos en videos',
    edad: 18, seguidores: 10000, paises: ['MX'],
    fuente: 'Expansión (2025-10-03)',
    nota: 'Umbral de una nota de prensa para México.',
  },
];

const EDADES = { 'menos de 16': 15, '16-17': 17, '18+': 18 };
const TIPOS = ['personal', 'creador', 'empresa'];

/** Saca vistas de 30 días, videos de más de un minuto y si hay video reciente de la salida de leer-export.mjs. */
export function contarDeVideos(videos, hoy) {
  const dias = (f) => (hoy - Date.parse(`${f}T12:00:00Z`)) / 86400000;
  const conFecha = videos.filter((v) => v && typeof v.fecha === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v.fecha));
  const ult30 = conFecha.filter((v) => dias(v.fecha.slice(0, 10)) <= DIAS_VISTAS && dias(v.fecha.slice(0, 10)) >= 0);
  return {
    vistas30: ult30.reduce((s, v) => s + (Number.isFinite(v.vistas) ? v.vistas : 0), 0),
    videos30: ult30.length,
    videos_largos30: ult30.filter((v) => Number.isFinite(v.duracion_s) && v.duracion_s >= MIN_SEGUNDOS_REWARDS).length,
    duraciones_conocidas: ult30.filter((v) => Number.isFinite(v.duracion_s)).length,
    video_reciente: conFecha.some((v) => dias(v.fecha.slice(0, 10)) <= DIAS_AFILIADOS),
    sin_fecha: videos.length - conFecha.length,
  };
}

/** Evalúa la tabla. p: { pais, edad, tipo, seguidores, vistas30, videos30, videos_largos30, video_reciente }. */
export function evaluar(p) {
  const res = [];
  for (const u of UMBRALES) {
    const req = [];
    const add = (que, cumple, falta = null) => req.push({ que, cumple, falta });
    // País
    if (u.paises === null) add('disponible en tu país', null);
    else if (!p.pais) add('disponible en tu país', null);
    else add(`disponible en tu país (${u.paises.join(', ')})`, u.paises.includes(p.pais) ? true : null);
    // Edad
    add(`${u.edad} años o más`, p.edad === null || p.edad === undefined ? null : p.edad >= u.edad);
    // Tipo de cuenta
    if (u.no_empresa) add('cuenta personal o de creador, no de empresa', p.tipo ? p.tipo !== 'empresa' : null);
    // Seguidores
    if (u.seguidores === null) add('mínimo de seguidores (TikTok no lo publica)', null);
    else if (p.seguidores === null || p.seguidores === undefined) add(`${u.seguidores.toLocaleString('en-US')} seguidores`, null);
    else add(`${u.seguidores.toLocaleString('en-US')} seguidores`, p.seguidores >= u.seguidores, p.seguidores >= u.seguidores ? null : u.seguidores - p.seguidores);
    if (u.vistas30) {
      if (p.vistas30 === null || p.vistas30 === undefined) add(`${u.vistas30.toLocaleString('en-US')} vistas en 30 días`, null);
      else add(`${u.vistas30.toLocaleString('en-US')} vistas en 30 días`, p.vistas30 >= u.vistas30, p.vistas30 >= u.vistas30 ? null : u.vistas30 - p.vistas30);
    }
    if (u.videos30) {
      if (p.videos30 === null || p.videos30 === undefined) add(`${u.videos30} videos en 30 días`, null);
      else add(`${u.videos30} videos en 30 días`, p.videos30 >= u.videos30, p.videos30 >= u.videos30 ? null : u.videos30 - p.videos30);
    }
    if (u.videos_largos) {
      if (p.videos_largos30 === null || p.videos_largos30 === undefined) add('videos de un minuto o más', null);
      else add('videos de un minuto o más', p.videos_largos30 >= u.videos_largos, p.videos_largos30 >= u.videos_largos ? null : u.videos_largos - p.videos_largos30);
    }
    if (u.video_reciente_dias) add(`un video en los últimos ${u.video_reciente_dias} días`, p.video_reciente ?? null);

    // La edad y el tipo de cuenta pesan primero (no dependen de crecer); después, un país fuera de la lista publicada
    // es «no se sabe en tu país», nunca «no cumples», aunque falten seguidores (las distancias se muestran igual).
    const algunNo = req.some((r) => r.cumple === false);
    const algunNulo = req.some((r) => r.cumple === null);
    const fijoNo = req.some((r) => r.cumple === false && /años|empresa/.test(r.que));
    const paisDesconocido = req[0].cumple === null && u.paises !== null && Boolean(p.pais);
    let estado;
    if (fijoNo) estado = 'no cumples';
    else if (paisDesconocido) estado = 'no se sabe en tu país';
    else if (algunNo) estado = 'no cumples';
    else if (algunNulo) estado = 'no se sabe';
    else estado = 'cumples';
    res.push({ id: u.id, nombre: u.nombre, estado, requisitos: req, fuente: u.fuente, nota: u.nota, confirma: CONFIRMA });
  }
  return res;
}

const AYUDA = `umbrales.mjs: qué formas de cobrar en TikTok podrían aplicarte y cuánto te falta

Uso:
  node umbrales.mjs --pais MX --edad 18+ --tipo creador --seguidores N [--vistas30 N] [--videos30 N]
                    [--videos-largos N] [--video-reciente si|no] [--numeros numeros.json] [--hoy AAAA-MM-DD] [--json]

--pais          código de 2 letras (MX, ES, CO, AR, CL, PE, US…).
--edad          «menos de 16», «16-17» o «18+» (si no lo sabes, no lo pases y sale «no se sabe»).
--tipo          personal, creador o empresa.
--seguidores    tus seguidores de hoy, entero sin comas.
--numeros       la salida de leer-export.mjs: de ahí salen vistas, videos y videos de un minuto o más de los
                últimos ${DIAS_VISTAS} días (lo que pases a mano gana).

Revisa: Creator Rewards, TikTok One, LIVE, regalos en LIVE, afiliados de TikTok Shop, misiones de marca,
suscripciones y regalos en videos. Cada uno: «cumples», «no cumples», «no se sabe» o «no se sabe en tu país».
No calcula dinero: TikTok no publica cuánto paga.

Salida: 0 = ok · 1 = el archivo de números no sirve · 2 = error de uso.`;

function main(argv) {
  const a = { json: false };
  const conValor = ['--pais', '--edad', '--tipo', '--seguidores', '--vistas30', '--videos30', '--videos-largos', '--video-reciente', '--numeros', '--hoy'];
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x === '--help' || x === '-h') { process.stdout.write(AYUDA + '\n'); return 0; }
    if (x === '--json') { a.json = true; continue; }
    if (conValor.includes(x)) {
      const v = argv[++i];
      if (v === undefined || v.startsWith('--')) return uso(`${x} necesita un valor`);
      a[x.slice(2)] = v;
      continue;
    }
    return uso(`opción desconocida: ${x}`);
  }
  const p = { pais: null, edad: null, tipo: null, seguidores: null, vistas30: null, videos30: null, videos_largos30: null, video_reciente: null };
  if (a.pais !== undefined) {
    if (!/^[A-Za-z]{2}$/.test(a.pais)) return uso('--pais va como código de 2 letras (MX, ES, CO…)');
    p.pais = a.pais.toUpperCase();
  }
  if (a.edad !== undefined && !/^\[?falta/i.test(a.edad)) {
    if (!(a.edad in EDADES)) return uso('--edad va como «menos de 16», «16-17» o «18+»');
    p.edad = EDADES[a.edad];
  }
  if (a.tipo !== undefined) {
    if (!TIPOS.includes(a.tipo)) return uso('--tipo va como personal, creador o empresa');
    p.tipo = a.tipo;
  }
  for (const [op, campo] of [['seguidores', 'seguidores'], ['vistas30', 'vistas30'], ['videos30', 'videos30'], ['videos-largos', 'videos_largos30']]) {
    if (a[op] === undefined) continue;
    if (!/^\d+$/.test(a[op])) return uso(`--${op} va como entero sin comas («10000»)`);
    p[campo] = +a[op];
  }
  if (a['video-reciente'] !== undefined) {
    if (!['si', 'sí', 'no'].includes(a['video-reciente'])) return uso('--video-reciente va como si o no');
    p.video_reciente = a['video-reciente'] !== 'no';
  }
  let hoy = Date.now();
  if (a.hoy !== undefined) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(a.hoy) || Number.isNaN(Date.parse(`${a.hoy}T12:00:00Z`)) || new Date(`${a.hoy}T12:00:00Z`).toISOString().slice(0, 10) !== a.hoy) return uso(`--hoy no es una fecha válida: ${a.hoy}`);
    hoy = Date.parse(`${a.hoy}T12:00:00Z`);
  }
  const avisos = [];
  if (a.numeros) {
    if (!fs.existsSync(a.numeros)) return uso(`no existe ${a.numeros}`);
    let d;
    try { d = JSON.parse(fs.readFileSync(a.numeros, 'utf8')); } catch { return noPasa(`${a.numeros} no es un JSON válido`); }
    const videos = Array.isArray(d) ? d : d && typeof d === 'object' ? d.videos : null;
    if (!Array.isArray(videos)) return noPasa('no es un objeto JSON con «videos»: usa la salida de leer-export.mjs');
    const c = contarDeVideos(videos, hoy);
    p.vistas30 ??= c.vistas30;
    p.videos30 ??= c.videos30;
    if (p.videos_largos30 === null && c.duraciones_conocidas) p.videos_largos30 = c.videos_largos30;
    if (p.videos_largos30 === null) avisos.push('el export no trae la duración de los videos: no sé cuántos duran un minuto o más');
    p.video_reciente ??= c.video_reciente;
    if (c.sin_fecha) avisos.push(`${c.sin_fecha} video(s) sin fecha no entraron en las cuentas de 30 días`);
    avisos.push('el export cubre unos 60 días: las vistas de 30 días salen de ahí; confírmalas en TikTok Studio');
  }
  if (p.edad !== null && p.edad < 16) avisos.push('con menos de 16 años TikTok no muestra tus videos en «Para ti» ni deja usar mensajes directos');
  const r = { perfil: p, formas: evaluar(p), dinero: null, nota_dinero: 'No calculo dinero: TikTok no publica cuánto paga por vista y dice que no todos los videos generan pago.', avisos };
  if (a.json) process.stdout.write(JSON.stringify(r, null, 2) + '\n');
  else {
    const l = [];
    for (const f of r.formas) {
      l.push(`${f.nombre}: ${f.estado}`);
      for (const q of f.requisitos) {
        if (q.falta) l.push(`  te faltan ${q.falta.toLocaleString('en-US')} para «${q.que}»`);
        else if (q.cumple === null) l.push(`  falta saber: «${q.que}»`);
      }
    }
    l.push(`(${CONFIRMA})`, r.nota_dinero);
    for (const x of avisos) l.push(`Aviso: ${x}`);
    process.stdout.write(l.join('\n') + '\n');
  }
  return 0;
}

function noPasa(msg) {
  process.stderr.write(`No pasa: ${msg}\n`);
  return 1;
}

function uso(msg) {
  process.stderr.write(`Error: ${msg}\nPrueba con --help.\n`);
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) process.exitCode = main(process.argv.slice(2));
