# qué·vemos

Web pública para elegir qué ver de tu **watchlist de Letterboxd**: filtra por duración, ánimo
(enigmática, para reír, contemplativa…), género, década, país, director/a y director/a de fotografía.

## Funciones

- **Cuentas con sesión persistente**: correo y contraseña. La cookie dura 180 días y se renueva sola mientras sigas entrando.
- **Vinculación constante con Letterboxd**: cada vez que abres la web se vuelve a leer tu watchlist pública
  (como máximo cada `SYNC_INTERVAL_MINUTES`). Lo que añades o quitas en Letterboxd se refleja aquí.
  Respaldo: importar `watchlist.csv` desde la exportación oficial de Letterboxd.
- **Datos de TMDB**: duración, géneros, palabras clave, país, puntuación, director/a, fotografía, guion, música, montaje y reparto.
  Cada película se descarga una sola vez y la comparten todos los usuarios.
- **Elegir**: control "¿Cuánto tiempo tienes?", rangos de duración, ánimo, década, género, director/a, fotografía, país, búsqueda,
  orden. Los filtros quedan en la URL, así que se pueden compartir.
- **🎲 Sorpréndeme** (con las plataformas donde verla y enlaces directos) y **🎟️ Doble función** (dos películas que caben en tu tiempo disponible).
- **Cartelera**: lo que está en cines en tu país y los próximos estrenos con su fecha (TMDB), marcando los que ya tienes en tu watchlist.
- **Directores** y **Fotografía**: ranking de quién aparece más en tu lista, más una selección curada de maestros de la fotografía.
  Cada persona tiene su ficha con biografía y filmografía, con tus pendientes resaltados.
- **Ficha de película** con **dónde verla** en tu país (JustWatch vía TMDB).
- **Resumen**: horas totales, películas por década, ánimo, género y país, la más larga, la más corta…

## Stack

Next.js 16 (App Router) · PostgreSQL + Prisma · Tailwind CSS v4 · TMDB API.

Diseño: tema claro/oscuro automático (sigue al sistema, con botón para fijarlo), paneles de vidrio y botones glossy
con la paleta #07070D · #1A2740 · #0D5B8C · #BDDEF2 · #76578B. Títulos en Nunito, texto en Inter.
En móvil la navegación pasa a una barra de pestañas inferior. Los colores viven en `app/globals.css`.

## Correr en local

```bash
cp .env.example .env         # completa DATABASE_URL y TMDB_READ_TOKEN
npm install
npx prisma db push           # crea las tablas
npm run dev                  # http://localhost:3000
```

## Publicarlo (gratis): Vercel + Neon

1. **Base de datos**: crea un proyecto en [neon.tech](https://neon.tech) y copia la *connection string*.
2. **TMDB**: crea una cuenta en [themoviedb.org](https://www.themoviedb.org/settings/api), solicita una API key
   (uso personal o no comercial) y copia el **API Read Access Token**.
3. Sube este repo a GitHub e impórtalo en [vercel.com/new](https://vercel.com/new).
4. En Vercel → *Settings → Environment Variables* añade `DATABASE_URL` y `TMDB_READ_TOKEN`.
5. Haz el deploy. Las tablas de la base de datos se crean solas durante el build.
6. Listo: Vercel te da una URL pública que luego puedes cambiar por tu propio dominio.

## Sobre Letterboxd

Letterboxd **no tiene API pública** (su API oficial es solo por solicitud: api@letterboxd.com).
Esta app lee la página pública de la watchlist, igual que un navegador, y con pausas entre peticiones.
Ten en cuenta que:

- La watchlist debe ser **pública**.
- Letterboxd puede bloquear peticiones desde servidores en la nube (Cloudflare). Si pasa, la app muestra el error
  y sigue funcionando con los datos guardados. El usuario puede usar la **importación CSV** como respaldo.
- Sus términos de uso restringen el scraping. Para un sitio público con muchos usuarios, lo correcto es
  **solicitar acceso a su API** y cambiar `lib/letterboxd.ts` (es el único archivo que habla con Letterboxd).

## Estructura

```
lib/letterboxd.ts   lectura de la watchlist + parser del CSV
lib/tmdb.ts         cliente TMDB (metadatos, personas, plataformas)
lib/sync.ts         sincronización y enriquecimiento por tandas (apto para serverless)
lib/moods.ts        reglas de "ánimo" (géneros + palabras clave): edítalas a tu gusto
lib/cinematographers.ts  selección curada de directores de fotografía
lib/auth.ts         sesiones (cookie httpOnly, 180 días, renovación deslizante)
app/                páginas: / cartelera directores fotografia resumen perfil pelicula/[id] persona/[id]
```
