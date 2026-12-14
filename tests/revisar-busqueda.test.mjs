// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// palabra-clave/revisar-busqueda.mjs: el ejemplo pasa; falta la palabra en un lugar y falla; más de 5 hashtags falla
// y menos de 3 avisa; el perfil sin el tema avisa; comparar ventanas distintas falla; basura sale 1 o 2.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { revisar, contiene, hashtagsDe, HASHTAGS_MAX } from '../skills/palabra-clave/scripts/revisar-busqueda.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(RAIZ, 'skills', 'palabra-clave', 'scripts', 'revisar-busqueda.mjs');
const EJEMPLO = path.join(RAIZ, 'skills', 'palabra-clave', 'assets', 'busqueda-ejemplo.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'busq-'));
const json = (nombre, obj) => {
  const r = path.join(tmp, nombre);
  fs.writeFileSync(r, typeof obj === 'string' ? obj : JSON.stringify(obj));
  return r;
};
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
const ejemplo = () => JSON.parse(fs.readFileSync(EJEMPLO, 'utf8'));

test('--help sale 0; sin --ficha, opción rara o JSON roto salen 2', () => {
  assert.equal(correr(['--help']).status, 0);
  assert.equal(correr([]).status, 2);
  assert.equal(correr(['--rara']).status, 2);
  assert.equal(correr(['--ficha', json('roto.json', '{')]).status, 2);
});

test('basura que sí es JSON sale 1 sin traza', () => {
  for (const [i, v] of ['null', '[]', '"x"', '{}'].entries()) {
    const r = correr(['--ficha', json(`b${i}.json`, v)]);
    assert.equal(r.status, 1, v);
    assert.doesNotMatch(r.stderr, /at .*\.mjs/);
  }
});

test('el ejemplo sale 0 sin avisos y ordena los términos de la misma ventana', () => {
  const r = correr(['--ficha', EJEMPLO, '--json']);
  assert.equal(r.status, 0, r.stdout);
  const j = JSON.parse(r.stdout);
  assert.deepEqual(j.avisos, []);
  assert.deepEqual(j.lugares, { dicho: true, pantalla: true, descripcion: true });
  assert.equal(j.comparacion.terminos[0].termino, 'pastel de boda');
  assert.equal(j.comparacion.terminos[0].videos.length, 2);
});

test('la palabra cuenta en otro orden, en plural y pegada en un hashtag', () => {
  assert.equal(contiene('Bodas: pasteles que llegan enteros', 'pastel de boda'), true);
  assert.equal(contiene('mira esto #pasteldeboda', 'pastel de boda'), true);
  assert.equal(contiene('pastel de cumpleaños', 'pastel de boda'), false);
});

test('falta la palabra en pantalla o falta la descripción: falla', () => {
  const f = ejemplo();
  f.pantalla = 'Se me cayó todo';
  delete f.descripcion;
  const r = revisar(f);
  assert.equal(r.ok, false);
  assert.match(r.fallas.join(' '), /no sale en el texto en pantalla/);
  assert.match(r.fallas.join(' '), /falta «descripcion»/);
});

test(`más de ${HASHTAGS_MAX} hashtags falla; menos de 3 avisa; repetidos cuentan una vez`, () => {
  const f = ejemplo();
  f.hashtags = ['#uno', '#dos', '#tres', 'cuatro'];
  const r = revisar(f);
  assert.equal(r.hashtags.length, 7);
  assert.match(r.fallas.join(' '), /7 hashtags: TikTok cuenta 5/);
  const g = ejemplo();
  g.descripcion = 'Por qué se hunde un pastel de boda #pasteldeboda #PastelDeBoda';
  assert.equal(hashtagsDe(g).length, 2);
  const s = revisar(g);
  assert.equal(s.hashtags.length, 1);
  assert.match(s.avisos.join(' '), /1 hashtags: el punto de partida es de 3 a 5/);
  assert.match(s.avisos.join(' '), /repetidos/);
});

test('perfil sin el tema avisa (una vez, sin fallar)', () => {
  const f = ejemplo();
  f.perfil = { nombre_visible: 'Luz', bio: 'Hago cosas ricas', listas: [] };
  const r = revisar(f);
  assert.equal(r.ok, true);
  const a = r.avisos.join(' ');
  assert.match(a, /nombre visible/);
  assert.match(a, /la bio/);
  assert.match(a, /no hay listas/);
});

test('comparar ventanas distintas falla; sin ventana falla', () => {
  const f = ejemplo();
  f.comparar[1].ventana_dias = 7;
  assert.match(revisar(f).fallas.join(' '), /ventanas distintas \(14, 7 días\)/);
  const g = ejemplo();
  delete g.comparar[0].ventana_dias;
  assert.match(revisar(g).fallas.join(' '), /necesita «ventana_dias»/);
});
