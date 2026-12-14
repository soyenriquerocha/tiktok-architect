# TikTok Shop por país y cómo armar la oferta

## Contenido
1. [Dónde hay Shop](#1-dónde-hay-shop)
2. [México](#2-méxico)
3. [España](#3-españa)
4. [Cómo armar la oferta](#4-cómo-armar-la-oferta)
5. [Datos de compradores](#5-datos-de-compradores)
6. [Cambiar las tarifas](#6-cambiar-las-tarifas)

## 1. Dónde hay Shop

| País | Situación (a diciembre de 2026) |
|---|---|
| México | Shop completo desde febrero de 2025, primer país de Latinoamérica |
| España | Desde diciembre de 2024, para negocios con sede en España |
| Colombia | Beta limitada con vendedores elegidos, sin lanzamiento completo confirmado |
| Chile | Sin Shop ni fecha; la prioridad de TikTok es México y Brasil |
| Perú | Sin funciones oficiales, solo enlaces manuales a tiendas externas |
| Argentina, Ecuador, Uruguay, Panamá | «Próximamente», sin lanzamiento confirmado |
| Bolivia, Venezuela, Paraguay, Centroamérica | Sin Shop |

Sin Shop confirmado: enlace en la bio a tu tienda, catálogo propio y colaboraciones con marcas (TikTok One si está
disponible). El contenido funciona igual.

## 2. México

**Requisitos que repiten las guías:** registro en el Seller Center de México, identificación oficial, cuenta
bancaria mexicana y RFC (acta constitutiva si es empresa), una tienda por RFC. TikTok rechaza fichas en otro idioma,
categorías equivocadas o restringidas, marcas sin autorización y afirmaciones médicas. Confírmalo en
`https://seller-mx.tiktok.com/university`.

**Tarifas en `tarifas.json` (por confirmar):**

| Concepto | Valor | Fuente |
|---|---|---|
| Comisión | 6 % sobre venta neta (precio menos descuento) | guía independiente con datos al 2026-11-29; coincide otra guía de 2026-09-18 |
| Cargo por artículo | $6 MXN, desde el 6 de julio de 2026 | misma guía |
| Programa de tarifa de envío | 8 % con tope de $40 por artículo | misma guía |
| Retención con RFC | ISR 2.5 % + IVA 8 % | misma guía |
| Retención sin RFC | ISR 20 % + IVA 16 % | misma guía |

Algunas guías mencionan 0 % de comisión los primeros 90 días para vendedores nuevos: el script no lo aplica. Una
calculadora de terceros da tarifas por categoría de 8 % a 17 % sin citar a TikTok: es la razón para confirmar en tu
cuenta antes de fijar precios. Los titulares sobre un alza de comisión en 2026 son de Europa, no de México.

## 3. España

Shop para negocios con sede española, con alta fiscal (NIF/CIF) y cuenta bancaria de negocio. Desde el 8 de enero
de 2026 la comisión subió a 9 % (7 % en algunas subcategorías de electrónica y belleza), sobre la venta neta más el
envío que paga el cliente, menos reembolsos. El aviso está en la Seller University de España.

## 4. Cómo armar la oferta

- **Producto de entrada.** En Shop casi todo lo que se vende es de precio bajo. Un producto barato, bueno y de
  compra por impulso (muestra, tamaño de viaje, versión chica) consigue al cliente; lo caro viene después.
- **Paquetes.** El producto principal con un complemento a un descuento pequeño, o una caja de 3 o 4 productos que
  formen una rutina. Sube el ticket, y quien entra por un paquete suele valer más con el tiempo que quien entra por
  un descuento en un solo producto. El margen extra paga mejores comisiones.
- **Afiliados chicos.** En vez de pagarle a una cuenta enorme, 3 a 5 creadores de tu nicho en el programa de
  afiliados, para cuando el comprador ya está comparando. Quienes venden así reportan comisiones de 18 % a 20 %, y
  entre comisión de afiliado y tarifa de la plataforma se va de 18 % a 28 % del pedido. El script avisa si te pasas.
- **Margen delgado.** Con menos de 15 % sobre la venta neta (punto de partida propio), una devolución o un cupón se
  comen la ganancia del pedido.

## 5. Datos de compradores

TikTok Shop no te da el correo del comprador. Una tarjeta en el paquete con un incentivo real a cambio de
registrarse te deja recontactarlo sin depender de la plataforma. En México, guardar esos correos pide aviso de
privacidad y consentimiento (ley de datos personales publicada en marzo de 2025). Los datos se quedan en tu carpeta
local y no se cruzan para perfilar personas.

## 6. Cambiar las tarifas

Cuando veas tus tarifas reales en el Seller Center, copia `tarifas.json` (junto al script) a tu carpeta de trabajo,
cambia los valores y la fuente («mi Seller Center, AAAA-MM-DD») y pásalo con `--tarifas`. El archivo del plugin no
se edita: se pierde al actualizar.
