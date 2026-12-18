import "server-only";
import { prisma } from "./db";

export type Person = { id: number; name: string; profile_path?: string | null };

export type FilmCard = {
  id: number;
  tmdbId: number | null;
  lbSlug: string | null;
  title: string;
  originalTitle: string | null;
  year: number | null;
  runtime: number | null;
  posterPath: string | null;
  genres: string[];
  moods: string[];
  countries: string[];
  languages: string[];
  voteAverage: number | null;
  directors: Person[];
  cinematographers: Person[];
  position: number;
  pending: boolean;
  error: string | null;
};

export async function getUserFilms(userId: string): Promise<FilmCard[]> {
  const items = await prisma.watchlistItem.findMany({
    where: { userId },
    orderBy: { position: "asc" },
    include: { film: true },
  });
  return items.map(({ film: f, position }) => ({
    id: f.id,
    tmdbId: f.tmdbId,
    lbSlug: f.lbSlug,
    title: f.title,
    originalTitle: f.originalTitle,
    year: f.year,
    runtime: f.runtime,
    posterPath: f.posterPath,
    genres: f.genres,
    moods: f.moods,
    countries: f.countries,
    languages: f.languages,
    voteAverage: f.voteAverage,
    directors: (f.directors as Person[]) ?? [],
    cinematographers: (f.cinematographers as Person[]) ?? [],
    position,
    pending: !f.enrichedAt,
    error: f.enrichError,
  }));
}

/** Agrupa personas (directores o DPs) de la watchlist, ordenadas por cuántas películas tienes de ellas. */
export function rankPeople(films: FilmCard[], role: "directors" | "cinematographers") {
  const map = new Map<number, { person: Person; films: FilmCard[]; minutes: number }>();
  for (const f of films)
    for (const p of f[role]) {
      const e = map.get(p.id) ?? { person: p, films: [], minutes: 0 };
      e.films.push(f);
      e.minutes += f.runtime ?? 0;
      if (!e.person.profile_path && p.profile_path) e.person = p;
      map.set(p.id, e);
    }
  return [...map.values()].sort((a, b) => b.films.length - a.films.length || a.person.name.localeCompare(b.person.name));
}
