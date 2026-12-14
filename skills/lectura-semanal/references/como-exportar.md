# Cómo sacar tus números de TikTok

Tres caminos. En los tres, los datos son tuyos y salen por la puerta oficial. TikTok mueve los menús seguido: si no
encuentras uno, busca la palabra («Analytics», «Export»).

## 1. Export de TikTok Studio (computadora)

1. Entra a tiktok.com en el navegador de tu computadora (la app del celular no exporta).
2. Tu foto de perfil → TikTok Studio → Analytics.
3. Elige el rango antes de exportar: 7, 28 o 60 días, o uno propio.
4. Botón «Export Data» arriba a la derecha. Elige CSV o Excel (.xlsx).
5. Pásame la ruta del archivo.

Lo que trae: un resumen de la cuenta, una tabla por video (vistas, alcance, tiempo de reproducción, compartidos,
comentarios, likes) y, aparte, los datos de seguidores. TikTok no publica la lista exacta de columnas: el script las
lee por nombre, en español o inglés, y te dice cuáles no entendió.

**Guárdalo cada mes.** Casi todo cubre una ventana de 60 días y lo que sale de ahí no se recupera.

## 2. Archivo de seguidores

En la misma sección, pestaña de seguidores: total, edad, género, ciudades y países, y horas en que están activos.
Pide cuenta de creador o de empresa y guarda hasta un año. Es un archivo distinto del de contenido: sirve para
elegir horarios y saber de dónde es tu público, no para medir videos.

## 3. Zernio (si lo conectaste con `empezar`)

- Con cualquier cuenta: likes, comentarios, compartidos y vistas por post.
- Si conectaste por la app de TikTok for Business: también guardados, alcance, tiempo promedio y total, tasa de
  finalización, visitas al perfil, seguidores nuevos, fuentes de tráfico (Para ti, Siguiendo, Búsqueda, Perfil,
  Sonido, Mensajes) y la curva de retención.
- Las métricas tardan de 24 a 48 horas y solo salen para posts activos de los últimos 7 días. Los términos de
  búsqueda no salen por conector: eso solo está en Studio.
- Guarda lo que trae Claude como JSON y pásalo al script igual que un export.

## Columnas que más ayudan

| Columna | Para qué |
|---|---|
| fecha de publicación | La regla de 48 horas y la racha |
| vistas | Base de todo |
| guardados, compartidos | Si el tema sirve aunque llegue a pocos |
| fuentes de tráfico | Cuánto te prueba «Para ti» y cuánto te encuentra la búsqueda |
| tiempo promedio y duración | Si el arranque retiene |
| vio el video completo | Solo se compara entre videos de duración parecida |

Si falta una, el script calcula lo que puede y dice qué quedó sin dato.

## Los términos de búsqueda

El export no los trae completos. Si quieres saber con qué palabras te encuentran, cópialos a mano desde la pestaña
de búsquedas del video en Studio o desde Creator Search Insights en la app, y pásalos a la skill `palabra-clave`.
