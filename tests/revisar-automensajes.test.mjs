// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// comunidad/revisar-automensajes.mjs: un juego que cabe pasa; cada tope oficial (250, 40/500, 80/200) justo en el
// límite pasa y uno más no; emojis cuentan uno; palabra clave repetida (con y sin tildes), pedir datos, mandar a
// otra app, vacíos y [FALTA] no pasan; enlace propio solo avisa; basura sale 1. Textos ficticios para esta prueba.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { revisar, largo, TOPES } from '../skills/comunidad/scripts/revisar-automensajes.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(RAIZ, 'skills', 'comunidad', 'scripts', 'revisar-automensajes.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'automensajes-'));
const archivo = (nombre, contenido) => {
  const r = path.join(tmp, nombre);
  fs.writeFileSync(r, typeof contenido === 'string' ? contenido : JSON.stringify(contenido));
  return r;
};
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
const BUENO = {
  bienvenida: '¡Hola! Gracias por escribirle a Horno. Si buscas precios, escribe PRECIO; si quieres saber de envíos, toca la pregunta de abajo.',
  palabras_clave: [{ palabra: 'precio', respuesta: 'Los pasteles de 12 porciones empiezan en [precio que tú pones]. Te contesto en persona en cuanto pueda.' }],
  preguntas: [{ pregunta: '¿Hacen envíos?', respuesta: 'Entregamos en la zona metropolitana de Guadalajara. Te confirmo fecha por aquí mismo.' }],
};

test('--help sale 0; sin --archivo, opción rara o archivo que no existe salen 2', () => {
  assert.equal(correr(['--help']).status, 0);
  assert.equal(correr([]).status, 2);
  assert.equal(correr(['--rara']).status, 2);
  assert.equal(correr(['--archivo', path.join(tmp, 'no.json')]).status, 2);
});

test('un juego que cabe pasa y avisa de la revisión de 1 a 5 días', () => {
  const r = revisar(BUENO);
  assert.deepEqual(r.problemas, []);
  assert.equal(r.pasa, true);
  assert.ok(r.avisos.some((a) => /1 a 5 días/.test(a)));
  assert.equal(correr(['--archivo', archivo('ok.json', BUENO)]).status, 0);
});

test('cada tope: justo en el límite pasa, uno más no', () => {
  const x = (n) => 'a'.repeat(n);
  const casos = [
    [{ bienvenida: x(TOPES.bienvenida) }, { bienvenida: x(TOPES.bienvenida + 1) }],
    [{ palabras_clave: [{ palabra: x(TOPES.palabra), respuesta: 'ok' }] }, { palabras_clave: [{ palabra: x(TOPES.palabra + 1), respuesta: 'ok' }] }],
    [{ palabras_clave: [{ palabra: 'hola', respuesta: x(TOPES.respuesta_palabra) }] }, { palabras_clave: [{ palabra: 'hola', respuesta: x(TOPES.respuesta_palabra + 1) }] }],
    [{ preguntas: [{ pregunta: x(TOPES.pregunta), respuesta: 'ok' }] }, { preguntas: [{ pregunta: x(TOPES.pregunta + 1), respuesta: 'ok' }] }],
    [{ preguntas: [{ pregunta: 'hola', respuesta: x(TOPES.respuesta_pregunta) }] }, { preguntas: [{ pregunta: 'hola', respuesta: x(TOPES.respuesta_pregunta + 1) }] }],
  ];
  for (const [ok, no] of casos) {
    assert.equal(revisar(ok).pasa, true, JSON.stringify(revisar(ok).problemas));
    const r = revisar(no);
    assert.equal(r.pasa, false);
    assert.ok(r.problemas.some((p) => /sobran 1/.test(p)));
  }
  assert.deepEqual([TOPES.bienvenida, TOPES.palabra, TOPES.respuesta_palabra, TOPES.pregunta, TOPES.respuesta_pregunta], [250, 40, 500, 80, 200]);
});

test('un emoji o una letra con tilde cuentan como uno', () => {
  assert.equal(largo('🎂'), 1);
  assert.equal(largo('pastelería'), 10);
});

test('palabra clave repetida, aunque cambie la tilde o la mayúscula, no pasa', () => {
  const r = revisar({ palabras_clave: [{ palabra: 'Envío', respuesta: 'a' }, { palabra: 'envio', respuesta: 'b' }] });
  assert.ok(r.problemas.some((p) => /única/.test(p)));
});

test('pedir datos o mandar a otra app no pasa; un enlace propio solo avisa', () => {
  const datos = revisar({ bienvenida: 'Hola, mándame tu correo y tu teléfono para darte precio' });
  assert.ok(datos.problemas.some((p) => /datos personales/.test(p)));
  const app = revisar({ preguntas: [{ pregunta: '¿Precio?', respuesta: 'Escríbeme por WhatsApp y te paso todo' }] });
  assert.ok(app.problemas.some((p) => /otra app/.test(p)));
  const tg = revisar({ bienvenida: 'Únete a t.me/horno' });
  assert.ok(tg.problemas.some((p) => /otra app/.test(p)));
  const web = revisar({ bienvenida: 'Mira el menú en https://horno.ejemplo.mx' });
  assert.equal(web.pasa, true);
  assert.ok(web.avisos.some((a) => /enlace/.test(a)));
});

test('vacíos, [FALTA], listas mal formadas y nada que revisar no pasan', () => {
  assert.ok(revisar({ bienvenida: '   ' }).problemas.some((p) => /vacío/.test(p)));
  assert.ok(revisar({ bienvenida: 'Hola [FALTA: horario]' }).problemas.some((p) => /FALTA/.test(p)));
  assert.ok(revisar({ palabras_clave: 'precio' }).problemas.some((p) => /lista/.test(p)));
  assert.ok(revisar({ preguntas: [null] }).problemas.some((p) => /no es un objeto/.test(p)));
  assert.ok(revisar({}).problemas.some((p) => /ningún mensaje/.test(p)));
});

test('basura: null, lista, texto y JSON roto salen 1 sin traza', () => {
  for (const c of ['null', '[]', '"x"', '{']) {
    const r = correr(['--archivo', archivo(`b${c.length}.json`, c)]);
    assert.equal(r.status, 1, `${c}: ${r.stderr}`);
    assert.doesNotMatch(r.stderr, /at .*\.mjs/);
  }
});
