# Métricas de TikTok y cómo se leen

## Contenido
1. [Qué es cada métrica](#1-qué-es-cada-métrica)
2. [Lo que calcula el script](#2-lo-que-calcula-el-script)
3. [Referencias públicas (orientación)](#3-referencias-públicas-orientación)
4. [La racha y la «restricción»](#4-la-racha-y-la-restricción)
5. [Cómo decirlo](#5-cómo-decirlo)

## 1. Qué es cada métrica

| Métrica | Qué es |
|---|---|
| Vistas | Todas las reproducciones del video |
| Alcance o audiencia alcanzada | Personas distintas que lo vieron al menos una vez |
| Tiempo promedio | Lo que cada persona vio en promedio (tiempo total entre vistas). Solo dice algo frente a la duración |
| Vio el video completo | Porcentaje que llegó al final. Se compara solo entre videos de duración parecida |
| Seguidores nuevos | Quienes te siguieron después de ese video |
| Fuentes de tráfico | Dónde lo encontraron: Para ti, Siguiendo, Perfil, Búsqueda, Sonido, Mensajes. «Hashtag» ya no aparece; si sale, el export es viejo |

## 2. Lo que calcula el script

- **Veces tu mediana:** vistas del video entre la mediana de tus videos medibles. La mediana (el valor de en medio)
  aguanta mejor que el promedio un video que se disparó.
- **Ganador:** 1,5 veces tu mediana o más. Es un punto de partida propio, el mismo de `armar-lote.mjs`. Se proponen hasta 3 para rehacer.
- **Por mil vistas:** guardados, compartidos, comentarios y likes divididos entre vistas, por mil.
- **«Para ti» bajo:** si en la mitad de tus videos menos del 50 % de las vistas llega por «Para ti». Significa que
  TikTok casi no te está probando con gente nueva: primeros segundos y un solo tema.
- **Búsqueda baja:** menos de 5 % de las vistas por búsqueda en la mediana. Revisa la palabra clave (dicha, en
  pantalla y en la descripción) con `palabra-clave`.
- **Confianza:** 20 videos o más, alta; 10 a 19, media; 5 a 9, baja; menos, «sin patrón».

## 3. Referencias públicas (orientación)

Medianas de una guía con muestra de 58 creadores y 572 posts (septiembre de 2026). Muestra chica: sirven para
orientarse, no para juzgarse.

| Métrica | Mediana de la muestra |
|---|---|
| Likes sobre vistas | 4.53 % (45 por mil) |
| Guardados sobre vistas | 0.35 % (3.5 por mil) |
| Compartidos sobre vistas | 0.14 % (1.4 por mil) |
| Comentarios sobre vistas | 0.053 % (0.5 por mil) |
| Vistas sobre seguidores, 10k a 100k | 30 % |
| Vistas sobre seguidores, 100k a 1M | 7 % |
| Vistas sobre seguidores, más de 1M | 3.5 % |

Otro estudio de 2025 con cuentas de marca encontró un engagement sobre vistas cerca de 4 %: muy por debajo, el
problema suele estar en el contenido. Y en 2026 las vistas promedio por post bajaron casi a la mitad frente a 2025
con mucha más gente publicando: los números de antes no son la vara de hoy.

## 4. La racha y la «restricción»

Criterio propio, alto a propósito: de tus últimos 12 videos medibles, 8 o más por debajo de 1/5 de tu mediana de
referencia (la de tus videos anteriores si hay al menos 6; si no, la de todos, con confianza baja). Es relativo a tu
cuenta para que sirva igual con 300 que con 30,000 vistas.

- **Sin racha:** se dice que pocas vistas casi siempre es gancho o tema, no castigo.
- **Con racha:** «sospecha», nunca certeza. Revisar en TikTok Studio si algún video tiene una falta de Normas o sale
  como no elegible para «Para ti», y pasar Content Check Lite antes del siguiente.

## 5. Cómo decirlo

- Una frase por hallazgo, con su número y cuántos videos lo sostienen.
- «Haz más · deja · prueba», máximo tres de cada uno.
- Publicar más da más oportunidades de que un video despegue, pero la mediana casi no se mueve: el salto que más
  rinde es pasar de 1 a entre 2 y 5 videos por semana, si se sostiene.
- Nada de promesas de alcance ni de ingresos.
