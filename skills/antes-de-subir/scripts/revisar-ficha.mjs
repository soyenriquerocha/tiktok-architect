#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// revisar-ficha.mjs: revisa la ficha de un video de TikTok antes de subirlo contra las normas que más bajan videos:
// contenido de marca (interruptor, privacidad, industrias prohibidas, requisitos por país), etiqueta de IA, música en
// cuentas de empresa, material reutilizado sin aporte propio y testimonios inventados. No publica ni lee TikTok: solo
// revisa las decisiones que tú anotaste. Solo librería estándar, sin red.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const TIPOS_CUENTA = ['personal', 'creador', 'empresa'];
// Industrias que la política de contenido de marca de TikTok no deja promover (versión de octubre de 2026).
export const INDUSTRIAS_PROHIBIDAS = {
  adultos: 'productos o servicios para adultos',
  'tabaco-nicotina': 'tabaco y nicotina',
  drogas: 'drogas y sustancias controladas',
  multinivel: 'esquemas piramidales o multinivel',
  farmacos: 'ciertos medicamentos y fármacos',
  'bajar-de-peso': 'productos para bajar de peso',
  armas: 'armas',
  falsificaciones: 'falsificaciones',
  politica: 'publicidad política',
};
export const INDUSTRIAS = ['ninguna', 'otra', ...Object.keys(INDUSTRIAS_PROHIBIDAS)];
export const MUSICA = ['cml', 'propia', 'original', 'sin-musica', 'tendencia', 'biblioteca-general'];
export const PRIVACIDAD = ['publico', 'amigos', 'solo-yo'];
export const TESTIMONIOS = ['ninguno', 'reales', 'inventados'];
// Países donde lo pensado para menores y los tráilers de cine, TV o videojuegos solo pueden dirigirse a mayores de 18
// en contenido de marca (requisitos por país de TikTok, noviembre de 2025). En España aplica la parte de tráilers.
export const PAISES_MENORES = ['MX', 'CO', 'AR', 'BR', 'CL', 'PE'];
export const PAISES_TRAILERS = [...PAISES_MENORES, 'ES'];

// Decisiones que siempre se escriben antes de subir: si alguna queda vacía, la ficha no está lista.
const SIEMPRE = ['tipo_cuenta', 'pais', 'ia_realista', 'pago_o_regalo', 'industria', 'musica', 'material_ajeno'];

const REGLA = {
  marca: 'Política de contenido de marca de TikTok',
  pais: 'Requisitos por país para contenido de marca',
  ia: 'Normas de la comunidad: contenido hecho con IA',
  musica: 'Commercial Music Library (cuentas de empresa)',
  original: 'Normas de la comunidad: integridad y autenticidad',
  testimonios: 'Regla de la FTC sobre reseñas y testimonios (si vendes a EE. UU.) y Normas de TikTok',
  decision: 'Ficha de antes-de-subir',
};

const AYUDA = `revisar-ficha.mjs: revisa un video contra las normas de TikTok antes de subirlo

Uso:
  node revisar-ficha.mjs --ficha <ficha.json> [--json]

ficha.json:
  { "tipo_cuenta": "creador", "pais": "MX",
    "ia_realista": false, "etiqueta_ia": null,
    "pago_o_regalo": true, "interruptor_comercial": true, "privacidad": "publico",
    "industria": "ninguna", "musica": "cml",
    "material_ajeno": false, "aporte_propio": "",
    "testimonios": "ninguno", "dirigido_a_menores": false, "trailer": false }

  tipo_cuenta: ${TIPOS_CUENTA.join(' · ')} · pais: código de 2 letras (MX, ES, CO…)
  industria: ${INDUSTRIAS.join(' · ')}
  musica: ${MUSICA.join(' · ')} · privacidad: ${PRIVACIDAD.join(' · ')} · testimonios: ${TESTIMONIOS.join(' · ')}
  pago_o_regalo: true si hubo pago, producto regalado o enlace de afiliado.

Bloquea (salida 1): una decisión vacía · contenido de marca sin interruptor comercial o en privado · industria
prohibida con contenido de marca · IA realista sin etiqueta · cuenta de empresa con música fuera de la Commercial Music
Library · material ajeno sin aporte propio · testimonios inventados.
Avisa: requisitos por país (menores y tráilers) · música de tendencia en contenido de marca · industria prohibida sin
pago (revisa las Normas). Siempre recuerda pasar Content Check Lite si te aparece.

Salida: 0 = sin bloqueos (puede haber avisos) · 1 = algo bloquea · 2 = error de uso.`;

function salirUso(msg) {
  process.stderr.write(`Error: ${msg}\nPrueba con --help.\n`);
  process.exit(2);
}

const vacio = (v) => v === undefined || v === null || (typeof v === 'string' && !v.trim());

