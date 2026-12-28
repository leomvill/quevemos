import "server-only";

const BASE = process.env.TMDB_API_BASE || "https://api.themoviedb.org/3";
export const IMG = "https://image.tmdb.org/t/p";

export function tmdbConfigured() {
  return Boolean(process.env.TMDB_READ_TOKEN || process.env.TMDB_API_KEY);
}

type Opts = { revalidate?: number | false; params?: Record<string, string | number | undefined> };

export async function tmdb<T = any>(path: string, { revalidate = 60 * 60 * 24, params = {} }: Opts = {}): Promise<T> {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) if (v !== undefined) url.searchParams.set(k, String(v));
  const headers: Record<string, string> = { accept: "application/json" };
  if (process.env.TMDB_READ_TOKEN) headers.authorization = `Bearer ${process.env.TMDB_READ_TOKEN}`;
  else if (process.env.TMDB_API_KEY) url.searchParams.set("api_key", process.env.TMDB_API_KEY);
  else throw new Error("Falta configurar TMDB_READ_TOKEN o TMDB_API_KEY");

  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, {
      headers,
      ...(revalidate === false ? { cache: "no-store" as const } : { next: { revalidate } }),
    });
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      continue;
    }
    if (!res.ok) throw new Error(`TMDB ${res.status} en ${path}`);
    return res.json() as Promise<T>;
  }
  throw new Error("TMDB: demasiadas peticiones");
}

export type Credit = { id: number; name: string; profile_path?: string | null };

export type FilmMeta = {
  tmdbId: number;
  title: string;
  originalTitle: string | null;
  year: number | null;
  runtime: number | null;
  posterPath: string | null;
  backdropPath: string | null;
  overview: string | null;
  tagline: string | null;
  genres: string[];
  keywords: string[];
  countries: string[];
  languages: string[];
  voteAverage: number | null;
  popularity: number | null;
  collection: string | null;
  directors: Credit[];
  cinematographers: Credit[];
  composers: Credit[];
  writers: Credit[];
  editors: Credit[];
  cast: (Credit & { character?: string })[];
  providers: Providers;
};

/** {"EC": {f: [ids suscripción/gratis/con anuncios], r: [ids alquiler/compra]}} */
export type Providers = Record<string, { f: number[]; r: number[] }>;

export function compactProviders(results: Record<string, any> | undefined): Providers {
  const out: Providers = {};
  for (const [region, r] of Object.entries(results ?? {})) {
    const ids = (arr: any[] | undefined) => (arr ?? []).map((p) => p.provider_id as number);
    const f = [...new Set([...ids(r.flatrate), ...ids(r.free), ...ids(r.ads)])];
    const rr = [...new Set([...ids(r.rent), ...ids(r.buy)])];
    if (f.length || rr.length) out[region] = { f, r: rr };
  }
  return out;
}

export async function getProvidersOnly(tmdbId: number): Promise<Providers> {
  const r = await tmdb<any>(`/movie/${tmdbId}/watch/providers`, { revalidate: false });
  return compactProviders(r.results);
}

/** Plataformas disponibles en un país (para elegir las tuyas en el perfil). */
export async function getRegionProviders(region: string) {
  const r = await tmdb<any>("/watch/providers/movie", { params: { watch_region: region, language: "es-ES" }, revalidate: 60 * 60 * 24 });
  return ((r.results ?? []) as any[])
    .sort((a, b) => (a.display_priorities?.[region] ?? a.display_priority ?? 999) - (b.display_priorities?.[region] ?? b.display_priority ?? 999))
    .map((p) => ({ id: p.provider_id as number, name: p.provider_name as string, logo: p.logo_path as string }));
}

const pick = (crew: any[], jobs: string[]) => {
  const seen = new Set<number>();
  return crew
    .filter((c) => jobs.includes(c.job) && !seen.has(c.id) && seen.add(c.id))
    .map((c) => ({ id: c.id, name: c.name, profile_path: c.profile_path ?? null }));
};

