import "server-only";
import type { Film } from "@prisma/client";
import { prisma } from "./db";
import type { Award } from "./awards";

export type Person = { id: number; name: string; profile_path?: string | null };
export type Service = { id: number; name: string; logo: string };

export type FilmCard = {
  id: number;
  tmdbId: number | null;
  lbSlug: string | null;
  title: string;
  originalTitle: string | null;
  year: number | null;
  runtime: number | null;
  posterPath: string | null;
  backdropPath: string | null;
  genres: string[];
  moods: string[];
  countries: string[];
  languages: string[];
  voteAverage: number | null;
  directors: Person[];
  cinematographers: Person[];
  cast: Person[];
  writers: Person[];
  awards: Award[];
  /** tus plataformas donde está incluida (suscripción o gratis) */
  onMyServices: string[];
  /** tus plataformas donde se puede alquilar o comprar */
  rentOnMyServices: string[];
  position: number;
  pending: boolean;
  error: string | null;
  /** en una party: quiénes la tienen */
  owners?: string[];
};

type Viewer = { region: string; services: unknown };

export function toCard(f: Film, position: number, viewer: Viewer, owners?: string[]): FilmCard {
  const services = (viewer.services as Service[]) ?? [];
  const here = ((f.providers as Record<string, { f: number[]; r: number[] }>) ?? {})[viewer.region];
  const names = (ids: number[] | undefined) => services.filter((s) => ids?.includes(s.id)).map((s) => s.name);
  const people = (j: unknown) => ((j as Person[]) ?? []).map(({ id, name, profile_path }) => ({ id, name, profile_path }));
  return {
    id: f.id,
    tmdbId: f.tmdbId,
    lbSlug: f.lbSlug,
    title: f.title,
    originalTitle: f.originalTitle,
    year: f.year,
    runtime: f.runtime,
    posterPath: f.posterPath,
    backdropPath: f.backdropPath,
    genres: f.genres,
    moods: f.moods,
    countries: f.countries,
    languages: f.languages,
    voteAverage: f.voteAverage,
    directors: people(f.directors),
    cinematographers: people(f.cinematographers),
    cast: people(f.cast),
    writers: people(f.writers),
    awards: (f.awards as Award[]) ?? [],
    onMyServices: names(here?.f),
    rentOnMyServices: names(here?.r),
    position,
    pending: !f.enrichedAt,
    error: f.enrichError,
    ...(owners ? { owners } : {}),
  };
}

export async function getUserFilms(user: { id: string } & Viewer): Promise<FilmCard[]> {
  const items = await prisma.watchlistItem.findMany({
    where: { userId: user.id },
    orderBy: { position: "asc" },
    include: { film: true },
  });
  return items.map(({ film, position }) => toCard(film, position, user));
}

export async function getPartyFilms(partyId: string, viewer: Viewer): Promise<FilmCard[]> {
  const items = await prisma.partyItem.findMany({ where: { partyId }, include: { film: true } });
  // las que más gente tiene van primero
  items.sort((a, b) => b.members.length - a.members.length || a.film.title.localeCompare(b.film.title));
  return items.map((i, position) => toCard(i.film, position, viewer, i.members));
}

export type Role = "directors" | "cinematographers" | "cast" | "writers";

/** Agrupa personas de la watchlist por rol, ordenadas por cuántas películas tienes de ellas. */
export function rankPeople(films: FilmCard[], role: Role) {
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
