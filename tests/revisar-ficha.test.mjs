// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// antes-de-subir/revisar-ficha.mjs: la ficha de ejemplo pasa; decisión vacía, marca sin interruptor o en privado,
// industria prohibida con marca, IA sin etiqueta, música de tendencia en cuenta de empresa, material ajeno sin aporte
// y testimonios inventados bloquean; requisitos por país avisan; basura sale 1 o 2.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { revisar, INDUSTRIAS_PROHIBIDAS } from '../skills/antes-de-subir/scripts/revisar-ficha.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(RAIZ, 'skills', 'antes-de-subir', 'scripts', 'revisar-ficha.mjs');
const EJEMPLO = path.join(RAIZ, 'skills', 'antes-de-subir', 'assets', 'ficha-ejemplo.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ficha-'));
const json = (nombre, obj) => {
  const r = path.join(tmp, nombre);
  fs.writeFileSync(r, typeof obj === 'string' ? obj : JSON.stringify(obj));
  return r;
};
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
const ejemplo = () => JSON.parse(fs.readFileSync(EJEMPLO, 'utf8'));
const textos = (r, k = 'bloqueos') => r[k].map((x) => x.texto).join(' ');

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

test('la ficha de ejemplo sale 0 y recuerda Content Check Lite y el tipo de contenido comercial', () => {
  const r = correr(['--ficha', EJEMPLO, '--json']);
  assert.equal(r.status, 0, r.stdout);
  const j = JSON.parse(r.stdout);
  assert.deepEqual(j.avisos, []);
  assert.match(j.recordatorios.join(' '), /Content Check Lite/);
  assert.match(j.recordatorios.join(' '), /Tu marca/);
});

test('una decisión vacía bloquea', () => {
  const f = ejemplo();
  f.musica = '';
  delete f.ia_realista;
  const r = revisar(f);
  assert.equal(r.ok, false);
  assert.match(textos(r), /«ia_realista» está vacío/);
  assert.match(textos(r), /«musica» está vacío/);
});

test('marca sin interruptor, en privado o sin privacidad decidida bloquea', () => {
  const f = ejemplo();
  f.interruptor_comercial = false;
  f.privacidad = 'solo-yo';
  const t = textos(revisar(f));
  assert.match(t, /interruptor de contenido comercial está apagado/);
  assert.match(t, /no puede quedar en privado/);
  const g = ejemplo();
  delete g.privacidad;
  assert.match(textos(revisar(g)), /«privacidad» está vacía/);
});

test('cada industria prohibida bloquea con marca y solo avisa sin pago', () => {
  for (const k of Object.keys(INDUSTRIAS_PROHIBIDAS)) {
    const f = ejemplo();
    f.industria = k;
    assert.equal(revisar(f).ok, false, k);
    f.pago_o_regalo = false;
    const r = revisar(f);
    assert.equal(r.ok, true, k);
    assert.match(textos(r, 'avisos'), /revisa las Normas/);
  }
});

test('IA realista sin etiqueta bloquea; con etiqueta pasa', () => {
  const f = ejemplo();
  f.ia_realista = true;
  assert.match(textos(revisar(f)), /etiqueta/);
  f.etiqueta_ia = true;
  assert.equal(revisar(f).ok, true);
});

test('cuenta de empresa con música de tendencia bloquea; con CML recuerda la licencia', () => {
  const f = ejemplo();
  f.tipo_cuenta = 'empresa';
  f.musica = 'tendencia';
  assert.match(textos(revisar(f)), /Commercial Music Library/);
  f.musica = 'cml';
  const r = revisar(f);
  assert.equal(r.ok, true);
  assert.match(r.recordatorios.join(' '), /solo para TikTok/);
});

test('material ajeno sin aporte y testimonios inventados bloquean', () => {
  const f = ejemplo();
  f.material_ajeno = true;
  f.testimonios = 'inventados';
  const t = textos(revisar(f));
  assert.match(t, /sin aporte propio/);
  assert.match(t, /testimonios/);
  f.material_ajeno = true;
  f.aporte_propio = 'Explico paso a paso por qué falló y cómo lo arreglo';
  f.testimonios = 'reales';
  assert.equal(revisar(f).ok, true);
});

test('requisitos por país: menores en MX y tráilers en ES avisan; valores raros bloquean', () => {
  const f = ejemplo();
  f.dirigido_a_menores = true;
  assert.match(textos(revisar(f), 'avisos'), /en MX.*mayores de 18/);
  const g = ejemplo();
  g.pais = 'ES';
  g.trailer = true;
  assert.match(textos(revisar(g), 'avisos'), /en ES, los tráilers/);
  const h = ejemplo();
  h.pais = 'mexico';
  h.musica = 'reggaeton';
  h.ia_realista = 'no';
  const t = textos(revisar(h));
  assert.match(t, /código de 2 letras/);
  assert.match(t, /«musica» «reggaeton» no válido/);
  assert.match(t, /true o false/);
});