export async function getMovieMeta(tmdbId: number): Promise<FilmMeta> {
  const m = await tmdb<any>(`/movie/${tmdbId}`, {
    params: { language: "es-ES", append_to_response: "credits,keywords,watch/providers" },
    revalidate: false,
  });
  const crew: any[] = m.credits?.crew ?? [];
  return {
    tmdbId: m.id,
    title: m.title || m.original_title,
    originalTitle: m.original_title ?? null,
    year: m.release_date ? Number(m.release_date.slice(0, 4)) : null,
    runtime: m.runtime || null,
    posterPath: m.poster_path ?? null,
    backdropPath: m.backdrop_path ?? null,
    overview: m.overview || null,
    tagline: m.tagline || null,
    genres: (m.genres ?? []).map((g: any) => g.name),
    keywords: (m.keywords?.keywords ?? []).map((k: any) => k.name),
    countries: (m.production_countries ?? []).map((c: any) => c.iso_3166_1),
    languages: m.original_language ? [m.original_language] : [],
    voteAverage: m.vote_count > 20 ? m.vote_average : null,
    popularity: m.popularity ?? null,
    collection: m.belongs_to_collection?.name ?? null,
    directors: pick(crew, ["Director"]),
    cinematographers: pick(crew, ["Director of Photography", "Cinematography"]),
    composers: pick(crew, ["Original Music Composer", "Music"]),
    writers: pick(crew, ["Screenplay", "Writer", "Novel"]).slice(0, 6),
    editors: pick(crew, ["Editor"]),
    cast: (m.credits?.cast ?? []).slice(0, 10).map((c: any) => ({
      id: c.id,
      name: c.name,
      character: c.character,
      profile_path: c.profile_path ?? null,
    })),
    providers: compactProviders(m["watch/providers"]?.results),
  };
}

export async function searchMovie(title: string, year?: number | null): Promise<number | null> {
  const r = await tmdb<any>("/search/movie", {
    params: { query: title, year: year ?? undefined, include_adult: "false" },
    revalidate: false,
  });
  if (r.results?.length) return r.results[0].id;
  if (year) {
    // A veces el año difiere en ±1 entre Letterboxd y TMDB
    const r2 = await tmdb<any>("/search/movie", { params: { query: title }, revalidate: false });
    const close = (r2.results ?? []).find((x: any) => Math.abs(Number(x.release_date?.slice(0, 4)) - year) <= 1);
    return close?.id ?? null;
  }
  return null;
}

export async function getWatchProviders(tmdbId: number, region: string) {
  try {
    const r = await tmdb<any>(`/movie/${tmdbId}/watch/providers`, { revalidate: 60 * 60 * 12 });
    return (r.results?.[region] ?? null) as null | {
      link: string;
      flatrate?: { provider_name: string; logo_path: string }[];
      rent?: { provider_name: string; logo_path: string }[];
      buy?: { provider_name: string; logo_path: string }[];
    };
  } catch {
    return null;
  }
}

export async function getPerson(id: number) {
  return tmdb<any>(`/person/${id}`, {
    params: { language: "es-ES", append_to_response: "movie_credits" },
  });
}

export async function getPersonEnglishBio(id: number): Promise<string> {
  const p = await tmdb<any>(`/person/${id}`, { params: { language: "en-US" } });
  return p.biography ?? "";
}

export async function findPersonByName(name: string): Promise<{ id: number; profile_path: string | null } | null> {
  const r = await tmdb<any>("/search/person", { params: { query: name }, revalidate: 60 * 60 * 24 * 7 });
  const p = r.results?.[0];
  return p ? { id: p.id, profile_path: p.profile_path ?? null } : null;
}

// ---------- Cartelera: en cines y próximos estrenos ----------

export type CinemaFilm = {
  tmdbId: number;
  title: string;
  originalTitle: string | null;
  posterPath: string | null;
  overview: string | null;
  genres: string[];
  voteAverage: number | null;
  /** fecha de estreno en cines del país (YYYY-MM-DD), si TMDB la tiene */
  date: string | null;
  /** true si la fecha es la de ese país; false si es la fecha mundial de respaldo */
  localDate: boolean;
};

