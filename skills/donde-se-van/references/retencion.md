# Retención: de dónde sale y cómo se lee

## De dónde sale

| Fuente | Qué da | Qué no da |
|---|---|---|
| Zernio con conexión por la app de TikTok for Business | Curva segundo a segundo (hasta 61 puntos), tasa de finalización de 0 a 1, tiempo promedio en milisegundos | En videos de más de un minuto la curva puede no cubrir el video entero: revísalo en la respuesta del conector; tarda de 24 a 48 horas |
| TikTok Studio (export o pantalla) | Tiempo promedio, porcentaje que vio completo, duración, fuentes de tráfico y términos de búsqueda | El segundo exacto no sale en el export. Si en la analítica del video te aparece una gráfica de retención, de ahí sale el segundo; confírmalo en tu Studio |
| API oficial de TikTok con tu app | Perfil y lista de videos | No trae retención |

Una cuenta conectada a Zernio sin la app de TikTok for Business solo trae likes, comentarios, compartidos y vistas:
hay que reconectar por la app de negocio para ver la curva.

## Formato de la curva

El script acepta una lista de números (`[100, 92, 88, …]`, uno por segundo), de pares (`[[0, 100], [1, 92]]`) o de
objetos (`[{ "second": 0, "value": 1 }]`), en porcentaje o en proporción de 0 a 1.

## Las partes de la curva

- **Arranque (primer 10 % del video):** lo que se va aquí decidió en cuanto vio la primera imagen. En un video de
  30 segundos son los primeros 3. Usar una fracción y no segundos fijos deja comparar videos de distinta duración.
- **Mayor caída:** el tramo donde más gente se va por segundo. Es el renglón del libreto que hay que mirar.
- **Final:** si la retención del último segundo pasa de 100 %, la gente lo volvió a ver. Un bucle bien hecho (el
  final engancha con el principio) puede lograrlo.

## Qué hacer según la caída

| Dónde se cae | Lo más probable | Qué probar |
|---|---|---|
| En el arranque | La apertura no promete nada claro | Las tres capas juntas en los primeros segundos: algo inesperado a la vista, texto en pantalla con la duda, primera frase directa (skill `primeros-segundos`) |
| A mitad, en un tramo largo | Mucho tiempo sin cambio en pantalla o explicación de relleno | Partir el tramo, cambiar de plano o de texto, quitar lo que no suma (skill `libreto`) |
| Justo antes del resultado | El resultado se guardó demasiado | Enseñar el resultado al frente y contar después cómo se llegó |
| Bajada pareja y suave | La curva está sana | Probar un cierre que regrese al principio |

## Por qué no hay metas universales

Las cifras de retención que circulan para videos cortos casi siempre son de YouTube Shorts o vienen sin muestra ni
método (por ejemplo, «60 % en menos de 15 segundos»). Por eso la comparación es contra tus propios videos del mismo
tramo de duración: menos de 20 segundos, de 20 a 60, más de 60.
