// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// lote-semanal/armar-lote.mjs: el ejemplo (3 videos en 5 horas, grabando el miércoles) cabe; pasarse de horas o de
// videos falla; un pilar que repite formato falla; ganadores contra la mediana propia; serie cuando un formato gana
// dos veces; videos de menos de 48 h no cuentan; basura sale 1 o 2.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { revisar, mediana, pilaresDeMarca, MINUTOS_VIDEO, TANDA, VARIACIONES } from '../skills/lote-semanal/scripts/armar-lote.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(RAIZ, 'skills', 'lote-semanal', 'scripts', 'armar-lote.mjs');
const EJEMPLO = path.join(RAIZ, 'skills', 'lote-semanal', 'assets', 'lote-ejemplo.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lote-'));
const json = (nombre, obj) => {
  const r = path.join(tmp, nombre);
  fs.writeFileSync(r, typeof obj === 'string' ? obj : JSON.stringify(obj));
  return r;
};
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
const ejemplo = () => JSON.parse(fs.readFileSync(EJEMPLO, 'utf8'));

test('--help sale 0; sin --lote, opción rara, JSON roto o --hoy inválido salen 2', () => {
  assert.equal(correr(['--help']).status, 0);
  assert.equal(correr([]).status, 2);
  assert.equal(correr(['--rara']).status, 2);
  assert.equal(correr(['--lote', json('roto.json', '{')]).status, 2);
  assert.equal(correr(['--lote', EJEMPLO, '--hoy', '2026-02-31']).status, 2);
  assert.equal(correr(['--lote', EJEMPLO, '--horas', 'muchas']).status, 2);
});

test('basura que sí es JSON sale 1 sin traza', () => {
  for (const [i, v] of ['null', '[]', '"x"'].entries()) {
    const r = correr(['--lote', json(`b${i}.json`, v)]);
    assert.equal(r.status, 1);
    assert.doesNotMatch(r.stderr, /at .*\.mjs/);
  }
});

test('el ejemplo (3 videos en 5 horas, grabando el miércoles) cabe sin fallas ni avisos', () => {
  const r = correr(['--lote', EJEMPLO, '--hoy', '2026-12-13', '--json']);
  assert.equal(r.status, 0, r.stdout);
  const j = JSON.parse(r.stdout);
  assert.equal(j.minutos, 3 * MINUTOS_VIDEO);
  assert.equal(j.tope_minutos, 300);
  assert.deepEqual(j.avisos, []);
  assert.deepEqual(j.agenda, { escribir: 'mar', grabar: 'mie', editar: 'jue' });
  assert.equal(j.ganadores.length, 2);
  assert.match(j.sugerencias.join(' '), /a-camara.*serie/);
});

// La recomendación por defecto de la entrevista (3 videos, 5 horas) tiene que caber con los minutos de fábrica.
test('3 videos con los minutos de fábrica caben en 5 horas; 4 ya no', () => {
  const l = ejemplo();
  assert.equal(revisar(l, { horas: 5, videos: 3 }).ok, true);
  l.tanda[3].dia = 'sab';
  const r = revisar(l, { horas: 5, videos: 4 });
  assert.equal(r.ok, false);
  assert.match(r.fallas.join(' '), /400 minutos.*no cabe/);
});

test('si el ejemplo de respuestas de empezar trae videos y horas, también cabe', () => {
  const ref = path.join(RAIZ, 'skills', 'empezar', 'references', 'plantilla-agente.md');
  if (!fs.existsSync(ref)) return;
  const texto = fs.readFileSync(ref, 'utf8');
  const v = texto.match(/"VIDEOS_SEMANA"\s*:\s*"?(\d+)"?/);
  const h = texto.match(/"HORAS_SEMANA"\s*:\s*"?(\d+(?:\.\d+)?)"?/);
  if (!v || !h) return;
  const l = ejemplo();
  const n = Number(v[1]);
  l.tanda.forEach((t, i) => { if (i < n) t.dia = ['lun', 'mie', 'vie', 'sab', 'mar', 'jue', 'dom'][i % 7]; else delete t.dia; });
  const r = revisar(l, { horas: Number(h[1]), videos: n });
  assert.ok(!r.fallas.some((f) => /no cabe/.test(f)), r.fallas.join(' · '));
});