const langFor = (region: string) => (region === "ES" ? "es-ES" : "es-MX");

export async function genreMap(language: string) {
  const r = await tmdb<any>("/genre/movie/list", { params: { language }, revalidate: 60 * 60 * 24 * 7 });
  return new Map<number, string>((r.genres ?? []).map((g: any) => [g.id, g.name]));
}

/** Fecha de estreno en cines (tipos 2 y 3 de TMDB: limitado y en salas) en ese país. */
async function theatricalDate(tmdbId: number, region: string): Promise<string | null> {
  try {
    const r = await tmdb<any>(`/movie/${tmdbId}/release_dates`, { revalidate: 60 * 60 * 12 });
    const here = (r.results ?? []).find((x: any) => x.iso_3166_1 === region);
    const dates: string[] = (here?.release_dates ?? [])
      .filter((d: any) => d.type === 3 || d.type === 2)
      .map((d: any) => String(d.release_date).slice(0, 10))
      .sort();
    return dates[0] ?? null;
  } catch {
    return null;
  }
}

async function listPages(path: string, region: string, language: string, pages: number) {
  const all = await Promise.all(
    Array.from({ length: pages }, (_, i) =>
      tmdb<any>(path, { params: { region, language, page: i + 1 }, revalidate: 60 * 60 * 6 }).catch(() => ({ results: [] })),
    ),
  );
  const seen = new Set<number>();
  return all.flatMap((r) => r.results ?? []).filter((m: any) => !seen.has(m.id) && seen.add(m.id));
}

async function withDates(raw: any[], region: string, genres: Map<number, string>): Promise<CinemaFilm[]> {
  const out: CinemaFilm[] = [];
  // de 20 en 20 para no pasar el límite de peticiones de TMDB
  for (let i = 0; i < raw.length; i += 20) {
    const part = raw.slice(i, i + 20);
    const dates = await Promise.all(part.map((m) => theatricalDate(m.id, region)));
    part.forEach((m, j) =>
      out.push({
        tmdbId: m.id,
        title: m.title || m.original_title,
        originalTitle: m.original_title ?? null,
        posterPath: m.poster_path ?? null,
        overview: m.overview || null,
        genres: (m.genre_ids ?? []).map((id: number) => genres.get(id)).filter(Boolean),
        voteAverage: m.vote_count > 20 ? m.vote_average : null,
        date: dates[j] ?? (m.release_date || null),
        localDate: Boolean(dates[j]),
      }),
    );
  }
  return out;
}

async function discoverUpcoming(region: string, language: string, from: string, to: string, pages: number) {
  const all = await Promise.all(
    Array.from({ length: pages }, (_, i) =>
      tmdb<any>("/discover/movie", {
        params: {
          region,
          language,
          page: i + 1,
          with_release_type: "2|3",
          "release_date.gte": from,
          "release_date.lte": to,
          sort_by: "popularity.desc",
          include_adult: "false",
        },
        revalidate: 60 * 60 * 6,
      }).catch(() => ({ results: [] })),
    ),
  );
  return all.flatMap((r) => r.results ?? []);
}

/** Hoy en la zona horaria de México (la app la usa sobre todo desde allá). */
export const todayISO = () => new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString().slice(0, 10);

