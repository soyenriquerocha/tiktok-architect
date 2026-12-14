// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// lectura-semanal/leer-export.mjs: CSV en inglés y en español, título arriba del encabezado, números con «K» y
// coma de miles, porcentajes en fracción, fuentes de tráfico desconocidas, fila de total, XLSX armado a mano con
// hojas de contenido y seguidores, JSON de Zernio con milisegundos, archivo de seguidores solo y basura.
// Datos ficticios escritos para esta prueba.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { leerArchivo, leerNumero, leerFecha, leerXlsx } from '../skills/lectura-semanal/scripts/leer-export.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(RAIZ, 'skills', 'lectura-semanal', 'scripts', 'leer-export.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'leer-export-'));
const archivo = (nombre, contenido) => {
  const r = path.join(tmp, nombre);
  fs.writeFileSync(r, contenido);
  return r;
};
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

// ZIP mínimo con deflate (lo que trae un .xlsx de verdad), con CRC correcto.
const TABLA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = TABLA_CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function zip(entradas) {
  const locales = [];
  const centrales = [];
  let offset = 0;
  for (const [nombre, texto] of Object.entries(entradas)) {
    const datos = Buffer.from(texto, 'utf8');
    const comp = zlib.deflateRawSync(datos);
    const n = Buffer.from(nombre);
    const l = Buffer.alloc(30);
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(20, 4); l.writeUInt16LE(8, 8);
    l.writeUInt32LE(crc32(datos), 14); l.writeUInt32LE(comp.length, 18); l.writeUInt32LE(datos.length, 22);
    l.writeUInt16LE(n.length, 26);
    locales.push(l, n, comp);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(8, 10);
    c.writeUInt32LE(crc32(datos), 16); c.writeUInt32LE(comp.length, 20); c.writeUInt32LE(datos.length, 24);
    c.writeUInt16LE(n.length, 28); c.writeUInt32LE(offset, 42);
    centrales.push(c, n);
    offset += 30 + n.length + comp.length;
  }
  const cd = Buffer.concat(centrales);
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0); fin.writeUInt16LE(Object.keys(entradas).length, 8);
  fin.writeUInt16LE(Object.keys(entradas).length, 10); fin.writeUInt32LE(cd.length, 12); fin.writeUInt32LE(offset, 16);
  return Buffer.concat([...locales, cd, fin]);
}
const hoja = (filas) => `<?xml version="1.0"?><worksheet><sheetData>${filas.map((f, i) => `<row r="${i + 1}">${f.map((c, j) => {
  const ref = `${String.fromCharCode(65 + j)}${i + 1}`;
  return typeof c === 'number' ? `<c r="${ref}"><v>${c}</v></c>` : `<c r="${ref}" t="s"><v>${c.s}</v></c>`;
}).join('')}</row>`).join('')}</sheetData></worksheet>`;
function xlsx() {
  const textos = ['Video title', 'Post time', 'Video views', 'Saves', 'Shares', 'For You', 'Gender', 'Distribution', 'Female', 'Male', 'Pastel & betún', 'Profile views'];
  const s = (t) => ({ s: textos.indexOf(t) });
  return zip({
    '[Content_Types].xml': '<?xml version="1.0"?><Types/>',
    'xl/workbook.xml': '<?xml version="1.0"?><workbook xmlns:r="r"><sheets><sheet name="Overview" sheetId="1" r:id="rId1"/><sheet name="Content" sheetId="2" r:id="rId2"/><sheet name="Followers" sheetId="3" r:id="rId3"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': '<?xml version="1.0"?><Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Target="/xl/worksheets/sheet3.xml"/></Relationships>',
    'xl/sharedStrings.xml': `<?xml version="1.0"?><sst>${textos.map((t) => `<si><t>${t.replace('&', '&amp;')}</t></si>`).join('')}</sst>`,
    'xl/worksheets/sheet1.xml': hoja([[s('Profile views')], [1234]]),
    'xl/worksheets/sheet2.xml': hoja([[s('Video title'), s('Post time'), s('Video views'), s('Saves'), s('Shares'), s('For You')],
      [s('Pastel & betún'), 46350, 1500, 12, 4, 0.8], [s('Pastel & betún'), 46352, 300, 1, 0, 0.4]]),
    'xl/worksheets/sheet3.xml': hoja([[s('Gender'), s('Distribution')], [s('Female'), 0.6], [s('Male'), 0.4]]),
  });
}

test('--help sale 0; sin --archivo, opción rara o archivo que no existe salen 2', () => {
  assert.equal(correr(['--help']).status, 0);
  assert.equal(correr([]).status, 2);
  assert.equal(correr(['--rara']).status, 2);
  assert.equal(correr(['--archivo']).status, 2);
  assert.equal(correr(['--archivo', path.join(tmp, 'nada.csv')]).status, 2);
});

