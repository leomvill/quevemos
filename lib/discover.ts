import "server-only";
import { prisma } from "./db";
import { genreMap, tmdb } from "./tmdb";

export const DISCOVER_MODES = [
  { id: "afin", label: "Sorpréndeme", emoji: "🎲", blurb: "Una película nueva que va con tus gustos." },
  { id: "fuera", label: "Fuera del reel", emoji: "🧭", blurb: "Algo que se aleja de lo que sueles buscar." },
  { id: "gemas", label: "Gemas ocultas", emoji: "💎", blurb: "Poco conocidas, pero muy bien valoradas." },
  { id: "importacion", label: "Importación", emoji: "🌍", blurb: "Cine poco visto de países que casi no tienes." },
] as const;
export type DiscoverMode = (typeof DISCOVER_MODES)[number]["id"];
export const isMode = (v: unknown): v is DiscoverMode => DISCOVER_MODES.some((m) => m.id === v);

/** Países con cine que vale la pena descubrir (ISO 3166-1). Se eligen los que menos tienes. */
const WORLD = [
  "KR", "JP", "TW", "HK", "CN", "TH", "PH", "IN", "IR", "TR", "GE", "LB", "PS", "IL", "EG", "TN", "MA", "SN", "NG",
  "ZA", "RO", "HU", "PL", "CZ", "RS", "BA", "GR", "PT", "BE", "NL", "DK", "NO", "SE", "FI", "IS", "AT", "CH",
  "AR", "CL", "CO", "PE", "BR", "UY", "CU", "VE", "BO", "PY", "GT", "MX", "KZ", "MN", "BT", "UA", "LT", "EE",
];

