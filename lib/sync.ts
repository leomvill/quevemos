import "server-only";
import { prisma } from "./db";
import { fetchWatchlistAndAvatar, fetchWatchlist, fetchList, fetchTmdbIdForSlug, type LbFilm } from "./letterboxd";
import { getMovieMeta, getProvidersOnly, searchMovie, tmdb, tmdbConfigured } from "./tmdb";
import { fetchAwards } from "./awards";
import type { Prisma } from "@prisma/client";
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
    const { films, avatar } = await fetchWatchlistAndAvatar(user.letterboxdUsername);
    const count = await replaceWatchlist(
      userId,
      films.map((f) => ({ key: f.slug, lbSlug: f.slug, title: f.title, year: f.year })),
    );
    // "" = ya se revisó y no tiene foto propia (así no se vuelve a sincronizar solo por eso)
    await prisma.user.update({
      where: { id: userId },
      data: { lastSyncedAt: new Date(), lastSyncError: null, avatarUrl: avatar ?? "" },
    });
    return { count };
  } catch (e: any) {
    await prisma.user.update({
      where: { id: userId },
      data: { lastSyncedAt: new Date(), lastSyncError: String(e.message ?? e), ...(user.avatarUrl === null ? { avatarUrl: "" } : {}) },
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
    const pItems = await prisma.partyItem.findMany({ where: { filmId: film.id } });
    await prisma.$transaction([
      prisma.watchlistItem.createMany({
        data: items.map((i) => ({ userId: i.userId, filmId: dup.id, position: i.position, addedAt: i.addedAt })),
        skipDuplicates: true,
      }),
      prisma.partyItem.createMany({
        data: pItems.map((i) => ({ partyId: i.partyId, filmId: dup.id, members: i.members })),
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
      collectionAt: new Date(),
      directors: meta.directors,
      cinematographers: meta.cinematographers,
      composers: meta.composers,
      writers: meta.writers,
      editors: meta.editors,
      cast: meta.cast,
      providers: meta.providers,
      providersAt: new Date(),
      moods: computeMoods(meta),
      enrichedAt: new Date(),
      enrichError: null,
    },
  });
}

const PROVIDERS_MAX_AGE = 14 * 24 * 60 * 60 * 1000; // las plataformas cambian: se refrescan cada 2 semanas
const AWARDS_MAX_AGE = 120 * 24 * 60 * 60 * 1000;
const AWARDS_RETRY = 3 * 24 * 60 * 60 * 1000; // una película que falla sola se reintenta en 3 días

/** Películas "del usuario": su watchlist y las de sus parties. */
const mine = (userId: string): Prisma.FilmWhereInput => ({
  OR: [{ watchlistItems: { some: { userId } } }, { partyItems: { some: { party: { ownerId: userId } } } }],
});

/**
 * Completa datos por tandas, dentro de un presupuesto de tiempo (apto para serverless):
 * 1) ficha de TMDB de las películas nuevas, 2) plataformas viejas o faltantes, 3) premios (Wikidata).
 */
export async function enrichPending(userId: string, budgetMs = 8000) {
  if (!tmdbConfigured()) return { enriched: 0, remaining: 0, error: "TMDB no está configurado en el servidor" };
  const start = Date.now();
  const left = () => Date.now() - start < budgetMs;
  let enriched = 0;
  const base = mine(userId);
  const wherePending: Prisma.FilmWhereInput = { AND: [base, { enrichedAt: null }] };
  const whereProviders: Prisma.FilmWhereInput = {
    AND: [base, { tmdbId: { not: null } }, { OR: [{ providersAt: null }, { providersAt: { lt: new Date(Date.now() - PROVIDERS_MAX_AGE) } }] }],
  };
  const whereAwards: Prisma.FilmWhereInput = {
    AND: [base, { tmdbId: { not: null } }, { OR: [{ awardsAt: null }, { awardsAt: { lt: new Date(Date.now() - AWARDS_MAX_AGE) } }] }],
  };

  while (left()) {
    const batch = await prisma.film.findMany({
      where: wherePending,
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

  while (left()) {
    const batch = await prisma.film.findMany({ where: whereProviders, take: 10, select: { id: true, tmdbId: true } });
    if (!batch.length) break;
    await Promise.all(
      batch.map(async (f) => {
        const providers = await getProvidersOnly(f.tmdbId!).catch(() => null);
        await prisma.film.update({
          where: { id: f.id },
          data: { providersAt: new Date(), ...(providers ? { providers } : {}) },
        });
      }),
    );
    enriched += batch.length;
  }

  // Sagas y franquicias (para el ADN de Sala): las películas enriquecidas antes de que existiera este dato.
  const whereCollection: Prisma.FilmWhereInput = { AND: [base, { tmdbId: { not: null } }, { collectionAt: null }] };
  while (left()) {
    const batch = await prisma.film.findMany({ where: whereCollection, take: 12, select: { id: true, tmdbId: true } });
    if (!batch.length) break;
    await Promise.all(
      batch.map(async (f) => {
        const m = await tmdb<any>(`/movie/${f.tmdbId}`, { params: { language: "es-ES" } }).catch(() => null);
        await prisma.film.update({
          where: { id: f.id },
          data: { collectionAt: new Date(), ...(m ? { collection: m.belongs_to_collection?.name ?? null } : {}) },
        });
      }),
    );
    enriched += batch.length;
  }

  // Premios: tandas chicas y con límite de tiempo. Si Wikidata tarda, la tanda se parte a la mitad;
  // si una sola película sigue fallando, se aparta (se reintenta en unos días) para no trabar al resto.
  let awardsError: string | undefined;
  let awardsBatch = 30;
  let retrying = false;
  // Tras un fallo por lentitud se permite reintentar con tandas más chicas hasta los ~30 s (la función tiene 60).
  while (Date.now() - start < (retrying ? 30000 : budgetMs)) {
    const batch = await prisma.film.findMany({ where: whereAwards, take: awardsBatch, orderBy: { id: "asc" }, select: { id: true, tmdbId: true } });
    if (!batch.length) break;
    const t0 = Date.now();
    try {
      const awards = await fetchAwards(batch.map((f) => f.tmdbId!), 10000);
      await prisma.$transaction(
        batch.map((f) =>
          prisma.film.update({ where: { id: f.id }, data: { awards: awards.get(f.tmdbId!) ?? [], awardsAt: new Date() } }),
        ),
      );
      enriched += batch.length;
      retrying = false;
      console.log(`[premios] ${batch.length} películas en ${Date.now() - t0} ms`);
    } catch (e: any) {
      awardsError = String(e.message ?? e);
      console.warn(`[premios] falló una tanda de ${batch.length} tras ${Date.now() - t0} ms: ${awardsError}`);
      const timedOut = /tardó/.test(awardsError);
      if (!timedOut) break; // 429, 5xx o red: no tiene que ver con estas películas, se reintenta en la próxima visita
      if (batch.length === 1) {
        // Se aparta: vuelve a intentarse cuando AWARDS_RETRY pase (awardsAt queda en el pasado).
        await prisma.film.update({
          where: { id: batch[0].id },
          data: { awardsAt: new Date(Date.now() - AWARDS_MAX_AGE + AWARDS_RETRY) },
        });
        continue;
      }
      awardsBatch = Math.max(1, Math.floor(batch.length / 2));
      retrying = true;
    }
  }
  const [pending, providers, awards, collections] = await Promise.all([
    prisma.film.count({ where: wherePending }),
    prisma.film.count({ where: whereProviders }),
    prisma.film.count({ where: whereAwards }),
    prisma.film.count({ where: { AND: [base, { tmdbId: { not: null } }, { collectionAt: null }] } }),
  ]);
  // Si Wikidata falló y no se avanzó nada, no se cuenta lo de premios como pendiente
  // (así el navegador no se queda repitiendo la misma petición); se reintenta en la próxima visita.
  const awardsLeft = awardsError && enriched === 0 ? 0 : awards;
  return { enriched, remaining: pending + providers + awardsLeft + collections, pending, awards, ...(awardsError ? { awardsError } : {}) };
}

/** Lee las watchlists (o la lista con el mismo nombre) de cada participante y junta las películas. */
export async function syncParty(partyId: string) {
  const party = await prisma.party.findUniqueOrThrow({ where: { id: partyId } });
  const errors: Record<string, string> = {};
  const bySlug = new Map<string, { film: LbFilm; members: string[] }>();
  await Promise.all(
    party.members.map(async (member) => {
      try {
        const films =
          party.mode === "lista" && party.listSlug ? await fetchList(member, party.listSlug) : await fetchWatchlist(member);
        for (const f of films) {
          const e = bySlug.get(f.slug) ?? { film: f, members: [] };
          if (!e.members.includes(member)) e.members.push(member);
          bySlug.set(f.slug, e);
        }
      } catch (e: any) {
        errors[member] = String(e.message ?? e);
      }
    }),
  );
  const entries = [...bySlug.values()];
  if (entries.length) {
    await prisma.film.createMany({
      data: entries.map(({ film: f }) => ({ key: f.slug, lbSlug: f.slug, title: f.title, year: f.year })),
      skipDuplicates: true,
    });
  }
  const films = await prisma.film.findMany({ where: { key: { in: entries.map((e) => e.film.slug) } }, select: { id: true, key: true } });
  const idByKey = new Map(films.map((f) => [f.key, f.id]));
  // Si alguien no se pudo leer, conservamos sus películas anteriores en vez de borrarlas.
  const failed = Object.keys(errors);
  const previous = failed.length ? await prisma.partyItem.findMany({ where: { partyId } }) : [];
  const items = new Map<number, string[]>();
  for (const e of entries) {
    const id = idByKey.get(e.film.slug);
    if (id) items.set(id, e.members);
  }
  for (const p of previous) {
    const kept = p.members.filter((m) => failed.includes(m));
    if (kept.length) items.set(p.filmId, [...new Set([...(items.get(p.filmId) ?? []), ...kept])]);
  }
  await prisma.$transaction([
    prisma.partyItem.deleteMany({ where: { partyId } }),
    prisma.partyItem.createMany({ data: [...items.entries()].map(([filmId, members]) => ({ partyId, filmId, members })) }),
    prisma.party.update({ where: { id: partyId }, data: { lastSyncedAt: new Date(), memberErrors: errors } }),
  ]);
  return { count: items.size, errors };
}
