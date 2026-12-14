// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// libreto/cronometro.mjs: el ejemplo mide 31.5 s sin fallas; huecos de más de 4 s fallan; el resultado tarde falla;
// sin cierre o con dos cierres falla; cruzar o rozar el minuto avisa; --ppm cambia los tiempos; basura sale 1 o 2.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { medir, PPM } from '../skills/libreto/scripts/cronometro.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(RAIZ, 'skills', 'libreto', 'scripts', 'cronometro.mjs');
const EJEMPLO = path.join(RAIZ, 'skills', 'libreto', 'assets', 'libreto-ejemplo.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'crono-'));
const json = (nombre, obj) => {
  const r = path.join(tmp, nombre);
  fs.writeFileSync(r, typeof obj === 'string' ? obj : JSON.stringify(obj));
  return r;
};
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
const ejemplo = () => JSON.parse(fs.readFileSync(EJEMPLO, 'utf8'));
const palabras = (n) => Array.from({ length: n }, (_, i) => `palabra${i}`).join(' ');

test('--help sale 0; sin --libreto, opción rara, JSON roto, --ppm u --objetivo fuera de rango salen 2', () => {
  assert.equal(correr(['--help']).status, 0);
  assert.equal(correr([]).status, 2);
  assert.equal(correr(['--rara']).status, 2);
  assert.equal(correr(['--libreto', json('roto.json', '{')]).status, 2);
  assert.equal(correr(['--libreto', EJEMPLO, '--ppm', '10']).status, 2);
  assert.equal(correr(['--libreto', EJEMPLO, '--objetivo', '0']).status, 2);
});

test('basura que sí es JSON sale 1 sin traza', () => {
  for (const [i, v] of ['null', '[]', '"x"', '{}'].entries()) {
    const r = correr(['--libreto', json(`b${i}.json`, v)]);
    assert.equal(r.status, 1, v);
    assert.doesNotMatch(r.stderr, /at .*\.mjs/);
  }
});

test(`el ejemplo mide 31.5 s a ${PPM} ppm sin fallas ni avisos`, () => {
  const r = correr(['--libreto', EJEMPLO, '--json']);
  assert.equal(r.status, 0, r.stdout);
  const j = JSON.parse(r.stdout);
  assert.equal(j.total, 31.5);
  assert.deepEqual(j.avisos, []);
  assert.equal(j.tramos[1].inicio, 3.8);
});

test('un tramo de más de 4 s sin cambios falla y dice cuántos cambios faltan', () => {
  const l = ejemplo();
  l.tramos[2].cambios = 0; // 15 palabras = 5.6 s
  const f = medir(l).fallas.join(' ');
  assert.match(f, /tramo 3 \(prueba\): 5\.6 s con 0 cambios.*agrega 1 cambio/);
});

test('el resultado después del primer 25% falla', () => {
  const l = ejemplo();
  l.tramos.splice(1, 0, { tipo: 'contexto', dice: palabras(30), pantalla: 'x', cambios: 5 });
  assert.match(medir(l, { objetivo: 43 }).fallas.join(' '), /el resultado empieza en el segundo/);
});

test('sin cierre, dos cierres o cierre fuera del final fallan; sin apertura falla', () => {
  const a = ejemplo();
  a.tramos.pop();
  assert.match(medir(a).fallas.join(' '), /no hay «cierre»/);
  const b = ejemplo();
  b.tramos.push({ ...b.tramos[6] });
  assert.match(medir(b).fallas.join(' '), /hay 2 cierres/);
  const c = ejemplo();
  c.tramos.push(c.tramos.splice(6, 1)[0]);
  c.tramos.splice(5, 0, c.tramos.pop());
  assert.match(medir(c).fallas.join(' '), /último tramo/);
  const d = ejemplo();
  d.tramos[0].tipo = 'contexto';
  assert.match(medir(d).fallas.join(' '), /primer tramo/);
});

test('pasar del minuto y quedar a menos de 10 s avisan; el objetivo lejano falla', () => {
  const l = ejemplo();
  l.objetivo = 65;
  l.tramos.splice(5, 0, { tipo: 'paso', dice: palabras(90), pantalla: 'x', cambios: 9 });
  const r = medir(l);
  assert.equal(r.minuto, 'largo');
  assert.match(r.avisos.join(' '), /pasa del minuto/);
  const m = ejemplo();
  m.objetivo = 55;
  m.tramos.splice(5, 0, { tipo: 'paso', dice: palabras(60), pantalla: 'x', cambios: 6 });
  assert.equal(medir(m).minuto, 'cerca');
  assert.match(medir(ejemplo(), { objetivo: 60 }).fallas.join(' '), /objetivo/);
});

test('--ppm más rápido acorta el video; «segundos» manda en tramos sin voz', () => {
  assert.ok(medir(ejemplo(), { ppm: 200 }).total < 31.5);
  const l = ejemplo();
  l.tramos.splice(3, 0, { tipo: 'prueba', dice: '', pantalla: 'toma del pastel girando', segundos: 3 });
  const r = medir(l);
  assert.equal(r.tramos[3].segundos, 3);
  const v = ejemplo();
  v.tramos[1] = { tipo: 'resultado', dice: '', pantalla: '' };
  assert.match(medir(v).fallas.join(' '), /no dice nada/);
});
