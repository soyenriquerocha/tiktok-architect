#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// margen.mjs: cuánto te queda por pedido si vendes en TikTok Shop. Pregunta el país primero: solo México y España
// tienen Shop confirmado entre los países de habla hispana; en los demás sale 1 y propone vender por fuera. Las
// tarifas viven en tarifas.json con su fuente y fecha y se cambian con --tarifas: son «por confirmar en tu Seller
// Center». No toca la tienda ni usa red. Solo librería estándar.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
export const TARIFAS_POR_DEFECTO = path.join(AQUI, 'tarifas.json');
// Margen que se marca como delgado: con menos de 15 % sobre la venta neta, una devolución o un cupón se comen la
// ganancia del pedido. Punto de partida propio; ajústalo con tus números.
export const MARGEN_DELGADO_PCT = 15;
// Parte que se llevan plataforma y afiliado: por arriba de 28 % del pedido se sale del rango que reportan quienes
// venden con afiliados en Shop (18 % a 28 % entre comisión y tarifa).
export const PARTE_ALTA_PCT = 28;

const red = (x) => Math.round(x * 100) / 100;

function errorDatos(msg) {
  const e = new Error(msg);
  e.codigo = 1;
  return e;
}

export function cargarTarifas(ruta = TARIFAS_POR_DEFECTO) {
  if (!fs.existsSync(ruta)) throw Object.assign(new Error(`no existe ${ruta}`), { codigo: 2 });
  let t;
  try { t = JSON.parse(fs.readFileSync(ruta, 'utf8')); } catch { throw errorDatos(`${ruta} no es un JSON válido`); }
  if (!t || typeof t !== 'object' || Array.isArray(t) || !t.paises || typeof t.paises !== 'object') {
    throw errorDatos('el archivo de tarifas no es un objeto JSON con «paises»');
  }
  return t;
}

/**
 * Margen por pedido. e: { pais, precio, costo, descuento, unidades, envio_vendedor, rfc, programa_envio, afiliado_pct, otros }.
 */
export function calcular(e, tarifas) {
  const pais = String(e.pais ?? '').toUpperCase();
  const t = tarifas.paises[pais];
  if (!t) {
    const motivo = tarifas.sin_shop?.[pais] ?? `${pais || 'Tu país'}: TikTok Shop no está confirmado.`;
    return {
      pais, shop: false, motivo,
      propuesta: 'Vende por fuera: enlace en la bio a tu tienda propia, catálogo propio y colaboraciones con marcas. El contenido y la skill lote-semanal sirven igual.',
    };
  }
  const n = Math.max(1, e.unidades ?? 1);
  const precio = e.precio;
  const descuento = e.descuento ?? 0;
  const neta = (precio - descuento) * n;
  const comision = (neta * t.comision_pct) / 100;
  const cargo = (t.cargo_por_articulo ?? 0) * n;
  let envioPrograma = 0;
  if (e.programa_envio && t.envio_programa_pct) {
    const porArticulo = Math.min(((precio - descuento) * t.envio_programa_pct) / 100, t.envio_programa_tope_por_articulo ?? Infinity);
    envioPrograma = porArticulo * n;
  }
  const afiliado = ((e.afiliado_pct ?? 0) * neta) / 100;
  const costo = (e.costo ?? 0) * n;
  const envioVendedor = e.envio_vendedor ?? 0;
  const otros = e.otros ?? 0;
  const margen = neta - comision - cargo - envioPrograma - afiliado - costo - envioVendedor - otros;
  let retencion = null;
  const tabla = e.rfc === false ? t.retencion_sin_rfc : t.retencion_con_rfc;
  if (tabla) {
    const isr = (neta * tabla.isr_pct) / 100;
    const iva = (neta * tabla.iva_pct) / 100;
    retencion = { isr: red(isr), iva: red(iva), total: red(isr + iva), con_rfc: e.rfc !== false, base: 'venta neta (aproximación)' };
  }
  const parte = neta > 0 ? ((comision + cargo + envioPrograma + afiliado) / neta) * 100 : null;
  const avisos = [`Tarifas por confirmar en tu Seller Center (${t.confirmar_en}). Fuente: ${t.fuente}.`,
    'Hay calculadoras de terceros con tarifas por categoría distintas a estas: antes de fijar precios, revisa la de tu categoría en el Seller Center.'];
  if (pais === 'MX') avisos.push('Algunas guías mencionan 0 % de comisión los primeros 90 días para vendedores nuevos: no lo apliqué; confírmalo en tu cuenta.');
  if (retencion) avisos.push('Las retenciones de ISR e IVA van aparte del margen: TikTok Shop las retiene y bajan lo que te depositan. Cómo cuentan en tus impuestos lo confirma tu contador.');
  if (retencion && e.rfc === false) avisos.push('Sin RFC validado las retenciones suben mucho: dalo de alta en el Seller Center antes de vender.');
  if (pais === 'ES') avisos.push('En España Shop pide empresa o alta fiscal española (NIF/CIF) y cuenta bancaria de negocio.');
  if (parte !== null && parte > PARTE_ALTA_PCT) avisos.push(`Plataforma y afiliado se llevan ${red(parte)} % del pedido: arriba del rango de 18 % a 28 % que reportan otros vendedores.`);
  const margenPct = neta > 0 ? (margen / neta) * 100 : null;
  if (margen >= 0 && margenPct !== null && margenPct < MARGEN_DELGADO_PCT) avisos.push(`Margen delgado (${red(margenPct)} %): una devolución o un cupón se lo comen. Piensa en un paquete con un complemento.`);
  return {
    pais, shop: true, moneda: t.moneda, unidades: n,
    desglose: {
      venta_neta: red(neta), comision: red(comision), comision_pct: t.comision_pct, cargo_por_articulo: red(cargo),
      programa_envio: red(envioPrograma), afiliado: red(afiliado), costo_producto: red(costo),
      envio_vendedor: red(envioVendedor), otros: red(otros),
    },
    margen: red(margen),
    margen_pct: margenPct === null ? null : red(margenPct),
    margen_por_unidad: red(margen / n),
    parte_plataforma_y_afiliado_pct: parte === null ? null : red(parte),
    retencion,
    deposito_aprox: retencion ? red(neta - comision - cargo - envioPrograma - afiliado - retencion.total) : null,
    negativo: margen < 0,
    tarifas: { fuente: t.fuente, fecha: t.fecha, confirmar_en: t.confirmar_en },
    avisos,
  };
}

