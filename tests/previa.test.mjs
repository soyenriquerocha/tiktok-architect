// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// programar-video/previa.mjs: un post completo pasa; flags en true, privacidad sin elegir o fuera de creator-info,
// fecha pasada en la zona de la persona, duración fuera de 3 s a 10 min, contenido de marca privado, ficha con
// bloqueos o sin ficha no pasan; borrador no pide privacidad; avisos de espacio entre posts y de app sin auditar;
// cambio de horario en la zona; basura. Datos ficticios escritos para esta prueba.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { revisar, horaLocalAUtc, bloqueosDeFicha, leerAgenda, preguntaPara } from '../skills/programar-video/scripts/previa.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(RAIZ, 'skills', 'programar-video', 'scripts', 'previa.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'previa-'));
const archivo = (nombre, contenido) => {
  const r = path.join(tmp, nombre);
  fs.writeFileSync(r, typeof contenido === 'string' ? contenido : JSON.stringify(contenido));
  return r;
};
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
// 13 de diciembre de 2026, 18:00 UTC = 12:00 en Ciudad de México.
const HOY = Date.parse('2026-12-13T18:00:00Z');
const FICHA = { bloqueos: [], avisos: [] };
const post = (cambios = {}) => ({
  cuenta: '@horno.gdl', via: 'zernio', modo: 'programar',
  texto: 'Pastel de tres leches que no se moja #pasteles #recetas',
  video: { archivo: 'trabajo/2026-12-13-lote/v1.mp4', duracion_s: 42 },
  opciones_privacidad: ['PUBLIC_TO_EVERYONE', 'FOLLOWER_OF_CREATOR', 'SELF_ONLY'],
  privacidad: 'PUBLIC_TO_EVERYONE',
  fecha: '2026-12-15T19:00', zona: 'America/Mexico_City',
  contenido_comercial: { activo: false },
  content_preview_confirmed: false, express_consent_given: false,
  ...cambios,
});

test('--help sale 0; sin --post, opción rara, zona u hora inválidas salen 2', () => {
  assert.equal(correr(['--help']).status, 0);
  assert.equal(correr([]).status, 2);
  assert.equal(correr(['--rara']).status, 2);
  const p = archivo('p.json', post());
  assert.equal(correr(['--post', p, '--zona', 'Marte/Olympus']).status, 2);
  assert.equal(correr(['--post', p, '--hoy', '2026-13-01']).status, 2);
  assert.equal(correr(['--post', path.join(tmp, 'no.json')]).status, 2);
});

test('un post completo pasa y la vista previa dice cuenta, fecha, privacidad y contenido comercial', () => {
  const r = revisar(post(), { ficha: FICHA, hoy: HOY });
  assert.deepEqual(r.fallos, []);
  assert.equal(r.listo, true);
  assert.equal(r.publicar_utc, '2026-12-16T01:00:00.000Z');
  assert.match(r.previa, /@horno\.gdl/);
  assert.match(r.previa, /Todos/);
  assert.match(r.previa, /Contenido comercial: no/);
  assert.ok(r.avisos.some((a) => /música/.test(a)));
  const c = correr(['--post', archivo('ok.json', post()), '--ficha', archivo('f.json', FICHA), '--hoy', '2026-12-13T18:00']);
  assert.equal(c.status, 0, c.stdout + c.stderr);
});

test('los flags de consentimiento en true no pasan: se ponen solo después del «sí»', () => {
  const r = revisar(post({ express_consent_given: true, content_preview_confirmed: 'si' }), { ficha: FICHA, hoy: HOY });
  assert.equal(r.listo, false);
  assert.ok(r.fallos.some((f) => /express_consent_given/.test(f) && /«sí»/.test(f)));
  assert.ok(r.fallos.some((f) => /content_preview_confirmed/.test(f)));
});

test('privacidad sin elegir, por defecto, fuera de la lista o sin opciones de creator-info no pasa', () => {
  assert.ok(revisar(post({ privacidad: null }), { ficha: FICHA, hoy: HOY }).fallos.some((f) => /privacidad elegida/.test(f)));
  assert.ok(revisar(post({ privacidad_por_defecto: true }), { ficha: FICHA, hoy: HOY }).fallos.some((f) => /por defecto/.test(f)));
  assert.ok(revisar(post({ privacidad: 'MUTUAL_FOLLOW_FRIENDS' }), { ficha: FICHA, hoy: HOY }).fallos.some((f) => /no está entre/.test(f)));
  assert.ok(revisar(post({ opciones_privacidad: undefined }), { ficha: FICHA, hoy: HOY }).fallos.some((f) => /creator-info/.test(f)));
});

test('borrador y subida a mano no piden privacidad ni fecha', () => {
  const b = revisar(post({ modo: 'borrador', privacidad: null, opciones_privacidad: undefined, fecha: undefined }), { ficha: FICHA, hoy: HOY });
  assert.deepEqual(b.fallos, []);
  const m = revisar(post({ via: 'manual', modo: 'ahora', privacidad: null, video: { duracion_s: 30 } }), { ficha: FICHA, hoy: HOY });
  assert.deepEqual(m.fallos, []);
  assert.ok(m.avisos.some((a) => /a mano/.test(a)));
});