test('publicar el día de edición o antes falla: el video todavía no está grabado ni editado', () => {
  const l = ejemplo();
  l.tanda[0].dia = 'lun';
  l.tanda[1].dia = 'jue';
  const r = revisar(l);
  assert.equal(r.ok, false);
  assert.match(r.fallas.join(' '), /se publica lun, jue y el lote se graba el mie y se edita el jue/);
  assert.match(r.fallas.join(' '), /vie, sab, dom/);
  const dom = ejemplo();
  dom.dia_grabacion = 'dom';
  assert.match(revisar(dom).fallas.join(' '), /semana siguiente/);
  const variable = ejemplo();
  variable.dia_grabacion = 'variable';
  variable.tanda[0].dia = 'lun';
  assert.equal(revisar(variable).ok, true);
});

test('más videos que los sostenibles falla', () => {
  const l = ejemplo();
  l.tanda[3].dia = 'sab';
  l.horas_semana = 20;
  assert.match(revisar(l).fallas.join(' '), /4 videos esta semana con 3 sostenibles/);
});

test('un pilar que repite formato dos veces seguidas falla (contando el historial)', () => {
  const l = ejemplo();
  l.tanda[1].formato = 'voz-en-off'; // el último de ese pilar en el historial fue voz-en-off
  assert.match(revisar(l).fallas.join(' '), /«pasteles por encargo» repite el formato «voz-en-off»/);
});

test('mediana, ganadores y los de menos de 48 h', () => {
  assert.equal(mediana([5, 1, 3]), 3);
  assert.equal(mediana([4, 1, 3, 2]), 2.5);
  const l = ejemplo();
  l.historial.push({ titulo: 'recién subido', vistas: 99999, fecha: '2026-12-12', formato: 'pov', pilar: 'precios' });
  const r = revisar(l, { hoy: '2026-12-13' });
  assert.ok(!r.ganadores.some((g) => g.titulo === 'recién subido'));
  assert.match(r.avisos.join(' '), /menos de 48 h/);
});

test('con menos de 5 videos medidos no hay ganadores y la variación da aviso', () => {
  const l = ejemplo();
  l.historial = l.historial.slice(0, 3);
  const r = revisar(l);
  assert.equal(r.ganadores.length, 0);
  assert.match(r.avisos.join(' '), /todavía no hay mediana confiable/);
  assert.match(r.avisos.join(' '), /variación pero todavía no hay ganadores/);
});

test(`la mezcla de la tanda: ${VARIACIONES} variaciones de ${TANDA}`, () => {
  const l = ejemplo();
  l.tanda[3].tipo = 'nueva';
  delete l.tanda[3].de;
  assert.match(revisar(l).avisos.join(' '), /2 variaciones de ganadores.*es 3/);
});

test('fuera de 3 a 5 por semana avisa; valores inválidos fallan', () => {
  const l = ejemplo();
  l.videos_semana = 2;
  l.tanda[2].dia = null;
  assert.match(revisar(l).avisos.join(' '), /fuera de 3 a 5/);
  const m = ejemplo();
  m.horas_semana = '5';
  m.tanda[0].formato = 'baile';
  m.tanda[1].pilar = 'recetas';
  m.tanda[2].dia = 'lunes2';
  m.tanda[0].minutos = -50;
  const f = revisar(m).fallas.join(' ');
  assert.match(f, /horas_semana/);
  assert.match(f, /formato «baile»/);
  assert.match(f, /pilar «recetas»/);
  assert.match(f, /día «lunes2»/);
  assert.match(f, /mayor que cero/);
});

test('--marca lee los pilares de memoria/marca.md cuando el JSON no los trae', () => {
  assert.deepEqual(pilaresDeMarca('# Marca\n\n## Pilares\n- uno\n- dos\n3. tres\n\n## Otra\n- no'), ['uno', 'dos', 'tres']);
  const l = ejemplo();
  delete l.pilares;
  const marca = path.join(tmp, 'marca.md');
  fs.writeFileSync(marca, '## Pilares\n- pasteles por encargo\n- precios\n');
  const r = correr(['--lote', json('sin-pilares.json', l), '--marca', marca, '--json']);
  assert.equal(r.status, 1);
  assert.match(JSON.parse(r.stdout).fallas.join(' '), /«detrás del horno» no está en tus pilares/);
});
