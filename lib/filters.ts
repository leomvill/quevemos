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
  sort: "watchlist",
};

export function applyFilters(films: FilmCard[], f: Filters) {
  const q = f.q.trim().toLowerCase();
  const needsMeta =
    f.maxRuntime || f.buckets.length || f.moods.length || f.genres.length || f.director || f.dp || f.country;
  return films.filter((m) => {
    if (needsMeta && m.pending) return false;
    if (q) {
      const hay = [m.title, m.originalTitle, ...m.directors.map((d) => d.name), ...m.cinematographers.map((d) => d.name)]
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
    sort: s("orden") || "watchlist",
  };
}

