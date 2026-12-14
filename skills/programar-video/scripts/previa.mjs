#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// previa.mjs: revisa la publicación de un video ANTES de pedir el «sí». Comprueba que la privacidad la eligió la
// persona (de las opciones que da creator-info), que los dos flags de consentimiento sigan en false, que la fecha sea
// futura en su zona horaria, que la ficha de antes-de-subir no tenga bloqueos, que la duración quepa (3 s a 10 min) y
// que no se amontone con otros posts de la bitácora. Arma el texto de la vista previa que se le enseña. No publica ni
// usa red: publicar lo hace Claude con el conector, después del «sí». Solo librería estándar.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

// Si te pasan la ficha cruda de antes-de-subir (ficha.json y no revision.json), se revisa aquí con el mismo script de
// esa skill. Si la skill no está junto a esta (la copiaste sola), se pide revision.json.
let revisarFichaCruda = null;
try {
  ({ revisar: revisarFichaCruda } = await import(new URL('../../antes-de-subir/scripts/revisar-ficha.mjs', import.meta.url)));
} catch { revisarFichaCruda = null; }
// Campos que solo trae la ficha cruda de antes-de-subir.
const CAMPOS_FICHA_CRUDA = ['tipo_cuenta', 'pago_o_regalo', 'ia_realista', 'industria', 'musica', 'material_ajeno'];

// Duración que acepta Zernio para video en TikTok: de 3 segundos a 10 minutos.
export const DURACION_MIN_S = 3;
export const DURACION_MAX_S = 600;
// Espacio mínimo entre dos posts propios (propio): dos videos en la misma franja se reparten la primera ola de tu
// propia audiencia. Es aviso, no bloqueo; ajústalo con tu bitácora.
export const ESPACIO_MIN_HORAS = 4;
// Más de 3 posts el mismo día (propio): TikTok y Zernio tienen topes diarios por cuenta que no publican y una
// ráfaga se parece a spam. Aviso, no bloqueo.
export const MAX_POR_DIA = 3;
// Margen para «fecha futura»: programar a menos de 15 minutos no da tiempo de revisar ni de que el conector suba el
// video. Propio.
export const MARGEN_MIN = 15;

export const PRIVACIDADES = {
  PUBLIC_TO_EVERYONE: 'Todos',
  MUTUAL_FOLLOW_FRIENDS: 'Amigos (se siguen mutuamente)',
  FOLLOWER_OF_CREATOR: 'Seguidores',
  SELF_ONLY: 'Solo yo',
};
const MODOS = ['programar', 'borrador', 'ahora'];
const VIAS = ['zernio', 'api', 'manual'];

function errorDatos(msg) {
  const e = new Error(msg);
  e.codigo = 1;
  return e;
}

/** ¿La zona horaria es un valor IANA que Node reconoce? */
export function zonaValida(z) {
  if (typeof z !== 'string' || !z) return false;
  try { new Intl.DateTimeFormat('en-US', { timeZone: z }); return true; } catch { return false; }
}

function desfase(ms, zona) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: zona, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).filter((x) => x.type !== 'literal').map((x) => [x.type, +x.value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - ms;
}

/** «2026-12-15T19:00» en una zona IANA → milisegundos UTC. null si el texto no es fecha y hora. */
export function horaLocalAUtc(texto, zona) {
  const m = String(texto ?? '').trim().match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})$/);
  if (!m) return null;
  const [, a, me, d, h, mi] = m.map(Number);
  const ingenua = Date.UTC(a, me - 1, d, h, mi);
  const comprobar = new Date(ingenua);
  if (comprobar.getUTCMonth() !== me - 1 || comprobar.getUTCDate() !== d || h > 23 || mi > 59) return null;
  let utc = ingenua - desfase(ingenua, zona);
  utc = ingenua - desfase(utc, zona);
  return utc;
}