const rand = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];
const count = <T,>(xs: T[]) => {
  const m = new Map<T, number>();
  xs.forEach((x) => m.set(x, (m.get(x) ?? 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};

export type Discovery = {
  tmdbId: number;
  title: string;
  originalTitle: string | null;
  year: number | null;
  runtime: number | null;
  posterPath: string | null;
  backdropPath: string | null;
  overview: string | null;
  voteAverage: number | null;
  genres: string[];
  directors: string[];
  countries: string[];
  reason: string;
  /** ficha interna si la película ya está en la base de Spool */
  filmId: number | null;
};

type Candidate = { id: number; title: string; reason: string };

/** Busca una película para el modo elegido, que no esté en tu watchlist ni en `exclude`. */
export async function discover(userId: string, mode: DiscoverMode, exclude: number[]): Promise<Discovery | null> {
  const mine = await prisma.film.findMany({
    where: { watchlistItems: { some: { userId } } },
    select: { tmdbId: true, title: true, genres: true, countries: true },
  });
  const skip = new Set<number>([...exclude, ...mine.flatMap((f) => (f.tmdbId ? [f.tmdbId] : []))]);
  const genres = await genreMap("es-ES"); // id → nombre
  const idByName = new Map([...genres.entries()].map(([id, name]) => [name, id]));
  const topGenres = count(mine.flatMap((f) => f.genres)).map(([g]) => g);
  const topCountries = count(mine.flatMap((f) => f.countries)).map(([c]) => c);
  const regionName = new Intl.DisplayNames(["es"], { type: "region" });

  const fromDiscover = async (params: Record<string, string | number | undefined>, reason: (m: any) => string, pages = 5) => {
    const page = 1 + Math.floor(Math.random() * pages);
    const r = await tmdb<any>("/discover/movie", {
      params: { language: "es-ES", include_adult: "false", include_video: "false", page, ...params },
      revalidate: 60 * 60 * 6,
    });
    const list = ((r.results ?? []) as any[]).filter((m) => !skip.has(m.id) && m.poster_path);
    // si la página al azar no trae nada, prueba la primera
    if (!list.length && page > 1) return fromDiscover(params, reason, 1);
    const m = list.length ? rand(list) : null;
    return m ? ({ id: m.id, title: m.title, reason: reason(m) } as Candidate) : null;
  };

  let pick: Candidate | null = null;
  for (let attempt = 0; attempt < 4 && !pick; attempt++) {
    if (mode === "afin") {
      // recomendaciones de TMDB a partir de una película al azar de tu watchlist
      const seeds = mine.filter((f) => f.tmdbId);
      if (!seeds.length) break;
      const seed = rand(seeds);
      const r = await tmdb<any>(`/movie/${seed.tmdbId}/recommendations`, { params: { language: "es-ES" }, revalidate: 60 * 60 * 24 });
      const list = ((r.results ?? []) as any[]).filter((m) => !skip.has(m.id) && m.poster_path && (m.vote_count ?? 0) >= 40);
      if (list.length) {
        const m = rand(list.slice(0, 12));
        pick = { id: m.id, title: m.title, reason: `Porque tienes «${seed.title}» en tu watchlist.` };
      }
    } else if (mode === "fuera") {
      // un género que casi no tienes, entre películas muy bien valoradas
      const rare = [...idByName.keys()].filter((g) => !topGenres.slice(0, 5).includes(g) && !/película de tv|documental/i.test(g));
      const g = rand(rare.length ? rare : [...idByName.keys()]);
      const without = topGenres.slice(0, 3).map((n) => idByName.get(n)).filter(Boolean).join(",");
      pick = await fromDiscover(
        { with_genres: idByName.get(g), without_genres: without || undefined, "vote_average.gte": 7, "vote_count.gte": 300, sort_by: "vote_count.desc" },
        () => `Un poco de ${g.toLowerCase()}: casi no aparece en tu watchlist.`,
        8,
      );
    } else if (mode === "gemas") {
      // de tus géneros, pero con pocos votos y buena calificación
      const g = topGenres.length ? rand(topGenres.slice(0, 4)) : undefined;
      pick = await fromDiscover(
        { with_genres: g ? idByName.get(g) : undefined, "vote_average.gte": 7.2, "vote_count.gte": 60, "vote_count.lte": 900, sort_by: "vote_average.desc" },
        (m) => `Pocos la conocen (${m.vote_count} votos en TMDB), pero tiene ★ ${Number(m.vote_average).toFixed(1)}.`,
        5,
      );
    } else {
      // de un país que casi no está en tu watchlist
      const have = new Set(topCountries.slice(0, 6));
      const c = rand(WORLD.filter((x) => !have.has(x)));
      pick = await fromDiscover(
        { with_origin_country: c, "vote_average.gte": 6.9, "vote_count.gte": 30, "vote_count.lte": 2500, sort_by: "vote_average.desc" },
        () => `Cine de ${regionName.of(c) ?? c}, que casi no aparece en tu watchlist.`,
        3,
      );
    }
  }
  if (!pick) return null;

  const m = await tmdb<any>(`/movie/${pick.id}`, { params: { language: "es-ES", append_to_response: "credits" }, revalidate: 60 * 60 * 24 });
  const inDb = await prisma.film.findUnique({ where: { tmdbId: pick.id }, select: { id: true } });
  return {
    tmdbId: m.id,
    title: m.title || m.original_title,
    originalTitle: m.original_title ?? null,
    year: m.release_date ? Number(m.release_date.slice(0, 4)) : null,
    runtime: m.runtime || null,
    posterPath: m.poster_path ?? null,
    backdropPath: m.backdrop_path ?? null,
    overview: m.overview || null,
    voteAverage: m.vote_count > 20 ? m.vote_average : null,
    genres: (m.genres ?? []).map((g: any) => g.name),
    directors: ((m.credits?.crew ?? []) as any[]).filter((c) => c.job === "Director").map((c) => c.name),
    countries: (m.production_countries ?? []).map((c: any) => c.iso_3166_1),
    reason: pick.reason,
    filmId: inDb?.id ?? null,
  };
}
