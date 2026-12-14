// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// margen-tienda/margen.mjs: México con y sin RFC, tope del programa de envío, paquete de varias unidades, afiliado
// que sube la parte de la plataforma, margen negativo (sale 1), España al 9 %, país sin Shop (sale 1), tarifas
// propias por bandera y entradas inválidas. Datos ficticios escritos para esta prueba.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { calcular, cargarTarifas } from '../skills/margen-tienda/scripts/margen.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(RAIZ, 'skills', 'margen-tienda', 'scripts', 'margen.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'margen-'));
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
const T = cargarTarifas();

test('--help sale 0; sin país, precio inválido, coma de miles o descuento mayor que el precio salen 2', () => {
  assert.equal(correr(['--help']).status, 0);
  assert.equal(correr([]).status, 2);
  assert.equal(correr(['--rara']).status, 2);
  assert.equal(correr(['--pais', 'MX', '--costo', '10']).status, 2);
  assert.equal(correr(['--pais', 'MX', '--precio', '1,299', '--costo', '10']).status, 2);
  assert.equal(correr(['--pais', 'MX', '--precio', '-5', '--costo', '10']).status, 2);
  assert.equal(correr(['--pais', 'MX', '--precio', '100', '--costo', '10', '--descuento', '100']).status, 2);
  assert.equal(correr(['--pais', 'MX', '--precio', '100', '--costo', '10', '--unidades', '0']).status, 2);
  assert.equal(correr(['--pais', 'MX', '--precio', '100', '--costo', '10', '--rfc', 'tal-vez']).status, 2);
  assert.equal(correr(['--pais', 'MX', '--precio', '100', '--costo', '10', '--tarifas', path.join(tmp, 'no.json')]).status, 2);
});

test('México a 299 con costo 120: 6 % sobre venta neta, $6 por artículo y retenciones aparte', () => {
  const r = calcular({ pais: 'MX', precio: 299, costo: 120 }, T);
  assert.equal(r.shop, true);
  assert.equal(r.desglose.comision, 17.94);
  assert.equal(r.desglose.cargo_por_articulo, 6);
  assert.equal(r.margen, 155.06);
  assert.equal(r.retencion.isr, 7.48);
  assert.equal(r.retencion.iva, 23.92);
  assert.ok(r.avisos.some((a) => /Seller Center/.test(a)));
  assert.ok(r.avisos.some((a) => /calculadoras/.test(a)));
});

test('programa de envío: 8 % con tope de $40 por artículo', () => {
  const barato = calcular({ pais: 'MX', precio: 200, costo: 50, programa_envio: true }, T);
  assert.equal(barato.desglose.programa_envio, 16);
  const caro = calcular({ pais: 'MX', precio: 1000, costo: 300, programa_envio: true, unidades: 2 }, T);
  assert.equal(caro.desglose.programa_envio, 80);
});

test('sin RFC las retenciones suben a 20 % y 16 % y lo avisa', () => {
  const r = calcular({ pais: 'MX', precio: 100, costo: 20, rfc: false }, T);
  assert.equal(r.retencion.total, 36);
  assert.equal(r.retencion.con_rfc, false);
  assert.ok(r.avisos.some((a) => /Sin RFC/.test(a)));
});

test('descuento y paquete: la comisión va sobre la venta neta de todas las unidades', () => {
  const r = calcular({ pais: 'MX', precio: 150, descuento: 30, costo: 40, unidades: 3 }, T);
  assert.equal(r.desglose.venta_neta, 360);
  assert.equal(r.desglose.comision, 21.6);
  assert.equal(r.desglose.cargo_por_articulo, 18);
  assert.equal(r.margen_por_unidad, round((360 - 21.6 - 18 - 120) / 3));
});

test('afiliado al 25 %: la parte de plataforma y afiliado pasa del 28 % y lo dice', () => {
  const r = calcular({ pais: 'MX', precio: 300, costo: 60, afiliado_pct: 25 }, T);
  assert.ok(r.parte_plataforma_y_afiliado_pct > 28);
  assert.ok(r.avisos.some((a) => /18 % a 28 %/.test(a)));
});

test('margen delgado avisa; margen negativo sale 1 por CLI', () => {
  const delgado = calcular({ pais: 'MX', precio: 100, costo: 75 }, T);
  assert.ok(delgado.avisos.some((a) => /delgado/.test(a)));
  const r = correr(['--pais', 'MX', '--precio', '99', '--costo', '95']);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /NEGATIVO/);
});

test('España al 9 % en euros, sin retenciones mexicanas', () => {
  const r = calcular({ pais: 'ES', precio: 20, costo: 8 }, T);
  assert.equal(r.moneda, 'EUR');
  assert.equal(r.desglose.comision, 1.8);
  assert.equal(r.retencion, null);
  assert.ok(r.avisos.some((a) => /NIF/.test(a)));
});

test('Chile, Colombia o un país cualquiera: sin Shop confirmado, sale 1 y propone vender por fuera', () => {
  for (const pais of ['CL', 'co', 'VE']) {
    const r = correr(['--pais', pais, '--json']);
    assert.equal(r.status, 1, r.stderr);
    const j = JSON.parse(r.stdout);
    assert.equal(j.shop, false);
    assert.match(j.propuesta, /por fuera/);
  }
});

test('--tarifas propias cambian la comisión; un archivo de tarifas basura sale 1', () => {
  const propio = path.join(tmp, 'mias.json');
  const t = JSON.parse(JSON.stringify(T));
  t.paises.MX.comision_pct = 10;
  fs.writeFileSync(propio, JSON.stringify(t));
  const r = correr(['--pais', 'MX', '--precio', '100', '--costo', '10', '--tarifas', propio, '--json']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).desglose.comision, 10);
  for (const c of ['null', '[]', '{"paises":3}', '{']) {
    const b = path.join(tmp, `b${c.length}.json`);
    fs.writeFileSync(b, c);
    const x = correr(['--pais', 'MX', '--precio', '100', '--costo', '10', '--tarifas', b]);
    assert.equal(x.status, 1, `${c}: ${x.stderr}`);
    assert.doesNotMatch(x.stderr, /at .*\.mjs/);
  }
});

function round(x) {
  return Math.round(x * 100) / 100;
}
