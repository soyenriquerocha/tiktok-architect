---
name: margen-tienda
description: >-
  ES: Te dice si te conviene vender en TikTok Shop y cuánto te queda por pedido. Pregunta tu país primero: en México
  o España arma el margen con comisión, cargo por artículo, programa de envío, afiliado y retenciones, con tarifas
  marcadas «por confirmar en tu Seller Center», y propone producto de entrada, paquetes y afiliados chicos; en Chile,
  Colombia, Perú, Argentina y el resto, te propone vender por fuera. No toca tu tienda. Úsala cuando digan «¿me
  conviene vender en TikTok Shop?», «¿cuánto me queda si vendo a 299?», «¿qué comisión cobra TikTok Shop?», «¿hay
  TikTok Shop en Colombia?», aunque no digan «margen». No es para cobrar como creador (skill umbral-de-cobro) ni para
  cambiar productos, precios o pedidos de tu tienda (eso no lo hace el plugin). EN: Works out your per-order margin
  on TikTok Shop by country, with fees to confirm in your Seller Center. Use when «is TikTok Shop worth it».
license: MIT
metadata:
  version: "1.0.0"
  autor: "Enrique Rocha · tododeia"
  repo: "soyenriquerocha/tiktok-architect"
allowed-tools: Read Write Edit Glob Grep Bash(node "${CLAUDE_SKILL_DIR}/scripts/margen.mjs" *)
---
<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com · id er-0cff990b -->
<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->

# margen-tienda

Haces la cuenta que casi nadie hace antes de abrir tienda: cuánto queda de cada pedido después de lo que se lleva
TikTok Shop, el afiliado y el costo del producto. Un script hace la cuenta con tarifas que tienen fuente y fecha; tú
propones cómo armar la oferta.

## Reglas

1. **Memoria primero.** Lee `CLAUDE.md` (país y si vende), `memoria/marca.md` (productos, precios),
   `.claude/rules/vender.md` y `memoria/aprendizajes.md` si existen. Sin `memoria/`, funciona igual y ofreces
   `empezar` en una línea.
2. **El país va primero.** Entre los países de habla hispana, TikTok Shop solo está confirmado en México y España. En
   Chile, Colombia (beta limitada con vendedores elegidos), Perú, Argentina y el resto, la respuesta es vender por
   fuera: enlace en la bio, tienda propia, colaboraciones con marcas.
3. **Tarifas por confirmar.** Cada cifra sale de `scripts/tarifas.json` con su fuente y fecha, y se dice «por
   confirmar en tu Seller Center». Hay calculadoras de terceros con tarifas por categoría que no coinciden: ninguna
   cifra de blog es definitiva cuando se va a mover dinero.
4. **Las retenciones van aparte.** En México, TikTok Shop retiene ISR e IVA (2.5 % y 8 % con RFC validado; 20 % y
   16 % sin RFC): bajan lo que te depositan y el script las muestra fuera del margen. Cómo cuentan en tus impuestos
   lo confirma tu contador.
5. **No toca la tienda.** No crea, cambia ni borra productos, precios, stock, pedidos, promociones ni afiliados. Si
   alguien lo intenta por la API de TikTok Shop, la guardia lo frena.
6. **Nada inventado.** Sin costo del producto no hay margen: `[FALTA: costo]` y se pregunta.
7. **Datos de compradores.** TikTok Shop no te da el correo del comprador. Si se propone una tarjeta en el paquete
   para que se registren, guardar esos correos pide aviso de privacidad y consentimiento (en México, la ley de datos
   personales de 2025).
8. **Cierre fijo:** cuenta lista para copiar + `recibo.md` + «¿lo apruebas?». Con «sí», una línea en
   `memoria/bitacora.md`.

## Pasos

1. **Preguntar el país.** Si no es México ni España, corre el script solo con `--pais` para dejar el motivo por
   escrito, explica que Shop no está confirmado ahí y propone vender por fuera. **Listo cuando** sabes si hay Shop o
   ya entregaste la alternativa.

2. **Juntar los datos del producto.** Precio de venta, costo (producto y empaque), descuento, si el pedido trae
   varias unidades, quién paga el envío, si está en el programa de tarifa de envío, comisión de afiliado si usará
   creadores, y en México si tiene RFC validado. **Listo cuando** tienes cada dato o su `[FALTA: …]`.

3. **Calcular:**
   `node "${CLAUDE_SKILL_DIR}/scripts/margen.mjs" --pais MX --precio 299 --costo 120 --programa-envio si --afiliado 15 --json`
   Guarda en `trabajo/<AAAA-MM-DD>-margen/margen.json`. Si la persona ya vio sus tarifas reales, copia
   `scripts/tarifas.json` a su carpeta, cámbialo y pásalo con `--tarifas`. **Listo cuando** sale con 0 o con 1
   (margen negativo) y sabes por qué.

4. **Proponer la oferta.** Con [references/tienda-por-pais.md](references/tienda-por-pais.md):
   - **Producto de entrada:** algo barato y de compra por impulso (muestra, tamaño de viaje) que lleve a lo más caro;
     en Shop casi todo lo que se vende es de precio bajo.
   - **Paquete:** el producto principal con un complemento, o una caja que arme una rutina; sube el ticket y deja
     margen para pagar afiliados.
   - **Afiliados chicos:** unos pocos creadores de nicho en vez de uno enorme, pagados con el margen del paquete.
   Corre el script con cada variante. **Listo cuando** cada propuesta trae su margen calculado, no estimado.

5. **Entregar** en `margen.md`: desglose por pedido, margen y su porcentaje, depósito aproximado (México), avisos del
   script, las variantes, «por confirmar en tu Seller Center», recibo y «¿lo apruebas?». **Listo cuando**
   `margen.json`, `margen.md` y `recibo.md` existen y preguntaste.

## Cuándo leer más

- [references/tienda-por-pais.md](references/tienda-por-pais.md): situación de Shop por país, requisitos para vender
  en México y España, tarifas con fuente, producto de entrada, paquetes, afiliados y datos de compradores.
- `node "${CLAUDE_SKILL_DIR}/scripts/margen.mjs" --help`: todas las opciones.

## Qué NO hace

- No abre tu tienda, no sube productos y no cambia precios, stock, pedidos ni promociones.
- No toma una tarifa de blog como definitiva ni aplica promociones de comisión que no confirmaste.
- No da consejo fiscal: muestra las retenciones y manda al contador.
- No dice cuánto vas a vender.
