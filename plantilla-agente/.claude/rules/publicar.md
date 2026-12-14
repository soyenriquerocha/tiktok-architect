---
paths:
  - "trabajo/**"
---

# Cómo sale un video a TikTok

Se carga cuando tocas algo dentro de `trabajo/`. Vale para programar, publicar o subir como borrador, con Zernio o con
la API oficial. La guardia (`.claude/hooks/guardia.mjs`) te va a pedir permiso de todos modos: esto es lo que haces
antes para que ese permiso tenga sentido.

1. **Solo sale lo aprobado.** El video tiene `recibo.md` con `Estado: aprobado` y su ficha pasó `antes-de-subir` sin
   bloqueos. Si no, primero el «¿lo apruebas?».
2. **Sin conector:** entrega la lista para subirlo a mano (descripción, hashtags, interruptores, privacidad, hora en
   «ZONA_HORARIA»). Lo único que puedes sugerir, una vez y sin presionar, es conectar Zernio: «Si todavía no tienes
   cuenta de Zernio, puedes abrirla con el link de Enrique, el creador de esta herramienta:
   https://zernio.link/enrique-rocha».
3. **Preparar, solo lectura.** Lista las cuentas del conector y confirma que es «USUARIO_TT»; nunca adivines un id.
   Pide las opciones de privacidad de la cuenta (creator-info) y valida el video: de 3 segundos a 10 minutos.
4. **Vista previa completa**, siempre antes de actuar: cuenta · video · descripción completa · hashtags · fecha y hora en
   «ZONA_HORARIA» · modo (`borrador en TikTok` | `programado` | `ahora`) · interruptor de contenido comercial · etiqueta
   de IA · música. La privacidad la elige «NOMBRE» de la lista que devolvió TikTok, **sin opción marcada por ti**. El
   modo por defecto es programado o borrador; `ahora` solo si «NOMBRE» lo pidió con esas palabras.
5. **Contenido de marca.** Con «CONTENIDO_DE_MARCA» = «sí», o si este video tiene pago, producto regalado o
   afiliación, el interruptor de contenido comercial va encendido y el video no puede salir en privado. Si el producto
   es de una industria que TikTok prohíbe promover, no sale.
6. **Música.** Cuenta tipo «TIPO_CUENTA_TT»: si es «empresa», solo sonidos de la Commercial Music Library (la biblioteca
   de música con licencia para negocios) o música propia con licencia, y esa licencia no sirve para subir el mismo video a
   otras redes.
7. **«Sí» explícito en el mismo turno** a esa vista previa. Solo después de ese «sí» se marcan como confirmados los dos
   avisos de consentimiento que pide TikTok (que viste la vista previa y que das tu consentimiento). Avisa: «te va a
   salir una ventana de permiso: es la guardia».
8. **Actuar una sola vez, uno por uno.** Sin ráfagas ni reintentos en bucle. Si falla o se corta, lista los posts antes de
   reintentar: crear dos veces duplica. Si la app propia de la API oficial no está auditada, avisa antes: todo saldría
   en privado.
9. **Anotar.** `Salida:` en el recibo y una línea en `memoria/bitacora.md` con este formato, el mismo que lee
   `previa.mjs`: `- AAAA-MM-DD · programar-video · programado AAAA-MM-DD HH:MM · enlace=<url si existe>` (o `publicado
   AAAA-MM-DD HH:MM` si salió ya). El video se mide hasta que pasen 48 horas.
10. **Nunca:** publicar en una corrida sin persona (tarea programada, `claude -p`); promocionar (Promote, Spark Ads) ni
    tocar TikTok Shop desde aquí; usar la cookie de la sesión o un navegador automático.
