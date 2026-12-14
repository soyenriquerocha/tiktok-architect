// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// donde-se-van/curva.mjs: caída en el arranque, mayor caída por segundo cruzada con el libreto, bucle sobre 100 %,
// curva en proporción, curva corta de un video largo, modo Studio sin segundo exacto, «vio completo» comparado solo
// con videos del mismo tramo y basura. Datos ficticios escritos para esta prueba.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { analizar, leerCurva, leerLibreto } from '../skills/donde-se-van/scripts/curva.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(RAIZ, 'skills', 'donde-se-van', 'scripts', 'curva.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'curva-'));
const archivo = (nombre, contenido) => {
  const r = path.join(tmp, nombre);
  fs.writeFileSync(r, typeof contenido === 'string' ? contenido : JSON.stringify(contenido));
  return r;
};
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

// 30 s: baja suave hasta el 11 y se desploma del 12 al 13.
const curva30 = Array.from({ length: 31 }, (_, s) => (s <= 12 ? 100 - s * 2 : s === 13 ? 50 : 50 - (s - 13)));
const libreto = [
  '# Libreto',
  '0-3: Abro con el pastel terminado',
  '3-12: Paso a paso del betún',
  '12-20 · Lista de ingredientes en pantalla',
  '[0:20-0:30] Cierre y pregunta',
].join('\n');

test('--help sale 0; sin datos, opción rara o números inválidos salen 2', () => {
  assert.equal(correr(['--help']).status, 0);
  assert.equal(correr([]).status, 2);
  assert.equal(correr(['--rara']).status, 2);
  assert.equal(correr(['--duracion', 'treinta', '--completo', '20']).status, 2);
  assert.equal(correr(['--curva', path.join(tmp, 'no.json')]).status, 2);
});

test('curva: arranque, mayor caída y el renglón del libreto en ese segundo', () => {
  const r = analizar({ curva: curva30, duracion: 30, libreto });
  assert.equal(r.modo, 'curva');
  assert.equal(r.tramo, '20 a 60 s');
  assert.equal(r.arranque.hasta_s, 3);
  assert.equal(r.arranque.se_va_pct, 6);
  assert.equal(r.mayor_caida.desde_s, 12);
  assert.equal(r.mayor_caida.hasta_s, 13);
  assert.equal(r.libreto.tramo, '12-20');
  assert.match(r.libreto.texto, /ingredientes/);
  assert.equal(r.bucle, false);
});

test('bucle: la retención final pasa de 100 % y lo dice', () => {
  const r = analizar({ curva: [100, 95, 92, 95, 104], duracion: 4 });
  assert.equal(r.bucle, true);
  assert.equal(r.final_pct, 104);
  assert.equal(r.tramo, 'menos de 20 s');
});

test('proporciones de 0 a 1 y objetos { second, value } se leen igual', () => {
  const p = leerCurva({ retention: [{ second: 0, value: 1 }, { second: 1, value: 0.8 }, { second: 2, value: 0.7 }] });
  assert.deepEqual(p.map((x) => x.pct), [100, 80, 70]);
  const pares = leerCurva([[0, 100], [5, 60]]);
  assert.equal(pares[1].s, 5);
});

test('curva de 61 puntos en un video de 90 s avisa que no se ve el final', () => {
  const r = analizar({ curva: Array.from({ length: 61 }, (_, s) => 100 - s), duracion: 90 });
  assert.equal(r.tramo, 'más de 60 s');
  assert.ok(r.avisos.some((a) => /61 puntos/.test(a)));
});

test('libreto sin segundos avisa; los formatos «a» y mm:ss se leen', () => {
  const r = analizar({ curva: curva30, duracion: 30, libreto: 'Solo texto sin tiempos' });
  assert.equal(r.libreto, null);
  assert.ok(r.avisos.some((a) => /tramos con segundos/.test(a)));
  const t = leerLibreto('- 3 a 6 s: muestro el molde\n[0:06-0:10] corte\n10-8: al revés no cuenta');
  assert.equal(t.length, 2);
  assert.equal(t[1].desde, 6);
});

test('modo Studio: tiempo promedio sobre duración y «vio completo» contra el mismo tramo', () => {
  const videos = [
    { duracion_s: 25, completo_pct: 30 }, { duracion_s: 40, completo_pct: 20 }, { duracion_s: 50, completo_pct: 24 },
    { duracion_s: 12, completo_pct: 70 }, { duracion_s: 90, completo_pct: 10 },
  ];
  const r = analizar({ duracion: 30, promedio: 12, completo: 18, videos });
  assert.equal(r.modo, 'studio');
  assert.equal(r.promedio.de_la_duracion_pct, 40);
  assert.equal(r.completo.videos_tramo, 3);
  assert.equal(r.completo.mediana_tramo, 24);
  assert.ok(r.avisos.some((a) => /segundo exacto/.test(a)));
  const pocos = analizar({ duracion: 10, completo: 50, videos });
  assert.match(pocos.completo.nota, /no comparo/);
});

test('por CLI con --videos de leer-export y --json', () => {
  const v = archivo('numeros.json', { videos: [{ duracion_s: 30, completo_pct: 20 }, { duracion_s: 35, completo_pct: 22 }, { duracion_s: 45, completo_pct: 30 }] });
  const r = correr(['--curva', archivo('c.json', curva30), '--duracion', '30', '--completo', '25', '--videos', v, '--libreto', archivo('l.md', libreto), '--json']);
  assert.equal(r.status, 0, r.stderr);
  const j = JSON.parse(r.stdout);
  assert.equal(j.completo.mediana_tramo, 22);
  assert.equal(j.libreto.tramo, '12-20');
});

test('basura: curva de un punto, negativos, texto, null, Studio sin duración y % fuera de rango salen 1', () => {
  const casos = [
    ['--curva', archivo('uno.json', [100])],
    ['--curva', archivo('neg.json', [100, -5])],
    ['--curva', archivo('txt.json', '"x"')],
    ['--curva', archivo('null.json', 'null')],
    ['--curva', archivo('roto.json', '[1,')],
    ['--promedio', '10'],
    ['--duracion', '30', '--completo', '140'],
    ['--curva', archivo('cero.json', [100, 90]), '--duracion', '0'],
  ];
  for (const args of casos) {
    const r = correr(args);
    assert.equal(r.status, 1, `${args.join(' ')}: ${r.stderr}`);
    assert.doesNotMatch(r.stderr, /at .*\.mjs/);
  }
});
