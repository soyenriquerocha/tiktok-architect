# Normas que revisa antes-de-subir

Cada norma con su fuente oficial y la fecha de la versión consultada. Las normas cambian: si una fecha tiene más de 6
meses, dilo y pide revisar la página.

## Contenido
1. Contenido de marca
2. Requisitos por país
3. Contenido hecho con IA
4. Música en cuentas de empresa
5. Material reutilizado
6. Testimonios y métricas falsas
7. Edad
8. Content Check Lite
9. Formato de `ficha.json`

## 1. Contenido de marca

Fuente: Política de contenido de marca de TikTok, https://www.tiktok.com/legal/page/global/bc-policy/en (versión de
octubre de 2026), y guías para publicar por API, https://developers.tiktok.com/doc/content-sharing-guidelines
(noviembre de 2026).

- Con pago, producto regalado o afiliación, el interruptor de contenido comercial va encendido.
- Al encenderlo se elige «Tu marca» (te promueves tú o tu negocio) o «Contenido de marca» (te pagó o regaló otra
  marca).
- El contenido de marca no puede quedar en privado.
- No se pueden promover: productos para adultos, tabaco y nicotina, drogas, esquemas piramidales o multinivel, ciertos
  fármacos, productos para bajar de peso, armas, falsificaciones ni publicidad política. Tampoco presionar a niños para
  comprar.

En el script: pago sin interruptor, marca en privado o industria prohibida con pago **bloquean**. Industria prohibida
sin pago **avisa** (revisa las Normas de la comunidad).

## 2. Requisitos por país

Fuente: requisitos por país del contenido de marca,
https://ads.tiktok.com/help/article/branded-content-policy-country-specific-requirements (noviembre de 2025).

- En México, Colombia, Argentina, Brasil, Chile y Perú: lo pensado para menores y los tráilers de cine, TV o
  videojuegos solo pueden dirigirse a mayores de 18, y el contenido de marca no puede hablarles a menores ni verse
  infantil para atraerlos.
- En España aplica lo de los tráilers.

En el script: **avisa** cuando hay pago y `dirigido_a_menores` o `trailer` en esos países.

## 3. Contenido hecho con IA

Fuente: Normas de la comunidad, integridad y autenticidad,
https://www.tiktok.com/community-guidelines/en/integrity-authenticity (publicadas el 2026-08-25, vigentes desde el
2026-09-24).

- Lo generado o muy editado con IA que muestre escenas o personas realistas lleva la etiqueta de IA. Sin ella, TikTok
  puede quitarlo, restringirlo o etiquetarlo por su cuenta.
- Aun etiquetado, sigue prohibido lo que engañe o dañe.
- La etiqueta nunca se quita.

En el script: IA realista sin etiqueta **bloquea**.

## 4. Música en cuentas de empresa

Fuente: Commercial Music Library, https://ads.tiktok.com/resources/help/article/commercial-music-library?lang=en
(julio de 2025).

- Las cuentas de empresa no pueden usar la biblioteca general con fines comerciales: usan la Commercial Music Library
  (cerca de un millón de canciones con licencia solo para TikTok) o música propia con licencia.
- Una canción de moda en un video promocional arriesga silencio, retiro o reclamo.
- La licencia de la Commercial Music Library no sirve para subir ese video a otras redes.

En el script: cuenta de empresa con `tendencia` o `biblioteca-general` **bloquea**; contenido de marca con música de
tendencia en otra cuenta **avisa**.

## 5. Material reutilizado

Fuente: Normas de la comunidad, integridad y autenticidad, versión en español,
https://www.tiktok.com/community-guidelines/es-latam/integrity-authenticity (publicadas el 2026-08-25).

- Solo contenido propio o con derecho a compartirlo.
- El material reutilizado o no original que no agrega nada sale del «Para ti»; también lo que pide likes, regalos o
  seguidores. Las sanciones van de bajar la visibilidad en «Para ti» y búsqueda hasta bloquear la cuenta.
- El texto vigente no menciona marcas de agua; no se cita como norma.

En el script: `material_ajeno` sin `aporte_propio` **bloquea**.

## 6. Testimonios y métricas falsas

Fuentes: regla de la FTC sobre reseñas y testimonios,
https://www.federalregister.gov/documents/2024/08/22/2024-18519/trade-regulation-rule-on-the-use-of-consumer-reviews-and-testimonials
(vigente desde el 2024-10-21, aplica a quien le vende a público de EE. UU.), y Normas de la comunidad (agosto de
2026), que prohíben las reseñas falsas y la interacción inflada.

- No se inventan testimonios ni reseñas, tampoco de personas hechas con IA.
- No se compran seguidores, likes ni vistas.

En el script: `testimonios: "inventados"` **bloquea**.

## 7. Edad

Fuente: Normas de la comunidad, seguridad de menores, https://www.tiktok.com/community-guidelines/en/youth-safety
(vigentes desde el 2026-09-24).

- 13 años para tener cuenta; 16 o más para que los videos salgan en «Para ti» y para usar mensajes directos.

## 8. Content Check Lite

Fuente: comunicado de TikTok, https://newsroom.tiktok.com/new-trust-and-safety-tools-for-creators (2025-08-04).

- Avisa antes de publicar si el video probablemente no entrará al «Para ti». TikTok no publicó requisitos ni países:
  si le aparece en la app, que lo pase.

## 9. Formato de `ficha.json`

```json
{
  "tipo_cuenta": "creador",
  "pais": "MX",
  "ia_realista": false,
  "etiqueta_ia": null,
  "pago_o_regalo": true,
  "interruptor_comercial": true,
  "privacidad": "publico",
  "industria": "ninguna",
  "musica": "cml",
  "material_ajeno": false,
  "aporte_propio": "",
  "testimonios": "ninguno",
  "dirigido_a_menores": false,
  "trailer": false
}
```

| Campo | Valores |
|---|---|
| `tipo_cuenta` | `personal`, `creador`, `empresa` |
| `pais` | código de 2 letras en mayúsculas (`MX`, `ES`, `CO`…) |
| `ia_realista`, `etiqueta_ia`, `pago_o_regalo`, `interruptor_comercial`, `material_ajeno` | `true` o `false` |
| `privacidad` | `publico`, `amigos`, `solo-yo` |
| `industria` | `ninguna`, `otra`, `adultos`, `tabaco-nicotina`, `drogas`, `multinivel`, `farmacos`, `bajar-de-peso`, `armas`, `falsificaciones`, `politica` |
| `musica` | `cml`, `propia`, `original`, `sin-musica`, `tendencia`, `biblioteca-general` |
| `testimonios` | `ninguno`, `reales`, `inventados` |

Siempre se deciden: `tipo_cuenta`, `pais`, `ia_realista`, `pago_o_regalo`, `industria`, `musica`, `material_ajeno`.
Con pago: `interruptor_comercial` y `privacidad`. Con IA realista: `etiqueta_ia`. Con material ajeno: `aporte_propio`.