test('fecha pasada, a menos de 15 minutos, mal escrita, sin zona o con zona inválida no pasa', () => {
  assert.ok(revisar(post({ fecha: '2026-12-13T11:00' }), { ficha: FICHA, hoy: HOY }).fallos.some((f) => /ya pasó/.test(f)));
  assert.ok(revisar(post({ fecha: '2026-12-13T12:10' }), { ficha: FICHA, hoy: HOY }).fallos.some((f) => /15 minutos/.test(f)));
  assert.ok(revisar(post({ fecha: '15/12/2026 19:00' }), { ficha: FICHA, hoy: HOY }).fallos.some((f) => /no se entiende/.test(f)));
  assert.ok(revisar(post({ fecha: '2026-02-30T10:00' }), { ficha: FICHA, hoy: HOY }).fallos.some((f) => /no se entiende/.test(f)));
  assert.ok(revisar(post({ zona: undefined }), { ficha: FICHA, hoy: HOY }).fallos.some((f) => /zona horaria/.test(f)));
  assert.ok(revisar(post({ zona: 'Mexico/Guadalajara/Centro' }), { ficha: FICHA, hoy: HOY }).fallos.some((f) => /no es válida/.test(f)));
});

test('la hora local respeta el cambio de horario de la zona', () => {
  assert.equal(new Date(horaLocalAUtc('2026-07-01T10:00', 'Europe/Madrid')).toISOString(), '2026-07-01T08:00:00.000Z');
  assert.equal(new Date(horaLocalAUtc('2026-12-01T10:00', 'Europe/Madrid')).toISOString(), '2026-12-01T09:00:00.000Z');
  assert.equal(horaLocalAUtc('mañana', 'Europe/Madrid'), null);
});

test('duración fuera de 3 s a 10 min, sin duración o sin archivo no pasa', () => {
  assert.ok(revisar(post({ video: { archivo: 'a.mp4', duracion_s: 2 } }), { ficha: FICHA, hoy: HOY }).fallos.some((f) => /3 s/.test(f)));
  assert.ok(revisar(post({ video: { archivo: 'a.mp4', duracion_s: 601 } }), { ficha: FICHA, hoy: HOY }).fallos.some((f) => /10 min/.test(f)));
  assert.ok(revisar(post({ video: { archivo: 'a.mp4' } }), { ficha: FICHA, hoy: HOY }).fallos.some((f) => /duración/.test(f)));
  assert.ok(revisar(post({ video: { duracion_s: 30 } }), { ficha: FICHA, hoy: HOY }).fallos.some((f) => /archivo del video/.test(f)));
});

test('contenido comercial: sin decidir, encendido sin tipo o de marca en privado no pasa', () => {
  assert.ok(revisar(post({ contenido_comercial: undefined }), { ficha: FICHA, hoy: HOY }).fallos.some((f) => /pago, producto regalado/.test(f)));
  assert.ok(revisar(post({ contenido_comercial: { activo: true } }), { ficha: FICHA, hoy: HOY }).fallos.some((f) => /Tu marca/.test(f)));
  const priv = revisar(post({ contenido_comercial: { activo: true, contenido_de_marca: true }, privacidad: 'SELF_ONLY' }), { ficha: FICHA, hoy: HOY });
  assert.ok(priv.fallos.some((f) => /no puede ser privado/.test(f)));
});

test('ficha de antes-de-subir: con bloqueos, sin ficha o ilegible no pasa; acepta tres formas', () => {
  assert.ok(revisar(post(), { hoy: HOY }).fallos.some((f) => /antes-de-subir/.test(f)));
  const b = revisar(post(), { ficha: { bloqueos: ['industria prohibida: suplementos para bajar de peso'] }, hoy: HOY });
  assert.ok(b.fallos.some((f) => /bajar de peso/.test(f)));
  assert.deepEqual(bloqueosDeFicha({ avisos: [{ nivel: 'bloquea', mensaje: 'marca sin interruptor' }] }).bloqueos, ['marca sin interruptor']);
  assert.deepEqual(bloqueosDeFicha({ bloquea: true }).bloqueos.length, 1);
  assert.equal(bloqueosDeFicha({ hola: 1 }).valida, false);
  assert.equal(bloqueosDeFicha({ pasa: true }).valida, true);
});

test('bitácora: otro post a menos de 4 horas y más de 3 el mismo día avisan, no bloquean', () => {
  const bit = [
    '- 2026-12-14 · programar-video · programado 2026-12-15 17:30 · sin datos todavía · trabajo/a/',
    '- 2026-12-14 · programar-video · programado 2026-12-15 09:00 · sin datos todavía · trabajo/b/',
    '- 2026-12-14 · programar-video · programado 2026-12-15 12:00 · sin datos todavía · trabajo/c/',
    '- 2026-12-10 · libreto · se escribió el libreto · sin datos todavía · trabajo/d/',
  ].join('\n');
  assert.equal(leerAgenda(bit, 'America/Mexico_City').length, 3);
  const r = revisar(post(), { ficha: FICHA, hoy: HOY, bitacora: bit });
  assert.equal(r.listo, true);
  assert.ok(r.avisos.some((a) => /menos de 4 horas/.test(a)));
  assert.ok(r.avisos.some((a) => /serían 4 posts/.test(a)));
});

