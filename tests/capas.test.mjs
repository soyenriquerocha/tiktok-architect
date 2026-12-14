// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// primeros-segundos/capas.mjs: el ejemplo pasa con las cuatro aperturas listas; capa faltante, texto o frase largos,
// saludo y palabra clave ausente fallan; una sola familia falla; ordena por puntaje; basura sale 1 o 2.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { revisar, contiene, TEXTO_MAX, FRASE_MAX } from '../skills/primeros-segundos/scripts/capas.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(RAIZ, 'skills', 'primeros-segundos', 'scripts', 'capas.mjs');
const EJEMPLO = path.join(RAIZ, 'skills', 'primeros-segundos', 'assets', 'aperturas-ejemplo.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'capas-'));
const json = (nombre, obj) => {
  const r = path.join(tmp, nombre);
  fs.writeFileSync(r, typeof obj === 'string' ? obj : JSON.stringify(obj));
  return r;
};
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
const ejemplo = () => JSON.parse(fs.readFileSync(EJEMPLO, 'utf8'));

test('--help sale 0; sin --aperturas, opción rara o JSON roto salen 2', () => {
  assert.equal(correr(['--help']).status, 0);
  assert.equal(correr([]).status, 2);
  assert.equal(correr(['--rara']).status, 2);
  assert.equal(correr(['--aperturas', json('roto.json', '[')]).status, 2);
});

test('basura que sí es JSON sale 1 sin traza', () => {
  for (const [i, v] of ['null', '{}', '"x"', '[]'].entries()) {
    const r = correr(['--aperturas', json(`b${i}.json`, v)]);
    assert.equal(r.status, 1, v);
    assert.doesNotMatch(r.stderr, /at .*\.mjs/);
  }
});

test('el ejemplo sale 0 con las cuatro aperturas listas y 10/10', () => {
  const r = correr(['--aperturas', EJEMPLO, '--json']);
  assert.equal(r.status, 0, r.stdout);
  const j = JSON.parse(r.stdout);
  assert.equal(j.aperturas.length, 4);
  assert.ok(j.aperturas.every((a) => a.lista && a.puntaje === 10));
  assert.deepEqual(j.avisos, []);
});

test('la palabra clave cuenta en cualquier orden y en plural', () => {
  assert.equal(contiene('Bodas: el pastel que no se cae', 'pastel de boda'), true);
  assert.equal(contiene('El pastel que no se cae', 'pastel de boda'), false);
});

test(`texto de más de ${TEXTO_MAX} palabras, frase de más de ${FRASE_MAX}, saludo y capa vacía fallan`, () => {
  const d = ejemplo();
  d.aperturas[0].texto = 'Por qué se hunde un pastel de boda y cómo evitarlo hoy';
  d.aperturas[1].frase = 'Si te casas en enero tienes que pedir tu pastel de boda hoy mismo';
  d.aperturas[2].frase = 'Hola, en este video te enseño mi pastel de boda';
  d.aperturas[3].visual = '';
  const r = revisar(d);
  const f = r.aperturas.flatMap((a) => a.fallas).join(' ');
  assert.match(f, /texto en pantalla de 12 palabras/);
  assert.match(f, /primera frase de 14 palabras/);
  assert.match(f, /saludo/);
  assert.match(f, /falta la capa: visual/);
  assert.equal(r.ok, false);
  assert.match(r.fallas.join(' '), /ninguna apertura queda lista/);
});

test('sin la palabra clave la apertura falla; --palabra-clave pisa la del JSON', () => {
  const r = correr(['--aperturas', EJEMPLO, '--palabra-clave', 'galletas navideñas', '--json']);
  assert.equal(r.status, 1);
  assert.match(JSON.parse(r.stdout).aperturas[0].fallas.join(' '), /galletas navideñas/);
});

test('una sola familia falla aunque las aperturas estén bien', () => {
  const d = ejemplo();
  for (const a of d.aperturas) a.familia = 'directa';
  const r = revisar(d);
  assert.equal(r.ok, false);
  assert.match(r.fallas.join(' '), /1 familia distinta/);
});

test('ordena: la lista con más puntaje primero; familia rara falla; menos de 4 avisa', () => {
  const d = ejemplo();
  d.aperturas[0].familia = 'misterio';
  d.aperturas = d.aperturas.slice(0, 3);
  const r = revisar(d);
  assert.equal(r.aperturas[r.aperturas.length - 1].n, 1);
  assert.match(r.aperturas.find((a) => a.n === 1).fallas.join(' '), /familia «misterio»/);
  assert.match(r.avisos.join(' '), /hay 3 aperturas/);
  assert.equal(r.ok, true);
});

test('«duda» sin pregunta ni hueco avisa', () => {
  const d = ejemplo();
  d.aperturas[0].texto = 'Pastel de boda hundido';
  d.aperturas[0].frase = 'Este pastel de boda se hundió ayer.';
  assert.match(revisar(d).aperturas.find((a) => a.n === 1).avisos.join(' '), /no se nota la pregunta/);
});