const AYUDA = `margen.mjs: cuánto te queda por pedido en TikTok Shop

Uso:
  node margen.mjs --pais MX --precio 299 --costo 120 [--descuento 0] [--unidades 1] [--envio-vendedor 0]
                  [--rfc si|no] [--programa-envio si|no] [--afiliado 0] [--otros 0] [--tarifas tarifas.json] [--json]

--pais            primero el país (código de 2 letras). Shop confirmado: MX y ES. Otros: sale 1 y propone vender por fuera.
--precio          precio de venta por artículo, en tu moneda.
--costo           lo que te cuesta el artículo (producto, empaque).
--descuento       descuento por artículo (la comisión va sobre la venta neta).
--unidades        artículos en el pedido (para paquetes).
--envio-vendedor  lo que pagas tú de envío en este pedido.
--rfc             México: si tienes RFC validado (cambia las retenciones). Por defecto, si.
--programa-envio  México: si estás en el programa de tarifa de envío (8 % con tope por artículo).
--afiliado        % de comisión para el creador afiliado, sobre la venta neta.
--otros           otros gastos del pedido (tarjeta en el paquete, regalo).
--tarifas         tu propio archivo de tarifas (mismo formato que tarifas.json, junto a este script).

Las tarifas son por confirmar en tu Seller Center. Las retenciones de ISR e IVA se muestran aparte: no son gasto,
cambian lo que te depositan.

Salida: 0 = margen positivo · 1 = margen negativo o país sin Shop confirmado · 2 = error de uso.`;