/** Lee de la bitácora las publicaciones programadas: «- AAAA-MM-DD · programar-video · programado AAAA-MM-DD HH:MM …». */
export function leerAgenda(texto, zona) {
  const out = [];
  for (const linea of String(texto ?? '').split(/\r?\n/)) {
    if (!/programar-video|publicado|programado/i.test(linea)) continue;
    const m = linea.match(/(?:programado|publicado)\s+(?:para\s+)?(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/i);
    if (!m) continue;
    const ms = horaLocalAUtc(`${m[1]}T${m[2]}`, zona);
    if (ms !== null) out.push({ ms, texto: `${m[1]} ${m[2]}` });
  }
  return out;
}

/** ¿Es la ficha cruda de antes-de-subir (ficha.json) y no su revisión (revision.json)? */
export function esFichaCruda(f) {
  return !!f && typeof f === 'object' && !Array.isArray(f) && !('bloqueos' in f) && !('ok' in f)
    && CAMPOS_FICHA_CRUDA.some((k) => k in f);
}

/**
 * ¿La ficha de antes-de-subir trae bloqueos? Acepta la salida de revisar-ficha.mjs (revision.json: { ok, bloqueos:
 * [{ regla, texto }] }), { bloquea: bool }, { pasa: bool } o { avisos: [{ nivel }] }. Si recibe la ficha cruda
 * (ficha.json), la revisa con revisar-ficha.mjs.
 */
export function bloqueosDeFicha(f) {
  if (!f || typeof f !== 'object' || Array.isArray(f)) return { valida: false, bloqueos: [] };
  if (esFichaCruda(f) && revisarFichaCruda) {
    const r = revisarFichaCruda(f);
    return { valida: true, cruda: true, bloqueos: r.bloqueos.map((b) => b.texto ?? b.regla ?? JSON.stringify(b)) };
  }
  const lista = [];
  if (Array.isArray(f.bloqueos)) lista.push(...f.bloqueos.map((b) => (typeof b === 'string' ? b : b?.texto ?? b?.mensaje ?? b?.regla ?? JSON.stringify(b))));
  if (Array.isArray(f.avisos)) for (const a of f.avisos) if (a && typeof a === 'object' && /bloque/i.test(String(a.nivel ?? a.tipo ?? ''))) lista.push(a.mensaje ?? a.regla ?? 'bloqueo sin texto');
  if (f.bloquea === true && !lista.length) lista.push('la ficha dice que algo bloquea');
  const valida = 'bloqueos' in f || 'bloquea' in f || Array.isArray(f.avisos) || 'pasa' in f || 'ok' in f;
  if ((f.pasa === false || f.ok === false) && !lista.length) lista.push('la ficha no pasó');
  return { valida, bloqueos: lista };
}

/**
 * Revisa el post. post: objeto de post.json. op: { ficha, hoy (ms), zona, bitacora (texto) }.
 */
export function revisar(post, op = {}) {
  if (!post || typeof post !== 'object' || Array.isArray(post)) throw errorDatos('no es un objeto JSON: espero el post.json del video');
  const fallos = [];
  const avisos = [];
  const hoy = op.hoy ?? Date.now();
  const modo = post.modo ?? 'programar';
  const via = post.via ?? 'zernio';
  if (!MODOS.includes(modo)) fallos.push(`«modo» tiene que ser ${MODOS.join(', ')}`);
  if (!VIAS.includes(via)) fallos.push(`«via» tiene que ser ${VIAS.join(', ')}`);
  const zona = post.zona ?? op.zona ?? null;

  // Consentimiento: en el archivo siempre en false. Se ponen en true solo en la llamada, después del «sí».
  for (const flag of ['content_preview_confirmed', 'express_consent_given']) {
    if (post[flag] === true) fallos.push(`«${flag}» está en true: solo se pone en true en la llamada al conector, después de tu «sí» a esta vista previa`);
    else if (post[flag] !== undefined && post[flag] !== false) fallos.push(`«${flag}» tiene que ser false (vale ${JSON.stringify(post[flag])})`);
  }

  // Video
  const dur = post.video?.duracion_s;
  if (typeof dur !== 'number' || !Number.isFinite(dur)) fallos.push('[FALTA: duración del video en segundos] («video.duracion_s»)');
  else if (dur < DURACION_MIN_S || dur > DURACION_MAX_S) fallos.push(`el video dura ${dur} s y por conector se aceptan de ${DURACION_MIN_S} s a ${DURACION_MAX_S / 60} min`);
  if (!post.video?.archivo && via !== 'manual') fallos.push('[FALTA: archivo del video] («video.archivo»)');

  // Texto
  const texto = typeof post.texto === 'string' ? post.texto : '';
  if (/\[FALTA/i.test(texto)) fallos.push('la descripción todavía trae un [FALTA: …]');
  if (!texto.trim()) avisos.push('la descripción está vacía: sin palabra clave escrita el video se encuentra menos en búsquedas');

  // Privacidad: la elige la persona de la lista de creator-info, sin opción marcada por defecto.
  const priv = post.privacidad ?? null;
  const opciones = Array.isArray(post.opciones_privacidad) ? post.opciones_privacidad : null;
  if (modo !== 'borrador' && via !== 'manual') {
    if (!opciones) fallos.push('[FALTA: opciones de privacidad de creator-info] («opciones_privacidad»): léelas del conector antes de ofrecerlas');
    if (!priv) fallos.push('[FALTA: privacidad elegida por ti] («privacidad»): enséñale la lista sin ninguna marcada y que elija');
    else if (opciones && !opciones.includes(priv)) fallos.push(`la privacidad «${priv}» no está entre las que da tu cuenta (${opciones.join(', ')})`);
    if (post.privacidad_por_defecto === true) fallos.push('la privacidad vino marcada por defecto: tiene que elegirla la persona');
  }

  // Contenido comercial
  const cc = post.contenido_comercial ?? {};
  if (cc.activo === true) {
    if (!cc.tu_marca && !cc.contenido_de_marca) fallos.push('el interruptor de contenido comercial está encendido: marca «Tu marca» o «Contenido de marca»');
    if (cc.contenido_de_marca && priv === 'SELF_ONLY') fallos.push('el contenido de marca no puede ser privado («Solo yo»)');
  } else if (cc.activo === undefined) {
    fallos.push('[FALTA: ¿hubo pago, producto regalado o afiliación?] («contenido_comercial.activo» true o false)');
  }

  // Ficha de antes-de-subir
  const ficha = op.ficha ?? post.ficha ?? null;
  if (!ficha) fallos.push('[FALTA: la ficha de la skill antes-de-subir] (pásala con --ficha)');
  else {
    const b = bloqueosDeFicha(ficha);
    if (!b.valida) fallos.push('la ficha de antes-de-subir no se entiende: pásale el revision.json que guardó esa skill (con «ok» y «bloqueos»)');
    if (b.cruda) avisos.push('recibí la ficha cruda (ficha.json): la revisé aquí con revisar-ficha.mjs de antes-de-subir');
    for (const x of b.bloqueos) fallos.push(`antes-de-subir bloquea: ${x}`);
    // Con la ficha cruda se puede cruzar: si ahí dijo que hubo pago, regalo o afiliación, el post no puede ir con el
    // contenido comercial apagado.
    if (esFichaCruda(ficha) && (ficha.pago_o_regalo === true || ficha.interruptor_comercial === true) && cc.activo === false)
      fallos.push('la ficha de antes-de-subir dice que hubo pago, regalo o afiliación, pero el post trae el contenido comercial apagado («contenido_comercial.activo»)');
  }

  // Fecha
  let utc = null;
  if (modo === 'programar') {
    if (!zona) fallos.push('[FALTA: zona horaria] («zona», por ejemplo America/Mexico_City)');
    else if (!zonaValida(zona)) fallos.push(`la zona horaria «${zona}» no es válida`);
    else if (!post.fecha) fallos.push('[FALTA: fecha y hora] («fecha» como AAAA-MM-DDTHH:MM en tu hora local)');
    else {
      utc = horaLocalAUtc(post.fecha, zona);
      if (utc === null) fallos.push(`la fecha «${post.fecha}» no se entiende (usa AAAA-MM-DDTHH:MM)`);
      else if (utc < hoy + MARGEN_MIN * 60000) fallos.push(`la fecha ${post.fecha} (${zona}) ya pasó o está a menos de ${MARGEN_MIN} minutos`);
    }
  }

  // Espacio entre posts
  if (utc !== null && op.bitacora) {
    const agenda = leerAgenda(op.bitacora, zona);
    const cerca = agenda.filter((x) => Math.abs(x.ms - utc) < ESPACIO_MIN_HORAS * 3600000);
    if (cerca.length) avisos.push(`hay otro post a menos de ${ESPACIO_MIN_HORAS} horas (${cerca.map((x) => x.texto).join(', ')}): se reparten la primera ola de tu audiencia`);
    const dia = new Intl.DateTimeFormat('en-CA', { timeZone: zona }).format(new Date(utc));
    const mismoDia = agenda.filter((x) => new Intl.DateTimeFormat('en-CA', { timeZone: zona }).format(new Date(x.ms)) === dia).length;
    if (mismoDia + 1 > MAX_POR_DIA) avisos.push(`serían ${mismoDia + 1} posts el ${dia}: hay topes diarios que TikTok no publica y una ráfaga parece spam`);
  }

  // Vía
  if (via === 'api') {
    if (post.app_auditada !== true) avisos.push('publicas con tu propia app de TikTok: si no pasó la auditoría, todo sale en privado («Solo yo») y solo para pocas cuentas al día');
    avisos.push('con la API oficial: una sola llamada, sin reintentos en bucle; si responde que hay demasiados posts, se para y se avisa');
  }
  if (via === 'manual') avisos.push('sin conector: te dejo la lista para subirlo a mano desde la app');
  if (op.sinBitacora) avisos.push(`no encontré ${op.sinBitacora}: no pude revisar si hay otros posts cerca; la tomé como vacía`);
  avisos.push('antes del botón de publicar va la confirmación de uso de música; en cuentas de empresa, solo sonidos de la Commercial Music Library');

  const previa = armarPrevia(post, { modo, via, priv, zona });
  return { listo: fallos.length === 0, fallos, avisos, previa, pregunta: preguntaPara(modo), publicar_utc: utc === null ? null : new Date(utc).toISOString() };
}

/** La pregunta del «sí» según el modo: programar no publica ya, y el borrador solo llega a tu bandeja. */
export function preguntaPara(modo) {
  if (modo === 'borrador') return '¿lo mando a tu bandeja así?';
  if (modo === 'ahora') return '¿lo publico ahora así?';
  return '¿lo programo así?';
}

function armarPrevia(post, { modo, via, priv, zona }) {
  const cc = post.contenido_comercial ?? {};
  const l = [`Cuenta: ${post.cuenta ?? '[FALTA: cuenta]'}`,
    `Cómo: ${via === 'manual' ? 'lo subes tú desde la app' : modo === 'borrador' ? 'borrador a tu bandeja de TikTok (lo terminas en la app)' : modo === 'ahora' ? 'publicar ahora' : `programado para ${post.fecha ?? '[FALTA: fecha]'} (${zona ?? '[FALTA: zona]'})`}`,
    `Video: ${post.video?.archivo ?? '[FALTA: archivo]'} · ${post.video?.duracion_s ?? '[FALTA]'} s`,
    `Descripción: ${post.texto ?? ''}`,
    `Privacidad: ${priv ? `${PRIVACIDADES[priv] ?? priv}` : 'la eliges tú de la lista (ninguna marcada)'}`,
    `Contenido comercial: ${cc.activo ? (cc.contenido_de_marca ? 'sí, contenido de marca' : 'sí, tu marca') : cc.activo === false ? 'no' : '[FALTA]'}`];
  return l.join('\n');
}

const AYUDA = `previa.mjs: revisa un video antes de programarlo (no publica nada)

Uso:
  node previa.mjs --post <post.json> [--ficha ficha.json] [--bitacora memoria/bitacora.md] [--zona America/Mexico_City]
                  [--hoy AAAA-MM-DDTHH:MM] [--json]

post.json:
  { "cuenta": "@tu.usuario", "via": "zernio|api|manual", "modo": "programar|borrador|ahora",
    "texto": "descripción con palabra clave #uno #dos", "video": { "archivo": "…", "duracion_s": 42 },
    "opciones_privacidad": [ lo que devolvió creator-info ], "privacidad": "la que eligió la persona",
    "fecha": "2026-12-15T19:00", "zona": "America/Mexico_City",
    "contenido_comercial": { "activo": false, "tu_marca": false, "contenido_de_marca": false },
    "content_preview_confirmed": false, "express_consent_given": false, "app_auditada": null }

--ficha     la revisión que guardó la skill antes-de-subir: trabajo/<AAAA-MM-DD>-ficha-<tema>/revision.json (sin
            bloqueos para pasar). Si le pasas la ficha cruda (ficha.json), la revisa con revisar-ficha.mjs.
--bitacora  para avisar si hay otro post a menos de ${ESPACIO_MIN_HORAS} h o más de ${MAX_POR_DIA} el mismo día. Si el archivo
            no existe, la toma como vacía y lo avisa.
--hoy       hora de referencia en UTC (para pruebas).

Revisa: privacidad elegida de las opciones de creator-info (en borrador o a mano no hace falta), los dos flags en
false hasta el «sí», fecha futura en tu zona (al menos ${MARGEN_MIN} min), duración de ${DURACION_MIN_S} s a ${DURACION_MAX_S / 60} min, contenido comercial
decidido y ficha sin bloqueos.

Salida: 0 = listo para enseñar la vista previa y pedir el «sí» · 1 = falta algo · 2 = error de uso o un archivo
que no existe o no es JSON válido.`;

function main(argv) {
  const a = { json: false };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x === '--help' || x === '-h') { process.stdout.write(AYUDA + '\n'); return 0; }
    if (x === '--json') { a.json = true; continue; }
    if (['--post', '--ficha', '--bitacora', '--zona', '--hoy'].includes(x)) {
      const v = argv[++i];
      if (v === undefined || v.startsWith('--')) return uso(`${x} necesita un valor`);
      a[x.slice(2)] = v;
      continue;
    }
    return uso(`opción desconocida: ${x}`);
  }
  if (!a.post) return uso('falta --post');
  if (a.zona && !zonaValida(a.zona)) return uso(`--zona no es una zona horaria válida: ${a.zona}`);
  let hoy;
  if (a.hoy) {
    const m = a.hoy.match(/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?$/);
    const ms = m ? Date.parse(`${m[1]}T${m[2] ?? '00:00'}:00Z`) : NaN;
    if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== m[1]) return uso(`--hoy no es una fecha válida: ${a.hoy}`);
    hoy = ms;
  }
  try {
    const post = leerJson(a.post);
    const ficha = a.ficha ? leerJson(a.ficha) : undefined;
    let bitacora;
    let sinBitacora;
    if (a.bitacora) {
      if (fs.existsSync(a.bitacora)) bitacora = fs.readFileSync(a.bitacora, 'utf8');
      else sinBitacora = a.bitacora;
    }
    const r = revisar(post, { ficha, hoy, zona: a.zona, bitacora, sinBitacora });
    if (a.json) process.stdout.write(JSON.stringify(r, null, 2) + '\n');
    else {
      const l = ['Vista previa:', r.previa, ''];
      if (r.fallos.length) { l.push('Falta antes de pedir el «sí»:'); for (const f of r.fallos) l.push(`  - ${f}`); }
      else l.push(`Listo para enseñarla y preguntar «${r.pregunta}».`);
      for (const x of r.avisos) l.push(`Aviso: ${x}`);
      process.stdout.write(l.join('\n') + '\n');
    }
    return r.listo ? 0 : 1;
  } catch (e) {
    if (e.codigo === undefined) throw e;
    process.stderr.write(`${e.codigo === 2 ? 'Error' : 'No pasa'}: ${e.message}\n`);
    return e.codigo;
  }
}

function leerJson(ruta) {
  if (!fs.existsSync(ruta)) throw Object.assign(new Error(`no existe ${ruta}`), { codigo: 2 });
  try { return JSON.parse(fs.readFileSync(ruta, 'utf8')); } catch { throw Object.assign(new Error(`${ruta} no es un JSON válido`), { codigo: 2 }); }
}

function uso(msg) {
  process.stderr.write(`Error: ${msg}\nPrueba con --help.\n`);
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) process.exitCode = main(process.argv.slice(2));
