import "server-only";
import { prisma } from "./db";
import { fetchWatchlist, fetchTmdbIdForSlug, type LbFilm } from "./letterboxd";
import { getMovieMeta, searchMovie, tmdbConfigured } from "./tmdb";
import { computeMoods } from "./moods";

export const SYNC_INTERVAL_MS = Number(process.env.SYNC_INTERVAL_MINUTES || 30) * 60 * 1000;

export const csvKey = (title: string, year: number | null) =>
  `t:${title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-")}:${year ?? ""}`;

type Entry = { key: string; lbSlug: string | null; title: string; year: number | null };

/** Reemplaza la watchlist del usuario por la lista dada (lo que se quitó en Letterboxd también se quita aquí). */
async function replaceWatchlist(userId: string, entries: Entry[]) {
  await prisma.film.createMany({
    data: entries.map((e) => ({ key: e.key, lbSlug: e.lbSlug, title: e.title, year: e.year })),
    skipDuplicates: true,
  });
  const films = await prisma.film.findMany({
    where: { key: { in: entries.map((e) => e.key) } },
    select: { id: true, key: true },
  });
  const idByKey = new Map(films.map((f) => [f.key, f.id]));
  const ids = entries.map((e) => idByKey.get(e.key)!).filter(Boolean);

  await prisma.$transaction([
    prisma.watchlistItem.deleteMany({ where: { userId, filmId: { notIn: ids } } }),
    prisma.watchlistItem.createMany({
      data: ids.map((filmId, position) => ({ userId, filmId, position })),
      skipDuplicates: true,
    }),
  ]);
  // Actualiza el orden (posición 0 = añadida más recientemente en Letterboxd)
  const CHUNK = 200;
  for (let i = 0; i < ids.length; i += CHUNK) {
    const part = ids.slice(i, i + CHUNK);
    await prisma.$executeRawUnsafe(
      `UPDATE "WatchlistItem" AS w SET position = v.pos FROM (VALUES ${part
        .map((id, j) => `(${Number(id)}, ${i + j})`)
        .join(",")}) AS v(fid, pos) WHERE w."userId" = $1 AND w."filmId" = v.fid`,
      userId,
    );
  }
  return ids.length;
}

export async function syncFromLetterboxd(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!user.letterboxdUsername) throw new Error("Primero vincula tu usuario de Letterboxd en tu perfil.");
  try {
    const films: LbFilm[] = await fetchWatchlist(user.letterboxdUsername);
    const count = await replaceWatchlist(
      userId,
      films.map((f) => ({ key: f.slug, lbSlug: f.slug, title: f.title, year: f.year })),
    );
    await prisma.user.update({ where: { id: userId }, data: { lastSyncedAt: new Date(), lastSyncError: null } });
    return { count };
  } catch (e: any) {
    await prisma.user.update({
      where: { id: userId },
      data: { lastSyncedAt: new Date(), lastSyncError: String(e.message ?? e) },
    });
    throw e;
  }
}

export async function importFromCsv(userId: string, rows: { title: string; year: number | null; uri: string | null }[]) {
  // Las filas del CSV vienen de la más antigua a la más reciente: se invierten para igualar el orden de Letterboxd.
  const entries: Entry[] = rows
    .slice()
    .reverse()
    .map((r) => {
      const slug = r.uri?.match(/letterboxd\.com\/film\/([^/]+)/)?.[1] ?? null;
      return { key: slug ?? csvKey(r.title, r.year), lbSlug: slug, title: r.title, year: r.year };
    });
  // Si la película ya existe en la base con el mismo título/año (vía slug), reutilízala.
  const existing = await prisma.film.findMany({
    where: { OR: entries.filter((e) => !e.lbSlug).map((e) => ({ title: e.title, year: e.year })) },
    select: { key: true, title: true, year: true },
  });
  const byTitle = new Map(existing.map((f) => [`${f.title}|${f.year}`, f.key]));
  for (const e of entries) if (!e.lbSlug) e.key = byTitle.get(`${e.title}|${e.year}`) ?? e.key;
  const count = await replaceWatchlist(userId, entries);
  await prisma.user.update({ where: { id: userId }, data: { lastSyncedAt: new Date(), lastSyncError: null } });
  return { count };
}

async function enrichOne(film: { id: number; lbSlug: string | null; title: string; year: number | null; tmdbId: number | null }) {
  let tmdbId = film.tmdbId;
  if (!tmdbId && film.lbSlug) {
    const r = await fetchTmdbIdForSlug(film.lbSlug).catch(() => null);
    if (r?.type === "tv") {
      await prisma.film.update({ where: { id: film.id }, data: { enrichError: "Es una serie de TV", enrichedAt: new Date() } });
      return;
    }
    tmdbId = r?.id ?? null;
  }
  if (!tmdbId) tmdbId = await searchMovie(film.title, film.year);
  if (!tmdbId) {
    await prisma.film.update({ where: { id: film.id }, data: { enrichError: "No encontrada en TMDB", enrichedAt: new Date() } });
    return;
  }

  // ¿Otra fila ya representa esta película? (p. ej. importada por CSV y luego por slug) → fusionar.
  const dup = await prisma.film.findUnique({ where: { tmdbId } });
  if (dup && dup.id !== film.id) {
    const items = await prisma.watchlistItem.findMany({ where: { filmId: film.id } });
    await prisma.$transaction([
      prisma.watchlistItem.createMany({
        data: items.map((i) => ({ userId: i.userId, filmId: dup.id, position: i.position, addedAt: i.addedAt })),
        skipDuplicates: true,
      }),
      prisma.film.delete({ where: { id: film.id } }),
      ...(film.lbSlug && !dup.lbSlug ? [prisma.film.update({ where: { id: dup.id }, data: { lbSlug: film.lbSlug } })] : []),
    ]);
    return;
  }

  const meta = await getMovieMeta(tmdbId);
  await prisma.film.update({
    where: { id: film.id },
    data: {
      ...meta,
      directors: meta.directors,
      cinematographers: meta.cinematographers,
      composers: meta.composers,
      writers: meta.writers,
      editors: meta.editors,
      cast: meta.cast,
      moods: computeMoods(meta),
      enrichedAt: new Date(),
      enrichError: null,
    },
  });
}

/** Completa datos de TMDB para las películas pendientes, dentro de un presupuesto de tiempo (apto para serverless). */
export async function enrichPending(userId: string, budgetMs = 8000) {
  if (!tmdbConfigured()) return { enriched: 0, remaining: 0, error: "TMDB no está configurado en el servidor" };
  const start = Date.now();
  let enriched = 0;
  const where = { enrichedAt: null, watchlistItems: { some: { userId } } };
  while (Date.now() - start < budgetMs) {
    const batch = await prisma.film.findMany({
      where,
      take: 6,
      orderBy: { id: "asc" },
      select: { id: true, lbSlug: true, title: true, year: true, tmdbId: true },
    });
    if (!batch.length) break;
    await Promise.all(
      batch.map((f) =>
        enrichOne(f).catch(async (e) => {
          await prisma.film
            .update({ where: { id: f.id }, data: { enrichError: String(e.message ?? e), enrichedAt: new Date() } })
            .catch(() => {});
        }),
      ),
    );
    enriched += batch.length;
  }
  const remaining = await prisma.film.count({ where });
  return { enriched, remaining };
}