test('números y fechas como vienen en un export', () => {
  assert.equal(leerNumero('12,400'), 12400);
  assert.equal(leerNumero('12.4K'), 12400);
  assert.equal(leerNumero('1,2 M'), 1200000);
  assert.equal(leerNumero('45%'), 45);
  assert.equal(leerNumero('0:15'), 15);
  assert.equal(leerNumero('00:01:05'), 65);
  assert.equal(leerNumero('15.3s'), 15.3);
  assert.equal(leerNumero('--'), null);
  assert.equal(leerFecha('2026-11-02 19:30'), '2026-11-02');
  assert.equal(leerFecha('02/11/2026'), '2026-11-02');
  assert.equal(leerFecha('2 nov 2026'), '2026-11-02');
  assert.equal(leerFecha('Nov 2, 2026'), '2026-11-02');
  assert.equal(leerFecha(46328), '2026-11-02');
  assert.equal(leerFecha('31/02/2026'), null);
  assert.equal(leerFecha('ayer'), null);
});

test('CSV en inglés con título arriba, «K», comillas, fracciones y una fuente que no conoce', () => {
  const csv = [
    'TikTok Studio export,,,,,,,',
    'Video title,Post time,Video views,Likes,Saves,Average watch time,Watched full video,Traffic source: For You,Traffic source: Search,Traffic source: Shorts Mix',
    '"Receta, paso a paso",2026-11-02,12.4K,800,40,0:09,0.31,0.72,0.08,0.01',
    'Tip rápido,2026-11-04,"1,500",90,3,6s,0.22,0.6,0.02,0',
    'Total,,13900,890,43,,,,,',
  ].join('\n');
  const r = leerArchivo(archivo('en.csv', csv));
  assert.equal(r.fuente, 'studio-csv');
  assert.equal(r.videos.length, 2);
  const [a, b] = r.videos;
  assert.equal(a.titulo, 'Receta, paso a paso');
  assert.equal(a.vistas, 12400);
  assert.equal(a.tiempo_promedio_s, 9);
  assert.equal(a.completo_pct, 31);
  assert.equal(a.fuentes.para_ti, 72);
  assert.equal(a.fuentes.busqueda, 8);
  assert.equal(a.fuentes.shorts_mix, 1);
  assert.equal(b.vistas, 1500);
  assert.ok(r.avisos.some((x) => /descarté 1 fila/.test(x)));
  assert.ok(r.avisos.some((x) => /60 días/.test(x)));
});

test('CSV con un título sin comas arriba del encabezado: el separador sale de los primeros renglones, no del primero', () => {
  const csv = 'Contenido exportado\n\nTime,Video title,Post time,Total views\n2026-12-01,a,2026-12-01,100\n2026-12-03,b,2026-12-03,250\n';
  const r = leerArchivo(archivo('titulo-sin-comas.csv', csv));
  assert.equal(r.videos.length, 2);
  assert.deepEqual(r.videos.map((v) => v.vistas), [100, 250]);
});

test('encabezados «Total likes/comments/shares/views/saves» del export de contenido en inglés se leen, no se ignoran', () => {
  const csv = 'Video title,Post time,Total likes,Total comments,Total shares,Total views,Total saves\n'
    + 'Pastel sin horno,2026-11-03,410,37,22,9800,55\n';
  const r = leerArchivo(archivo('totales.csv', csv));
  const [v] = r.videos;
  assert.equal(v.likes, 410);
  assert.equal(v.comentarios, 37);
  assert.equal(v.compartidos, 22);
  assert.equal(v.vistas, 9800);
  assert.equal(v.guardados, 55);
  for (const c of ['Total likes', 'Total comments', 'Total shares', 'Total saves']) {
    assert.ok(!(r.columnas_ignoradas ?? []).includes(c), `${c} quedó en columnas_ignoradas`);
  }
  const fav = leerArchivo(archivo('favoritos.csv', 'Video title,Post time,Total views,Total favorites\nUno,2026-11-03,100,7\n'));
  assert.equal(fav.videos[0].guardados, 7);
});

test('CSV en español con punto y coma y porcentajes con «%»', () => {
  const csv = 'Fecha de publicación;Título;Vistas;Me gusta;Compartidos;Guardados;Vio el video completo;Para ti;Búsqueda\n'
    + '02/11/2026;Pastel de tres leches;3.200;150;12;30;28%;65%;10%\n';
  const r = leerArchivo(archivo('es.csv', csv));
  assert.equal(r.videos[0].fecha, '2026-11-02');
  assert.equal(r.videos[0].vistas, 3200);
  assert.equal(r.videos[0].completo_pct, 28);
  assert.equal(r.videos[0].fuentes.para_ti, 65);
});

