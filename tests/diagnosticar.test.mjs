// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// lectura-semanal/diagnosticar.mjs: veces la mediana y ganadores, regla de 48 horas, racha de restricción con
// referencia en los videos anteriores, menos de 12 videos sin evaluar racha, cuellos de «Para ti» y Búsqueda,
// vistas sobre seguidores, --hoy inválido y basura. Datos ficticios escritos para esta prueba.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { diagnosticar, GANADOR, RACHA_MINIMO } from '../skills/lectura-semanal/scripts/diagnosticar.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(RAIZ, 'skills', 'lectura-semanal', 'scripts', 'diagnosticar.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'diagnosticar-'));
const archivo = (nombre, contenido) => {
  const r = path.join(tmp, nombre);
  fs.writeFileSync(r, typeof contenido === 'string' ? contenido : JSON.stringify(contenido));
  return r;
};
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
const HOY = Date.parse('2026-12-13T23:59:59Z');
const dia = (n) => new Date(Date.parse('2026-10-01T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);

// 10 videos parejos de 300 vistas, uno de 900 (3×) y uno de hoy que no se mide.
function parejos() {
  const videos = [];
  for (let i = 0; i < 10; i++) videos.push({ fila: i + 1, fecha: dia(i * 3), titulo: `v${i + 1}`, vistas: 300, guardados: 2, compartidos: 1, fuentes: { para_ti: 40, busqueda: 2 } });
  videos.push({ fila: 11, fecha: dia(31), titulo: 'ganador', vistas: 900, guardados: 9, compartidos: 3, fuentes: { para_ti: 70, busqueda: 3 } });
  videos.push({ fila: 12, fecha: '2026-12-13', titulo: 'de hoy', vistas: 50, fuentes: {} });
  return { videos, avisos: [] };
}

test('--help sale 0; sin entrada, opción rara, --hoy o --seguidores inválidos salen 2', () => {
  assert.equal(correr(['--help']).status, 0);
  assert.equal(correr([]).status, 2);
  assert.equal(correr(['--rara']).status, 2);
  const n = archivo('n.json', parejos());
  assert.equal(correr(['--numeros', n, '--hoy', '2026-13-40']).status, 2);
  assert.equal(correr(['--numeros', n, '--hoy', '2026-02-30']).status, 2);
  assert.equal(correr(['--numeros', n, '--seguidores', '12,000']).status, 2);
  assert.equal(correr(['--numeros', path.join(tmp, 'no.json')]).status, 2);
});

test('mide contra la mediana propia, deja fuera lo de menos de 48 horas y propone rehacer al ganador', () => {
  const r = diagnosticar(parejos(), { hoy: HOY, seguidores: 2000 });
  assert.equal(r.cuenta.videos_medibles, 11);
  assert.equal(r.cuenta.excluidos_48h, 1);
  assert.equal(r.cuenta.mediana_vistas, 300);
  assert.equal(r.cuenta.ganadores, 1);
  assert.equal(r.rehacer.length, 1);
  assert.equal(r.rehacer[0].titulo, 'ganador');
  assert.equal(r.rehacer[0].veces_mediana, 3);
  assert.ok(3 >= GANADOR);
  assert.equal(r.videos[0].guardados_por_mil, 10);
  assert.equal(r.videos[0].vistas_sobre_seguidores_pct, 45);
  assert.equal(r.confianza, 'media');
  assert.equal(r.restriccion.evaluada, false);
  assert.match(r.restriccion.nota, /no castigo/);
  assert.ok(r.cuellos.some((c) => c.id === 'para-ti-bajo'));
  assert.ok(r.cuellos.some((c) => c.id === 'busqueda-baja'));
  assert.ok(r.avisos.some((a) => /menos de 10,000/.test(a)));
});

test('racha: 8 de los últimos 12 bajo 1/5 de la mediana de los anteriores es sospecha; 7 no', () => {
  const armar = (bajos) => {
    const videos = [];
    for (let i = 0; i < 8; i++) videos.push({ fila: i + 1, fecha: dia(i), vistas: 1000 });
    for (let i = 0; i < 12; i++) videos.push({ fila: 9 + i, fecha: dia(10 + i), vistas: i < bajos ? 100 : 900 });
    return { videos };
  };
  const si = diagnosticar(armar(RACHA_MINIMO), { hoy: HOY });
  assert.equal(si.restriccion.evaluada, true);
  assert.equal(si.restriccion.sospecha, true);
  assert.equal(si.restriccion.bajo_umbral, 8);
  assert.equal(si.restriccion.referencia_vistas, 1000);
  assert.match(si.restriccion.referencia_de, /8 videos anteriores/);
  const no = diagnosticar(armar(RACHA_MINIMO - 1), { hoy: HOY });
  assert.equal(no.restriccion.sospecha, false);
  assert.match(no.restriccion.nota, /gancho, tema y constancia/);
});

test('con justo 12 videos la referencia es la de todos y lo dice', () => {
  const videos = Array.from({ length: 12 }, (_, i) => ({ fila: i + 1, fecha: dia(i), vistas: 500 }));
  const r = diagnosticar({ videos }, { hoy: HOY });
  assert.equal(r.restriccion.evaluada, true);
  assert.match(r.restriccion.referencia_de, /confianza baja/);
  assert.ok(r.cuellos.some((c) => c.id === 'sin-ganadores'));
});

test('lee el export directo con --archivo y saca JSON', () => {
  const csv = 'Post time,Video views,Saves,Shares\n2026-11-01,400,4,1\n2026-11-03,800,10,2\n2026-11-05,300,1,0\n';
  const r = correr(['--archivo', archivo('e.csv', csv), '--hoy', '2026-12-13', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const j = JSON.parse(r.stdout);
  assert.equal(j.cuenta.mediana_vistas, 400);
  assert.equal(j.confianza, 'sin patrón');
});

test('todo de menos de 48 horas, JSON sin videos, null y texto salen 1 sin traza', () => {
  const recientes = { videos: [{ fila: 1, fecha: '2026-12-12', vistas: 100 }] };
  for (const [nombre, c] of [['recientes.json', recientes], ['vacio.json', { videos: [] }], ['null.json', 'null'], ['texto.json', '"x"'], ['roto.json', '{']]) {
    const r = correr(['--numeros', archivo(nombre, c), '--hoy', '2026-12-13']);
    assert.equal(r.status, 1, `${nombre}: ${r.stderr}`);
    assert.doesNotMatch(r.stderr, /at .*\.mjs/);
  }
  const r = correr(['--numeros', archivo('rec2.json', recientes), '--hoy', '2026-12-13']);
  assert.match(r.stderr, /48 horas/);
});
