// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// comunidad/ordenar-comentarios.mjs: montones por léxico, ruido y spam, posible menor y datos personales ocultos,
// ideas agrupadas por palabras en común, etiquetas que mandan sobre el léxico, CSV y JSON de conector, y basura.
// Comentarios ficticios escritos para esta prueba.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { clasificar, marcas, ocultarDatos, ordenar, leerComentarios, MAX_IDEAS } from '../skills/comunidad/scripts/ordenar-comentarios.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(RAIZ, 'skills', 'comunidad', 'scripts', 'ordenar-comentarios.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ordenar-'));
const archivo = (nombre, contenido) => {
  const r = path.join(tmp, nombre);
  fs.writeFileSync(r, contenido);
  return r;
};
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

const LOTE = [
  '@ana: ¿cuánto cuesta el pastel de chocolate?',
  '@beto: me encanta, gracias',
  '@caro: ¿cómo hago que no se baje el betún?',
  '@dani: ¿y qué haces para que el betún no se derrita con el calor?',
  '@eli: tengo 12 años y quiero uno para mi fiesta',
  '@fer: escríbeme a fer.perez@ejemplo.mx o al 33 1234 5678',
  '@gus: 🔥🔥🔥',
  '@hugo: sígueme y te sigo',
  '@ivan: mentira, eso no funciona',
  '@juan: ¿a qué temperatura va el horno?',
  '@kim: lo vi ayer en la tienda',
].join('\n');

test('--help sale 0; sin --archivo, opción rara o archivo que no existe salen 2', () => {
  assert.equal(correr(['--help']).status, 0);
  assert.equal(correr([]).status, 2);
  assert.equal(correr(['--rara']).status, 2);
  assert.equal(correr(['--archivo', path.join(tmp, 'no.txt')]).status, 2);
});

test('léxico: compra, pregunta, crítica, aplauso, ruido y lo que no reconoce', () => {
  assert.equal(clasificar('¿Hacen envíos a Monterrey?'), 'compra');
  assert.equal(clasificar('pásame el link porfa'), 'compra');
  assert.equal(clasificar('¿Por qué se agrieta?'), 'pregunta');
  assert.equal(clasificar('como le haces para que quede esponjoso'), 'pregunta');
  assert.equal(clasificar('Qué asco, horrible'), 'critica');
  assert.equal(clasificar('Excelente video, me sirvió'), 'aplauso');
  assert.equal(clasificar('🔥🔥'), 'ruido');
  assert.equal(clasificar('Primero!!'), 'ruido');
  assert.equal(clasificar('gana dinero desde casa https://ejemplo.mx'), 'ruido');
  assert.equal(clasificar('jajajajajajaja'), 'ruido');
  assert.equal(clasificar('lo vi ayer en la tienda'), null);
});

test('marcas: posible menor y datos personales; los datos salen ocultos', () => {
  assert.deepEqual(marcas('tengo 13 años'), ['posible_menor']);
  assert.deepEqual(marcas('voy en segundo de secundaria'), ['posible_menor']);
  assert.deepEqual(marcas('tengo 30 años'), []);
  assert.deepEqual(marcas('mi correo es zz@ejemplo.mx'), ['datos_personales']);
  assert.deepEqual(marcas('márcame al +52 33 1234 5678'), ['datos_personales']);
  assert.deepEqual(marcas('cuesta 350 pesos'), []);
  assert.equal(ocultarDatos('zz@ejemplo.mx o 33 1234 5678'), '[dato oculto] o [dato oculto]');
  assert.equal(ocultarDatos('cuesta 350'), 'cuesta 350');
});

test('un lote completo: conteos, alertas, ideas y nada de datos personales en la salida', () => {
  const r = ordenar(leerComentarios(LOTE, 'txt'));
  assert.equal(r.total, 11);
  assert.equal(r.conteos.compra, 1);
  assert.equal(r.conteos.pregunta, 3);
  assert.equal(r.conteos.critica, 1);
  assert.equal(r.conteos.aplauso, 1);
  assert.equal(r.conteos.ruido, 2);
  assert.equal(r.alertas.posible_menor.length, 1);
  assert.equal(r.alertas.datos_personales.length, 1);
  assert.ok(r.sin_clasificar.length >= 1);
  assert.equal(r.ideas[0].veces, 2);
  assert.match(r.ideas[0].tema, /betun/);
  assert.doesNotMatch(JSON.stringify(r), /ejemplo\.mx|1234 5678/);
});

test('ideas: no pasan de cinco aunque haya muchas preguntas distintas', () => {
  const muchas = ['molde', 'harina', 'azucar', 'vainilla', 'mantequilla', 'chocolate', 'canela'].map((w, i) => ({ id: String(i), usuario: '@x', texto: `¿qué ${w} usas?` }));
  assert.equal(ordenar(muchas).ideas.length, MAX_IDEAS);
});

test('--etiquetas manda sobre el léxico; una etiqueta inválida sale 1', () => {
  const entrada = archivo('lote.txt', LOTE);
  const ok = correr(['--archivo', entrada, '--etiquetas', archivo('e.json', JSON.stringify({ 11: 'compra', 1: 'aplauso' })), '--json']);
  assert.equal(ok.status, 0, ok.stderr);
  const j = JSON.parse(ok.stdout);
  assert.equal(j.comentarios.find((c) => c.id === '11').monton, 'compra');
  assert.equal(j.comentarios.find((c) => c.id === '1').origen, 'etiqueta');
  const mal = correr(['--archivo', entrada, '--etiquetas', archivo('m.json', JSON.stringify({ 1: 'insulto' }))]);
  assert.equal(mal.status, 1);
  assert.equal(correr(['--archivo', entrada, '--etiquetas', archivo('l.json', '[]')]).status, 1);
});

test('CSV con comas en el comentario y JSON del conector', () => {
  const csv = leerComentarios('usuario,texto\n@ana,"precio, por favor"\n@beto,me encanta, gracias\n', 'csv');
  assert.equal(csv.length, 2);
  assert.equal(csv[1].texto, 'me encanta, gracias');
  const json = leerComentarios(JSON.stringify({ comments: [{ id: 'c1', author: { username: 'zz' }, text: '¿precio?' }, { id: 'c2', text: '' }] }), 'json');
  assert.deepEqual(json, [{ id: 'c1', usuario: 'zz', texto: '¿precio?' }]);
});

test('basura: archivo vacío, JSON sin lista, null y roto salen 1 sin traza', () => {
  for (const [n, c] of [['v.txt', '\n\n'], ['s.json', '{"hola":1}'], ['n.json', 'null'], ['r.json', '[{']]) {
    const r = correr(['--archivo', archivo(n, c)]);
    assert.equal(r.status, 1, `${n}: ${r.stderr}`);
    assert.doesNotMatch(r.stderr, /at .*\.mjs/);
  }
});

test('«qué bonito!!» y «que bien te quedó» son aplauso, no pregunta; con «?» sigue siendo pregunta', async () => {
  const { clasificar } = await import('../skills/comunidad/scripts/ordenar-comentarios.mjs');
  for (const t of ['qué bonito!!', '¡qué hermoso!', 'que bien te quedó', 'que padre']) assert.equal(clasificar(t), 'aplauso', t);
  assert.equal(clasificar('que padre!!'), 'aplauso');
  assert.equal(clasificar('¿qué relleno usas?'), 'pregunta');
  assert.equal(clasificar('como hago el betún'), 'pregunta');
});
