// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// umbral-de-cobro/umbrales.mjs: México que cumple Creator Rewards, cuenta de empresa, menor de edad, país fuera de
// la lista («no se sabe en tu país» aunque falten seguidores), LIVE siempre «no se sabe», cuentas sacadas del export
// con la regla de 30 días y videos de un minuto o más, nunca dinero, y entradas inválidas.
// Datos ficticios escritos para esta prueba.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { evaluar, contarDeVideos, PAISES_REWARDS } from '../skills/umbral-de-cobro/scripts/umbrales.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(RAIZ, 'skills', 'umbral-de-cobro', 'scripts', 'umbrales.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'umbrales-'));
const archivo = (nombre, contenido) => {
  const r = path.join(tmp, nombre);
  fs.writeFileSync(r, typeof contenido === 'string' ? contenido : JSON.stringify(contenido));
  return r;
};
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
const forma = (r, id) => r.find((f) => f.id === id);
const base = { pais: 'MX', edad: 18, tipo: 'creador', seguidores: 12000, vistas30: 150000, videos30: 10, videos_largos30: 4, video_reciente: true };

test('--help sale 0; opciones inválidas salen 2', () => {
  assert.equal(correr(['--help']).status, 0);
  assert.equal(correr(['--rara']).status, 2);
  assert.equal(correr(['--pais', 'Mexico']).status, 2);
  assert.equal(correr(['--edad', '21']).status, 2);
  assert.equal(correr(['--tipo', 'negocio']).status, 2);
  assert.equal(correr(['--seguidores', '10,000']).status, 2);
  assert.equal(correr(['--hoy', '2026-02-31']).status, 2);
  assert.equal(correr(['--numeros', path.join(tmp, 'no.json')]).status, 2);
});

test('México con todo: cumple Creator Rewards, suscripciones y misiones; LIVE y TikTok One «no se sabe»', () => {
  const r = evaluar(base);
  assert.equal(forma(r, 'creator_rewards').estado, 'cumples');
  assert.equal(forma(r, 'suscripciones').estado, 'cumples');
  assert.equal(forma(r, 'misiones_de_marca').estado, 'cumples');
  assert.equal(forma(r, 'live').estado, 'no se sabe');
  assert.equal(forma(r, 'tiktok_one').estado, 'no se sabe');
  assert.ok(r.every((f) => /TikTok Studio/.test(f.confirma)));
  assert.ok(r.every((f) => f.fuente));
  assert.ok(PAISES_REWARDS.includes('MX') && !PAISES_REWARDS.includes('ES'));
});

test('faltantes: cuenta cuánto falta de seguidores y vistas', () => {
  const r = evaluar({ ...base, seguidores: 4000, vistas30: 20000 });
  const cr = forma(r, 'creator_rewards');
  assert.equal(cr.estado, 'no cumples');
  assert.equal(cr.requisitos.find((q) => /seguidores/.test(q.que)).falta, 6000);
  assert.equal(cr.requisitos.find((q) => /vistas/.test(q.que)).falta, 80000);
  assert.equal(forma(r, 'afiliados_shop').estado, 'cumples');
});

test('empresa no entra a Creator Rewards; menor de 18 no cumple nada aunque el país no esté en la lista', () => {
  assert.equal(forma(evaluar({ ...base, tipo: 'empresa' }), 'creator_rewards').estado, 'no cumples');
  const menor = evaluar({ ...base, pais: 'CO', edad: 17 });
  assert.ok(menor.every((f) => f.estado === 'no cumples'));
});

test('país fuera de la lista: «no se sabe en tu país» aunque falten seguidores, con la distancia a la vista', () => {
  const r = evaluar({ ...base, pais: 'ES', seguidores: 3000 });
  const cr = forma(r, 'creator_rewards');
  assert.equal(cr.estado, 'no se sabe en tu país');
  assert.equal(cr.requisitos.find((q) => /seguidores/.test(q.que)).falta, 7000);
  assert.equal(forma(r, 'regalos_videos').estado, 'no se sabe en tu país');
});

test('sin edad ni país: «no se sabe», nunca «cumples»', () => {
  const r = evaluar({ ...base, pais: null, edad: null });
  assert.ok(r.every((f) => f.estado !== 'cumples'));
});

test('cuentas del export: solo últimos 30 días, videos de 60 s o más y video en 180 días', () => {
  const hoy = Date.parse('2026-12-13T12:00:00Z');
  const c = contarDeVideos([
    { fecha: '2026-12-01', vistas: 50000, duracion_s: 60 },
    { fecha: '2026-11-20', vistas: 30000, duracion_s: 59 },
    { fecha: '2026-10-01', vistas: 90000, duracion_s: 120 },
    { fecha: null, vistas: 10 },
  ], hoy);
  assert.equal(c.vistas30, 80000);
  assert.equal(c.videos30, 2);
  assert.equal(c.videos_largos30, 1);
  assert.equal(c.video_reciente, true);
  assert.equal(c.sin_fecha, 1);
});

test('por CLI con --numeros: lo pasado a mano gana y nunca hay dinero', () => {
  const n = archivo('n.json', { videos: [{ fecha: '2026-12-01', vistas: 120000, duracion_s: 75 }] });
  const r = correr(['--pais', 'mx', '--edad', '18+', '--tipo', 'personal', '--seguidores', '11000', '--numeros', n, '--hoy', '2026-12-13', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const j = JSON.parse(r.stdout);
  assert.equal(j.perfil.pais, 'MX');
  assert.equal(j.perfil.vistas30, 120000);
  assert.equal(forma(j.formas, 'creator_rewards').estado, 'cumples');
  assert.equal(j.dinero, null);
  const manual = JSON.parse(correr(['--pais', 'MX', '--edad', '18+', '--seguidores', '11000', '--vistas30', '5', '--numeros', n, '--hoy', '2026-12-13', '--json']).stdout);
  assert.equal(manual.perfil.vistas30, 5);
  const sinDur = JSON.parse(correr(['--pais', 'MX', '--numeros', archivo('sd.json', { videos: [{ fecha: '2026-12-01', vistas: 1 }] }), '--hoy', '2026-12-13', '--json']).stdout);
  assert.ok(sinDur.avisos.some((a) => /duración/.test(a)));
});

test('«[FALTA]» en la edad se toma como desconocida; menos de 16 avisa de «Para ti»', () => {
  const r = JSON.parse(correr(['--edad', '[FALTA]', '--json']).stdout);
  assert.equal(r.perfil.edad, null);
  const m = JSON.parse(correr(['--edad', 'menos de 16', '--json']).stdout);
  assert.ok(m.avisos.some((a) => /Para ti/.test(a)));
});

test('--numeros con basura sale 1 sin traza', () => {
  for (const c of ['null', '"x"', '{"hola":1}', '{']) {
    const r = correr(['--numeros', archivo(`b${c.length}.json`, c)]);
    assert.equal(r.status, 1, `${c}: ${r.stderr}`);
    assert.doesNotMatch(r.stderr, /at .*\.mjs/);
  }
});