function main(argv) {
  const a = { json: false };
  const conValor = ['--pais', '--precio', '--costo', '--descuento', '--unidades', '--envio-vendedor', '--rfc', '--programa-envio', '--afiliado', '--otros', '--tarifas'];
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x === '--help' || x === '-h') { process.stdout.write(AYUDA + '\n'); return 0; }
    if (x === '--json') { a.json = true; continue; }
    if (conValor.includes(x)) {
      const v = argv[++i];
      if (v === undefined || v.startsWith('--')) return uso(`${x} necesita un valor`);
      a[x.slice(2)] = v;
      continue;
    }
    return uso(`opción desconocida: ${x}`);
  }
  if (!a.pais) return uso('falta --pais: el país va primero (MX, ES, CO, CL…)');
  if (!/^[A-Za-z]{2}$/.test(a.pais)) return uso('--pais va como código de 2 letras');
  const e = { pais: a.pais.toUpperCase() };
  const num = (k, { requerido = false, entero = false, max = Infinity } = {}) => {
    if (a[k] === undefined) { if (requerido) throw Object.assign(new Error(`falta --${k}`), { codigo: 2 }); return undefined; }
    const limpio = String(a[k]).replace(/^\$/, '');
    if (!/^\d+(?:\.\d+)?$/.test(limpio)) throw Object.assign(new Error(`--${k} va como número sin comas de miles ni signo («1299.50»): ${a[k]}`), { codigo: 2 });
    const n = Number(limpio);
    if (entero && !Number.isInteger(n)) throw Object.assign(new Error(`--${k} va como entero`), { codigo: 2 });
    if (n > max) throw Object.assign(new Error(`--${k} no puede pasar de ${max}`), { codigo: 2 });
    return n;
  };
  let tarifas;
  try {
    tarifas = cargarTarifas(a.tarifas ?? TARIFAS_POR_DEFECTO);
    const conShop = Boolean(tarifas.paises[e.pais]);
    e.precio = num('precio', { requerido: conShop });
    e.costo = num('costo', { requerido: conShop });
    e.descuento = num('descuento');
    e.unidades = num('unidades', { entero: true });
    e.envio_vendedor = num('envio-vendedor');
    e.afiliado_pct = num('afiliado', { max: 100 });
    e.otros = num('otros');
    for (const [k, campo] of [['rfc', 'rfc'], ['programa-envio', 'programa_envio']]) {
      if (a[k] === undefined) continue;
      if (!['si', 'sí', 'no'].includes(a[k])) throw Object.assign(new Error(`--${k} va como si o no`), { codigo: 2 });
      e[campo] = a[k] !== 'no';
    }
    if (e.unidades === 0) throw Object.assign(new Error('--unidades va de 1 en adelante'), { codigo: 2 });
    if (conShop && e.precio <= 0) throw Object.assign(new Error('--precio tiene que ser mayor que cero'), { codigo: 2 });
    if (conShop && (e.descuento ?? 0) >= e.precio) throw Object.assign(new Error('el descuento no puede ser igual o mayor que el precio'), { codigo: 2 });
  } catch (err) {
    if (err.codigo === undefined) throw err;
    if (err.codigo === 2) return uso(err.message);
    process.stderr.write(`No pasa: ${err.message}\n`);
    return 1;
  }
  const r = calcular(e, tarifas);
  if (a.json) process.stdout.write(JSON.stringify(r, null, 2) + '\n');
  else if (!r.shop) process.stdout.write(`${r.motivo}\n${r.propuesta}\n`);
  else {
    const d = r.desglose;
    const l = [`${r.pais} · ${r.unidades} artículo(s) · moneda ${r.moneda}`,
      `Venta neta: ${d.venta_neta}`, `Comisión (${d.comision_pct} %): -${d.comision}`];
    if (d.cargo_por_articulo) l.push(`Cargo por artículo: -${d.cargo_por_articulo}`);
    if (d.programa_envio) l.push(`Programa de envío: -${d.programa_envio}`);
    if (d.afiliado) l.push(`Afiliado: -${d.afiliado}`);
    l.push(`Costo del producto: -${d.costo_producto}`);
    if (d.envio_vendedor) l.push(`Tu envío: -${d.envio_vendedor}`);
    if (d.otros) l.push(`Otros: -${d.otros}`);
    l.push(`Margen: ${r.margen} (${r.margen_pct} % de la venta neta)${r.negativo ? ' · NEGATIVO' : ''}`);
    if (r.retencion) l.push(`Retenciones aparte: ISR ${r.retencion.isr} + IVA ${r.retencion.iva} = ${r.retencion.total} · depósito aproximado ${r.deposito_aprox}`);
    for (const x of r.avisos) l.push(`Aviso: ${x}`);
    process.stdout.write(l.join('\n') + '\n');
  }
  return r.shop && !r.negativo ? 0 : 1;
}

function uso(msg) {
  process.stderr.write(`Error: ${msg}\nPrueba con --help.\n`);
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) process.exitCode = main(process.argv.slice(2));