test('XLSX: encuentra la hoja de contenido, aparta la de seguidores y convierte fechas de Excel', () => {
  const ruta = archivo('studio.xlsx', xlsx());
  const hojas = leerXlsx(fs.readFileSync(ruta));
  assert.deepEqual(hojas.map((h) => h.nombre), ['Overview', 'Content', 'Followers']);
  const r = leerArchivo(ruta);
  assert.equal(r.fuente, 'studio-xlsx');
  assert.equal(r.hoja, 'Content');
  assert.equal(r.videos.length, 2);
  assert.equal(r.videos[0].titulo, 'Pastel & betún');
  assert.match(r.videos[0].fecha, /^2026-/);
  assert.equal(r.videos[0].fuentes.para_ti, 80);
  assert.equal(r.seguidores.hoja, 'Followers');
  assert.equal(r.seguidores.filas.length, 2);
  const c = correr(['--archivo', ruta, '--json', '--salida', path.join(tmp, 'numeros.json')]);
  assert.equal(c.status, 0, c.stderr);
  assert.equal(JSON.parse(fs.readFileSync(path.join(tmp, 'numeros.json'), 'utf8')).videos.length, 2);
});

test('JSON de Zernio: milisegundos a segundos, finalización de 0 a 1 y fuentes en proporción', () => {
  const j = { posts: [
    { id: 'p1', publishedAt: '2026-11-20T18:00:00Z', platformPostUrl: 'https://ejemplo.mx/v/1', analytics: { views: 5000, likes: 300, shares: 20, saves: 45, averageTimeWatched: 8400, completionRate: 0.27, impressionSources: { forYou: 0.7, search: 0.1, profile: 0.05 } } },
    { id: 'p2', publishedAt: '2026-11-22T18:00:00Z', analytics: { likes: 3 } },
    'basura',
  ] };
  const r = leerArchivo(archivo('zernio.json', JSON.stringify(j)));
  assert.equal(r.fuente, 'zernio-json');
  assert.equal(r.videos.length, 1);
  const v = r.videos[0];
  assert.equal(v.vistas, 5000);
  assert.equal(v.tiempo_promedio_s, 8.4);
  assert.equal(v.completo_pct, 27);
  assert.equal(v.fuentes.para_ti, 70);
  assert.equal(v.fuentes.busqueda, 10);
  assert.ok(r.avisos.some((x) => /descarté 2 post/.test(x)));
});

test('Zernio con todo en cero avisa que faltan 24 a 48 horas', () => {
  const r = leerArchivo(archivo('ceros.json', JSON.stringify([{ views: 0, publishedAt: '2026-12-12' }])));
  assert.ok(r.avisos.some((x) => /24 a 48 horas/.test(x)));
});

test('archivo de seguidores solo: sale 0 con aviso y sin videos', () => {
  const r = leerArchivo(archivo('seg.csv', 'Gender,Distribution\nFemale,60%\nMale,40%\n'));
  assert.equal(r.videos.length, 0);
  assert.ok(r.seguidores);
  assert.ok(r.avisos.some((x) => /seguidores/.test(x)));
});

test('basura: sin vistas, JSON que no es objeto, comillas sin cerrar, .xls viejo y zip roto salen 1', () => {
  for (const [nombre, contenido] of [
    ['sin.csv', 'a,b,c\n1,2,3\n'],
    ['null.json', 'null'],
    ['texto.json', '"x"'],
    ['lista-mala.json', '{"hola": 1}'],
    ['comillas.csv', 'Views,Title\n10,"sin cerrar\n'],
    ['viejo.xls', 'cualquier cosa'],
    ['roto.xlsx', 'no soy un zip'],
  ]) {
    const r = correr(['--archivo', archivo(nombre, contenido)]);
    assert.equal(r.status, 1, `${nombre}: ${r.stderr}`);
    assert.doesNotMatch(r.stderr, /at .*\.mjs/, `${nombre} soltó una traza de Node`);
  }
});

test('con dos columnas de fecha («Date» y «Post time» con solo la hora), gana la fecha que sí se entiende', () => {
  const r = leerArchivo(archivo('dos-fechas.csv', 'Date,Video title,Post time,Total views\n"Nov 2, 2026",Uno,18:00,3400\n2026-11-05,Dos,10:30,800\n'));
  assert.deepEqual(r.videos.map((v) => v.fecha), ['2026-11-02', '2026-11-05']);
});