/** Revisa la ficha. Devuelve { ok, bloqueos, avisos, recordatorios }; cada bloqueo y aviso trae { regla, texto }. */
export function revisar(ficha) {
  if (!ficha || typeof ficha !== 'object' || Array.isArray(ficha)) {
    return { ok: false, bloqueos: [{ regla: REGLA.decision, texto: 'no es un objeto JSON con la ficha del video' }], avisos: [], recordatorios: [] };
  }
  const bloqueos = [];
  const avisos = [];
  const recordatorios = [];
  const b = (regla, texto) => bloqueos.push({ regla: REGLA[regla], texto });
  const a = (regla, texto) => avisos.push({ regla: REGLA[regla], texto });

  for (const k of SIEMPRE) if (vacio(ficha[k])) b('decision', `«${k}» está vacío: decídelo antes de subir`);
  const bool = (k) => {
    if (vacio(ficha[k])) return null;
    if (typeof ficha[k] !== 'boolean') { b('decision', `«${k}» tiene que ser true o false (trae «${ficha[k]}»)`); return null; }
    return ficha[k];
  };
  const enLista = (k, lista) => {
    if (vacio(ficha[k])) return null;
    if (!lista.includes(ficha[k])) { b('decision', `«${k}» «${ficha[k]}» no válido; usa ${lista.join(', ')}`); return null; }
    return ficha[k];
  };

  const tipo = enLista('tipo_cuenta', TIPOS_CUENTA);
  const pais = vacio(ficha.pais) ? null : String(ficha.pais);
  if (pais !== null && !/^[A-Z]{2}$/.test(pais)) b('decision', `«pais» «${pais}» no es un código de 2 letras en mayúsculas (MX, ES, CO…)`);
  const ia = bool('ia_realista');
  const marca = bool('pago_o_regalo');
  const ajeno = bool('material_ajeno');
  const industria = enLista('industria', INDUSTRIAS);
  const musica = enLista('musica', MUSICA);
  const testimonios = vacio(ficha.testimonios) ? null : enLista('testimonios', TESTIMONIOS);

  // Contenido de marca.
  if (marca === true) {
    const interruptor = bool('interruptor_comercial');
    if (interruptor === null) b('decision', '«interruptor_comercial» está vacío: con pago, regalo o afiliación hay que decidirlo');
    else if (interruptor === false) b('marca', 'hubo pago, regalo o afiliación y el interruptor de contenido comercial está apagado: actívalo y elige «Tu marca» o «Contenido de marca»');
    const priv = enLista('privacidad', PRIVACIDAD);
    if (priv === null && vacio(ficha.privacidad)) b('decision', '«privacidad» está vacía: con contenido de marca hay que decidirla');
    else if (priv === 'solo-yo') b('marca', 'el contenido de marca no puede quedar en privado («solo-yo»)');
    if (industria && INDUSTRIAS_PROHIBIDAS[industria]) b('marca', `no se puede promover ${INDUSTRIAS_PROHIBIDAS[industria]} como contenido de marca`);
    if (pais && PAISES_MENORES.includes(pais) && ficha.dirigido_a_menores === true) {
      a('pais', `en ${pais}, el contenido de marca de productos pensados para menores solo puede dirigirse a mayores de 18 y no debe verse infantil para atraerlos`);
    }
    if (pais && PAISES_TRAILERS.includes(pais) && ficha.trailer === true) {
      a('pais', `en ${pais}, los tráilers de cine, TV o videojuegos como contenido de marca solo pueden dirigirse a mayores de 18`);
    }
    if (musica === 'tendencia' || musica === 'biblioteca-general') {
      a('musica', 'es contenido de marca con música de tendencia: usa la Commercial Music Library o música con licencia para no arriesgar silencio o retiro');
    }
    recordatorios.push('Al subir, en «Contenido comercial» elige «Tu marca» si te promueves tú o «Contenido de marca» si te pagó o regaló otra marca.');
  } else if (marca === false && industria && INDUSTRIAS_PROHIBIDAS[industria]) {
    a('marca', `el tema toca ${INDUSTRIAS_PROHIBIDAS[industria]}: aunque no haya pago, revisa las Normas de la comunidad antes de subir`);
  }

  // IA realista.
  if (ia === true) {
    const etiqueta = bool('etiqueta_ia');
    if (etiqueta !== true) b('ia', 'tiene escenas o personas realistas hechas o muy editadas con IA y no lleva la etiqueta: actívala al subir; sin ella TikTok puede quitarlo o etiquetarlo por su cuenta');
  }

  // Música en cuentas de empresa.
  if (tipo === 'empresa' && (musica === 'tendencia' || musica === 'biblioteca-general')) {
    b('musica', 'las cuentas de empresa solo pueden usar la Commercial Music Library (o música propia con licencia); la canción de moda arriesga silencio, retiro o reclamo');
  }
  if (tipo === 'empresa' && musica === 'cml') recordatorios.push('La licencia de la Commercial Music Library es solo para TikTok: no subas ese mismo video con esa canción a otras redes.');

  // Material ajeno.
  if (ajeno === true && vacio(ficha.aporte_propio)) {
    b('original', 'usa material ajeno o reciclado y no dice qué le agregas: sin aporte propio sale del «Para ti» y, si se repite, la cuenta puede perder visibilidad o bloquearse');
  }

  // Testimonios.
  if (testimonios === 'inventados') b('testimonios', 'no se inventan testimonios ni reseñas (tampoco de personas hechas con IA)');

  recordatorios.push('Si en tu app aparece Content Check Lite, pásalo antes de publicar: avisa si el video probablemente no entrará al «Para ti».');
  return { ok: !bloqueos.length, bloqueos, avisos, recordatorios };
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
    else if (a === '--ficha') o.ficha = valor();
    else salirUso(`no conozco la opción «${a}»`);
  }
  if (!o.ficha) salirUso('falta --ficha');
  const r = revisar(leerJson(o.ficha));
  if (o.json) process.stdout.write(JSON.stringify(r, null, 2) + '\n');
  else {
    const l = [r.ok ? 'Sin bloqueos: la ficha está lista para subir.' : `Bloqueos (${r.bloqueos.length}):`];
    for (const x of r.bloqueos) l.push(`  - ${x.texto} [${x.regla}]`);
    if (r.avisos.length) l.push(`Avisos (${r.avisos.length}):`);
    for (const x of r.avisos) l.push(`  · ${x.texto} [${x.regla}]`);
    for (const x of r.recordatorios) l.push(`Recuerda: ${x}`);
    process.stdout.write(l.join('\n') + '\n');
  }
  process.exit(r.ok ? 0 : 1);
}