export async function getCinemaListings(region: string) {
  const language = langFor(region);
  const today = todayISO();
  const until = new Date(Date.now() + 200 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const [genres, nowRaw, upRaw, laterRaw] = await Promise.all([
    genreMap(language),
    listPages("/movie/now_playing", region, language, 2),
    listPages("/movie/upcoming", region, language, 2),
    // "upcoming" solo cubre unas semanas: se suman los estrenos en cines del país de los próximos ~6 meses
    discoverUpcoming(region, language, today, until, 3),
  ]);
  const upSeen = new Set(upRaw.map((m: any) => m.id));
  for (const m of laterRaw) if (!upSeen.has(m.id)) upSeen.add(m.id) && upRaw.push(m);
  const nowIds = new Set(nowRaw.map((m: any) => m.id));
  const [nowFilms, upFilms] = await Promise.all([
    withDates(nowRaw, region, genres),
    withDates(upRaw.filter((m: any) => !nowIds.has(m.id)), region, genres),
  ]);
  // Lo que TMDB lista "en cartelera" pero aún no se estrena en el país pasa a próximos estrenos.
  const inTheaters = nowFilms.filter((f) => !f.date || f.date <= today);
  const upcoming = [...nowFilms.filter((f) => f.date && f.date > today), ...upFilms.filter((f) => f.date && f.date > today)]
    .sort((a, b) => a.date!.localeCompare(b.date!));
  return { inTheaters, upcoming, today };
}

// ---------- Cartelera de tu watchlist ----------

/** Fechas de estreno en cines: la del país y la más temprana del mundo (para saber si ya salió en otro lado). */
async function releaseInfo(tmdbId: number, region: string) {
  try {
    const r = await tmdb<any>(`/movie/${tmdbId}/release_dates`, { revalidate: 60 * 60 * 12 });
    let local: string | null = null;
    let world: string | null = null;
    for (const c of r.results ?? [])
      for (const d of c.release_dates ?? []) {
        if (d.type !== 2 && d.type !== 3) continue;
        const day = String(d.release_date).slice(0, 10);
        if (!world || day < world) world = day;
        if (c.iso_3166_1 === region && (!local || day < local)) local = day;
      }
    return { local, world };
  } catch {
    return { local: null, world: null };
  }
}

export type WatchlistCinemaFilm = { tmdbId: number; date: string | null; world: string | null };

const addDays = (iso: string, n: number) => new Date(new Date(`${iso}T12:00:00Z`).getTime() + n * 864e5).toISOString().slice(0, 10);

/**
 * De las películas de tu watchlist, cuáles están en cines en tu país, cuáles se estrenan pronto (con fecha)
 * y cuáles son nuevas pero todavía no tienen fecha en tu país.
 */
export async function getWatchlistCinema(films: { tmdbId: number | null; year: number | null }[], region: string) {
  const today = todayISO();
  const thisYear = Number(today.slice(0, 4));
  // solo las recientes o futuras pueden estar en cartelera: así no se consulta toda la watchlist
  const candidates = [...new Set(films.filter((f) => f.tmdbId && (!f.year || f.year >= thisYear - 1)).map((f) => f.tmdbId!))];
  const nowPlaying = new Set(
    (await listPages("/movie/now_playing", region, langFor(region), 3)).map((m: any) => m.id as number),
  );
  const info: WatchlistCinemaFilm[] = [];
  for (let i = 0; i < candidates.length; i += 20) {
    const part = candidates.slice(i, i + 20);
    const res = await Promise.all(part.map((id) => releaseInfo(id, region)));
    part.forEach((id, j) => info.push({ tmdbId: id, date: res[j].local, world: res[j].world }));
  }
  const inTheaters = info
    .filter((f) => f.date && f.date <= today && (nowPlaying.has(f.tmdbId) || f.date >= addDays(today, -60)))
    .sort((a, b) => b.date!.localeCompare(a.date!));
  const upcoming = info.filter((f) => f.date && f.date > today).sort((a, b) => a.date!.localeCompare(b.date!));
  // nuevas (en cines en algún país hace menos de ~8 meses, o aún sin estreno) pero sin fecha en tu país
  // (las que nunca tuvieron estreno en cines, como muchas de plataformas, solo cuentan si son de este año o futuras)
  const yearOf = new Map(films.filter((f) => f.tmdbId).map((f) => [f.tmdbId!, f.year]));
  const noDate = info.filter(
    (f) => !f.date && (f.world ? f.world >= addDays(today, -240) : (yearOf.get(f.tmdbId) ?? thisYear) >= thisYear),
  );
  return { today, inTheaters, upcoming, noDate };
}
