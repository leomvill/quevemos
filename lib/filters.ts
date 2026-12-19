import type { FilmCard } from "./films";

export const BUCKETS = [
  { id: "corta", label: "Corta · < 90 min", test: (m: number) => m < 90 },
  { id: "estandar", label: "90–120 min", test: (m: number) => m >= 90 && m <= 120 },
  { id: "larga", label: "2 h – 2 h 30", test: (m: number) => m > 120 && m <= 150 },
  { id: "muylarga", label: "Más de 2 h 30", test: (m: number) => m > 150 },
];

export type Filters = {
  q: string;
  maxRuntime: number | null;
  buckets: string[];
  moods: string[];
  genres: string[];
  decades: number[];
  director: number | null;
  dp: number | null;
  country: string | null;
  actor: number | null;
  writer: number | null;
  award: string | null;
  /** "incluida" = en tus plataformas sin pagar extra · "alquiler" = incluida o para alquilar */
  stream: "" | "incluida" | "alquiler";
  /** party: mínimo de personas que la tienen (0 = todas las películas, -1 = en común con todos) */
  minMatch: number;
  /** party: solo las de estas personas */
  owners: string[];
  sort: string;
};

export const emptyFilters: Filters = {
  q: "",
  maxRuntime: null,
  buckets: [],
  moods: [],
  genres: [],
  decades: [],
  director: null,
  dp: null,
  country: null,
  actor: null,
  writer: null,
  award: null,
  stream: "",
  minMatch: 0,
  owners: [],
  sort: "watchlist",
};

export function applyFilters(films: FilmCard[], f: Filters, partySize = 0) {
  const q = f.q.trim().toLowerCase();
  const needsMeta =
    f.maxRuntime || f.buckets.length || f.moods.length || f.genres.length || f.director || f.dp || f.country ||
    f.actor || f.writer || f.award || f.stream;
  const need = f.minMatch === -1 ? partySize : f.minMatch;
  return films.filter((m) => {
    if (needsMeta && m.pending) return false;
    if (q) {
      const hay = [m.title, m.originalTitle, ...[...m.directors, ...m.cinematographers, ...m.cast, ...m.writers].map((d) => d.name)]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (f.maxRuntime && (!m.runtime || m.runtime > f.maxRuntime)) return false;
    if (f.buckets.length && !(m.runtime && f.buckets.some((b) => BUCKETS.find((x) => x.id === b)?.test(m.runtime!))))
      return false;
    if (f.moods.length && !f.moods.every((x) => m.moods.includes(x))) return false;
    if (f.genres.length && !f.genres.every((g) => m.genres.includes(g))) return false;
    if (f.decades.length && !(m.year && f.decades.includes(Math.floor(m.year / 10) * 10))) return false;
    if (f.director && !m.directors.some((d) => d.id === f.director)) return false;
    if (f.dp && !m.cinematographers.some((d) => d.id === f.dp)) return false;
    if (f.country && !m.countries.includes(f.country)) return false;
    if (f.actor && !m.cast.some((d) => d.id === f.actor)) return false;
    if (f.writer && !m.writers.some((d) => d.id === f.writer)) return false;
    if (f.award && !m.awards.some((a) => a.family === f.award)) return false;
    if (f.stream === "incluida" && !m.onMyServices.length) return false;
    if (f.stream === "alquiler" && !m.onMyServices.length && !m.rentOnMyServices.length) return false;
    if (need > 1 && (m.owners?.length ?? 0) < need) return false;
    if (f.owners.length && !f.owners.every((o) => m.owners?.includes(o))) return false;
    return true;
  });
}

export function filtersToQuery(f: Filters) {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.maxRuntime) p.set("max", String(f.maxRuntime));
  if (f.buckets.length) p.set("dur", f.buckets.join(","));
  if (f.moods.length) p.set("mood", f.moods.join(","));
  if (f.genres.length) p.set("genero", f.genres.join(","));
  if (f.decades.length) p.set("decada", f.decades.join(","));
  if (f.director) p.set("director", String(f.director));
  if (f.dp) p.set("dp", String(f.dp));
  if (f.country) p.set("pais", f.country);
  if (f.actor) p.set("actor", String(f.actor));
  if (f.writer) p.set("guion", String(f.writer));
  if (f.award) p.set("premio", f.award);
  if (f.stream) p.set("ver", f.stream);
  if (f.minMatch) p.set("coinciden", String(f.minMatch));
  if (f.owners.length) p.set("de", f.owners.join(","));
  if (f.sort !== "watchlist") p.set("orden", f.sort);
  return p.toString();
}

export function filtersFromParams(sp: Record<string, string | string[] | undefined>): Filters {
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const list = (k: string) => (s(k) ? s(k).split(",").filter(Boolean) : []);
  return {
    q: s("q"),
    maxRuntime: Number(s("max")) || null,
    buckets: list("dur"),
    moods: list("mood"),
    genres: list("genero"),
    decades: list("decada").map(Number).filter(Boolean),
    director: Number(s("director")) || null,
    dp: Number(s("dp")) || null,
    country: s("pais") || null,
    actor: Number(s("actor")) || null,
    writer: Number(s("guion")) || null,
    award: s("premio") || null,
    stream: s("ver") === "incluida" || s("ver") === "alquiler" ? (s("ver") as "incluida" | "alquiler") : "",
    minMatch: Number(s("coinciden")) || 0,
    owners: list("de"),
    sort: s("orden") || "watchlist",
  };
}

