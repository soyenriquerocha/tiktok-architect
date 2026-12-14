// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// banco-de-temas/ordenar-temas.mjs: saca preguntas, junta singular y plural sin tildes, ordena por fuentes distintas
// y búsquedas con pocos videos, avisa del tema sin pilar y responde con 1 o 2 ante entradas basura.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ordenar, esPregunta, palabras, normalizar } from '../skills/banco-de-temas/scripts/ordenar-temas.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(RAIZ, 'skills', 'banco-de-temas', 'scripts', 'ordenar-temas.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'temas-'));
const json = (nombre, obj) => {
  const r = path.join(tmp, nombre);
  fs.writeFileSync(r, typeof obj === 'string' ? obj : JSON.stringify(obj));
  return r;
};
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

const base = () => ({
  pilares: ['pasteles por encargo', 'precios', 'detrás del horno'],
  fuentes: [
    { tipo: 'busqueda', nombre: 'insights', items: [{ texto: 'precio de pastel por encargo', pocos_videos: true }, 'pastel tres leches sin horno'] },
    { tipo: 'comentarios', nombre: 'video lunes', texto: '¿Cuánto cobras por un pastel de encargo? ¿Haces envíos a Zapopan?\n¡Qué bonito!\ncomo haces el tres leches sin horno' },
    { tipo: 'atipico', nombre: 'cuenta del nicho', items: ['Cuánto cobrar por un pastel por encargo'] },
    { tipo: 'comunidad', nombre: 'memoria/temas.md', texto: '¿Los envíos a Zapopan cuestan extra?' },
  ],
});

test('--help sale 0; sin --fuentes, opción rara o JSON roto salen 2', () => {
  assert.equal(correr(['--help']).status, 0);
  assert.equal(correr([]).status, 2);
  assert.equal(correr(['--rara']).status, 2);
  assert.equal(correr(['--fuentes', json('roto.json', '{ no')]).status, 2);
  assert.equal(correr(['--fuentes', path.join(tmp, 'no-existe.json')]).status, 2);
});

test('basura que sí es JSON (null, [], "x", número) sale 1 sin traza', () => {
  for (const [i, v] of ['null', '[]', '"x"', '7'].entries()) {
    const r = correr(['--fuentes', json(`basura-${i}.json`, v)]);
    assert.equal(r.status, 1, v);
    assert.doesNotMatch(r.stderr, /at .*\.mjs/);
  }
});

test('preguntas: con signos, sin signos y exclamaciones', () => {
  assert.equal(esPregunta('¿haces envíos?'), true);
  assert.equal(esPregunta('como haces el relleno'), true);
  assert.equal(esPregunta('¡Qué bonito!'), false);
  assert.equal(esPregunta('me encantó'), false);
});

test('normaliza tildes y junta singular con plural', () => {
  assert.equal(normalizar('¿Cuánto CUESTA?'), 'cuanto cuesta');
  assert.deepEqual(palabras('pasteles'), palabras('pastel'));
});

test('ordena por fuentes distintas y marca pocos videos; el aplauso no cuenta', () => {
  const r = ordenar(base());
  assert.equal(r.ok, true);
  assert.equal(r.temas[0].fuentes_distintas, 3);
  assert.equal(r.temas[0].pocos_videos, true);
  assert.equal(r.temas[0].pilar, 'pasteles por encargo');
  assert.ok(r.temas.every((t) => !/bonito/i.test(t.tema)));
  assert.ok(r.descartadas >= 1);
});

test('el tema que no cae en ningún pilar da aviso', () => {
  const r = ordenar(base());
  const envios = r.temas.find((t) => /zapopan/i.test(t.tema));
  assert.ok(envios, JSON.stringify(r.temas));
  assert.equal(envios.pilar, null);
  assert.match(r.avisos.join(' '), /Zapopan.*ningún pilar/);
});

test('--pilares pisa los del JSON y el CLI con --json devuelve lo mismo', () => {
  const p = base();
  const r = correr(['--fuentes', json('ok.json', p), '--pilares', 'envíos a domicilio;precios', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const j = JSON.parse(r.stdout);
  assert.equal(j.temas.find((t) => /zapopan/i.test(t.tema)).pilar, 'envíos a domicilio');
});

test('sin preguntas útiles sale 1; tipo de fuente desconocido falla', () => {
  const r = ordenar({ fuentes: [{ tipo: 'comentarios', nombre: 'x', texto: '¡Qué bonito!\nme encanta' }] });
  assert.equal(r.ok, false);
  assert.match(r.fallas.join(' '), /ningún tema/);
  const t = ordenar({ fuentes: [{ tipo: 'scraping', texto: '¿hola?' }] });
  assert.match(t.fallas.join(' '), /tipo «scraping» desconocido/);
});