test('API propia sin auditoría avisa que todo sale privado; [FALTA] en la descripción no pasa', () => {
  const r = revisar(post({ via: 'api', app_auditada: false }), { ficha: FICHA, hoy: HOY });
  assert.ok(r.avisos.some((a) => /privado/.test(a)));
  assert.ok(revisar(post({ texto: 'Receta [FALTA: palabra clave]' }), { ficha: FICHA, hoy: HOY }).fallos.some((f) => /FALTA/.test(f)));
  assert.ok(revisar(post({ modo: 'publicar-ya' }), { ficha: FICHA, hoy: HOY }).fallos.some((f) => /modo/.test(f)));
});

test('basura: null, lista y texto salen 1 sin traza; un JSON que no se puede leer sale 2', () => {
  for (const c of ['null', '[]', '"x"']) {
    const r = correr(['--post', archivo(`b${c.length}.json`, c)]);
    assert.equal(r.status, 1, `${c}: ${r.stderr}`);
    assert.doesNotMatch(r.stderr, /at .*\.mjs/);
  }
  const roto = correr(['--post', archivo('roto.json', '{')]);
  assert.equal(roto.status, 2, roto.stderr);
  assert.match(roto.stderr, /no es un JSON válido/);
  assert.doesNotMatch(roto.stderr, /at .*\.mjs/);
  const fichaRota = correr(['--post', archivo('ok-fr.json', post()), '--ficha', archivo('ficha-rota.json', '{"bloqueos": ['), '--hoy', '2026-12-13T18:00']);
  assert.equal(fichaRota.status, 2, fichaRota.stderr);
});

const FICHA_EJEMPLO = path.join(RAIZ, 'skills', 'antes-de-subir', 'assets', 'ficha-ejemplo.json');

test('la ficha-ejemplo cruda de antes-de-subir se revisa aquí y pasa con 0', () => {
  // La ficha-ejemplo es de contenido de marca (hubo pago): el post tiene que llevar el interruptor encendido.
  const deMarca = { contenido_comercial: { activo: true, contenido_de_marca: true } };
  const c = correr(['--post', archivo('ok-cruda.json', post(deMarca)), '--ficha', FICHA_EJEMPLO, '--hoy', '2026-12-13T18:00']);
  assert.equal(c.status, 0, c.stdout + c.stderr);
  assert.match(c.stdout, /ficha cruda/);
  const apagado = correr(['--post', archivo('mal-cruda.json', post()), '--ficha', FICHA_EJEMPLO, '--hoy', '2026-12-13T18:00']);
  assert.equal(apagado.status, 1, apagado.stdout + apagado.stderr);
  assert.match(apagado.stdout, /contenido comercial apagado/);
  const mala = { ...JSON.parse(fs.readFileSync(FICHA_EJEMPLO, 'utf8')), testimonios: 'inventados' };
  const r = revisar(post(deMarca), { ficha: mala, hoy: HOY });
  assert.ok(r.fallos.some((f) => /testimonios/.test(f)), r.fallos.join('\n'));
});

test('el revision.json que guarda revisar-ficha.mjs se entiende: sin bloqueos pasa, con bloqueos no', () => {
  const rev = spawnSync(process.execPath, [path.join(RAIZ, 'skills', 'antes-de-subir', 'scripts', 'revisar-ficha.mjs'), '--ficha', FICHA_EJEMPLO, '--json'], { encoding: 'utf8' });
  assert.equal(rev.status, 0, rev.stderr);
  const c = correr(['--post', archivo('ok-rev.json', post()), '--ficha', archivo('revision.json', rev.stdout), '--hoy', '2026-12-13T18:00']);
  assert.equal(c.status, 0, c.stdout + c.stderr);
  const conBloqueo = { ok: false, bloqueos: [{ regla: 'Política de contenido de marca de TikTok', texto: 'el interruptor está apagado' }], avisos: [] };
  assert.ok(revisar(post(), { ficha: conBloqueo, hoy: HOY }).fallos.some((f) => /interruptor está apagado/.test(f)));
});

test('--bitacora que no existe se toma como vacía y avisa, sin cortar', () => {
  const c = correr(['--post', archivo('ok-bit.json', post()), '--ficha', archivo('f-bit.json', FICHA), '--bitacora', path.join(tmp, 'no-hay', 'bitacora.md'), '--hoy', '2026-12-13T18:00']);
  assert.equal(c.status, 0, c.stdout + c.stderr);
  assert.match(c.stdout, /la tomé como vacía/);
});

test('la pregunta del «sí» cambia con el modo: programar no dice «publico»', () => {
  assert.equal(preguntaPara('programar'), '¿lo programo así?');
  assert.equal(preguntaPara('borrador'), '¿lo mando a tu bandeja así?');
  assert.equal(preguntaPara('ahora'), '¿lo publico ahora así?');
  assert.equal(preguntaPara(undefined), '¿lo programo así?');
});
