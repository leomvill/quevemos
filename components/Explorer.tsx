"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Poster, { fmtRuntime, posterUrl } from "./Poster";
import { MOODS } from "@/lib/moods";
import type { FilmCard } from "@/lib/films";
import { BUCKETS, applyFilters, emptyFilters, filtersToQuery, type Filters } from "@/lib/filters";

const SORTS = [
  { id: "watchlist", label: "Orden de mi watchlist" },
  { id: "corta", label: "Más cortas primero" },
  { id: "larga", label: "Más largas primero" },
  { id: "nueva", label: "Más recientes" },
  { id: "vieja", label: "Más antiguas" },
  { id: "nota", label: "Mejor puntuadas (TMDB)" },
  { id: "azar", label: "Al azar" },
];

const regionName = (() => {
  try {
    const d = new Intl.DisplayNames(["es"], { type: "region" });
    return (c: string) => d.of(c) ?? c;
  } catch {
    return (c: string) => c;
  }
})();

const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
const shuffle = <T,>(a: T[]) => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

function sortFilms(films: FilmCard[], sort: string, seed: number) {
  const a = films.slice();
  switch (sort) {
    case "corta":
      return a.sort((x, y) => (x.runtime ?? 9999) - (y.runtime ?? 9999));
    case "larga":
      return a.sort((x, y) => (y.runtime ?? 0) - (x.runtime ?? 0));
    case "nueva":
      return a.sort((x, y) => (y.year ?? 0) - (x.year ?? 0));
    case "vieja":
      return a.sort((x, y) => (x.year ?? 9999) - (y.year ?? 9999));
    case "nota":
      return a.sort((x, y) => (y.voteAverage ?? 0) - (x.voteAverage ?? 0));
    case "azar":
      return seed >= 0 ? shuffle(a) : a;
    default:
      return a.sort((x, y) => x.position - y.position);
  }
}

export default function Explorer({ films, initial }: { films: FilmCard[]; initial: Filters }) {
  const [f, setF] = useState<Filters>(initial);
  const [limit, setLimit] = useState(96);
  const [seed, setSeed] = useState(0);
  const [pick, setPick] = useState<FilmCard[] | null>(null);
  const [showMore, setShowMore] = useState(Boolean(initial.director || initial.dp || initial.country || initial.genres.length));
  const set = (patch: Partial<Filters>) => {
    setF((prev) => ({ ...prev, ...patch }));
    setLimit(96);
  };

  useEffect(() => {
    const q = filtersToQuery(f);
    window.history.replaceState(null, "", q ? `/?${q}` : "/");
  }, [f]);

  const options = useMemo(() => {
    const genres = new Map<string, number>();
    const decades = new Map<number, number>();
    const countries = new Map<string, number>();
    const directors = new Map<number, { name: string; n: number }>();
    const dps = new Map<number, { name: string; n: number }>();
    for (const m of films) {
      m.genres.forEach((g) => genres.set(g, (genres.get(g) ?? 0) + 1));
      if (m.year) decades.set(Math.floor(m.year / 10) * 10, (decades.get(Math.floor(m.year / 10) * 10) ?? 0) + 1);
      m.countries.forEach((c) => countries.set(c, (countries.get(c) ?? 0) + 1));
      m.directors.forEach((d) => directors.set(d.id, { name: d.name, n: (directors.get(d.id)?.n ?? 0) + 1 }));
      m.cinematographers.forEach((d) => dps.set(d.id, { name: d.name, n: (dps.get(d.id)?.n ?? 0) + 1 }));
    }
    const byCount = <K,>(m: Map<K, { name: string; n: number }>) =>
      [...m.entries()].sort((a, b) => b[1].n - a[1].n || a[1].name.localeCompare(b[1].name));
    return {
      genres: [...genres.entries()].sort((a, b) => b[1] - a[1]),
      decades: [...decades.entries()].sort((a, b) => a[0] - b[0]),
      countries: [...countries.entries()].sort((a, b) => b[1] - a[1]),
      directors: byCount(directors),
      dps: byCount(dps),
      moods: MOODS.map((m) => ({ ...m, n: films.filter((x) => x.moods.includes(m.id)).length })).filter((m) => m.n > 0),
    };
  }, [films]);

  const filtered = useMemo(() => sortFilms(applyFilters(films, f), f.sort, seed), [films, f, seed]);
  const pending = films.filter((m) => m.pending).length;
  const active = filtersToQuery({ ...f, sort: "watchlist" }) !== "";

  const surprise = () => {
    if (filtered.length) setPick([filtered[Math.floor(Math.random() * filtered.length)]]);
  };
  const doubleFeature = () => {
    const budget = f.maxRuntime ?? 240;
    const pool = shuffle(filtered.filter((m) => m.runtime));
    for (let i = 0; i < pool.length; i++)
      for (let j = i + 1; j < pool.length; j++)
        if (pool[i].runtime! + pool[j].runtime! <= budget && pool[i].id !== pool[j].id) {
          // la más corta primero, para empezar suave
          setPick([pool[i], pool[j]].sort((a, b) => a.runtime! - b.runtime!));
          return;
        }
    alert(`No encontré dos películas que sumen menos de ${fmtRuntime(budget)} con estos filtros.`);
  };

  if (!films.length)
    return (
      <div className="card mx-auto mt-10 max-w-xl p-8 text-center">
        <h2 className="font-serif text-2xl">Tu watchlist está vacía aquí</h2>
        <p className="mt-2 text-muted">
          Vincula tu usuario de Letterboxd (o importa tu CSV) en tu perfil. Se sincronizará sola cada vez que entres.
        </p>
        <Link href="/perfil" className="btn mt-5">Ir a mi perfil</Link>
      </div>
    );

  const maxVal = f.maxRuntime ?? 245;
  return (
    <div className="space-y-6">
      <section className="card space-y-5 p-5">
        <div className="flex flex-wrap items-end gap-6">
          <div className="min-w-64 flex-1">
            <label className="label">¿Cuánto tiempo tienes?</label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={60}
                max={245}
                step={5}
                value={maxVal}
                onChange={(e) => set({ maxRuntime: Number(e.target.value) >= 245 ? null : Number(e.target.value) })}
                className="w-full accent-amber"
              />
              <span className="w-28 text-right font-serif text-xl tabular-nums">
                {f.maxRuntime ? `≤ ${fmtRuntime(f.maxRuntime)}` : "Sin límite"}
              </span>
            </div>
          </div>
          <div className="min-w-56">
            <label className="label" htmlFor="q">Buscar</label>
            <input
              id="q"
              className="input"
              placeholder="Título, director, fotógrafo…"
              value={f.q}
              onChange={(e) => set({ q: e.target.value })}
            />
          </div>
          <div className="flex gap-2">
            <button className="btn" onClick={surprise} disabled={!filtered.length}>🎲 Sorpréndeme</button>
            <button className="btn-ghost" onClick={doubleFeature} disabled={filtered.length < 2}
              title="Dos películas que quepan en el tiempo que tienes (o 4 h)">
              🎟️ Doble función
            </button>
          </div>
        </div>

        <div>
          <label className="label">Duración</label>
          <div className="flex flex-wrap gap-2">
            {BUCKETS.map((b) => (
              <button key={b.id} className="chip" data-on={f.buckets.includes(b.id)} onClick={() => set({ buckets: toggle(f.buckets, b.id) })}>
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {options.moods.length > 0 && (
          <div>
            <label className="label">Ánimo</label>
            <div className="flex flex-wrap gap-2">
              {options.moods.map((m) => (
                <button key={m.id} title={m.description} className="chip" data-on={f.moods.includes(m.id)}
                  onClick={() => set({ moods: toggle(f.moods, m.id) })}>
                  {m.emoji} {m.label} <span className="opacity-60">{m.n}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="label">Década</label>
          <div className="flex flex-wrap gap-2">
            {options.decades.map(([d, n]) => (
              <button key={d} className="chip" data-on={f.decades.includes(d)} onClick={() => set({ decades: toggle(f.decades, d) })}>
                {d < 2000 ? `${String(d).slice(2)}s` : `${d}s`} <span className="opacity-60">{n}</span>
              </button>
            ))}
          </div>
        </div>

        <button className="text-sm text-amber" onClick={() => setShowMore((v) => !v)}>
          {showMore ? "− Menos filtros" : "+ Género, director, fotografía, país"}
        </button>

        {showMore && (
          <div className="space-y-5">
            <div>
              <label className="label">Género</label>
              <div className="flex flex-wrap gap-2">
                {options.genres.map(([g, n]) => (
                  <button key={g} className="chip" data-on={f.genres.includes(g)} onClick={() => set({ genres: toggle(f.genres, g) })}>
                    {g} <span className="opacity-60">{n}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <PersonSelect label="Director/a" value={f.director} options={options.directors} onChange={(v) => set({ director: v })} />
              <PersonSelect label="Dirección de fotografía" value={f.dp} options={options.dps} onChange={(v) => set({ dp: v })} />
              <div>
                <label className="label">País</label>
                <select className="input" value={f.country ?? ""} onChange={(e) => set({ country: e.target.value || null })}>
                  <option value="">Todos</option>
                  {options.countries.map(([c, n]) => (
                    <option key={c} value={c}>{regionName(c)} ({n})</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <p className="text-sm text-muted">
          <span className="font-serif text-2xl text-paper">{filtered.length}</span> de {films.length} películas
          {pending > 0 && <span> · {pending} aún sin datos</span>}
        </p>
        {active && (
          <button className="text-sm text-amber underline" onClick={() => set({ ...emptyFilters, sort: f.sort })}>
            Limpiar filtros
          </button>
        )}
        <select className="input ml-auto w-auto" value={f.sort} onChange={(e) => { set({ sort: e.target.value }); setSeed((s) => s + 1); }}>
          {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
        {filtered.slice(0, limit).map((m) => (
          <div key={m.id}>
            <Poster film={m} href={`/pelicula/${m.id}`} size="w185" />
            <div className="mt-1 truncate text-xs text-muted" title={m.title}>{m.title}</div>
          </div>
        ))}
      </div>
      {filtered.length > limit && (
        <div className="text-center">
          <button className="btn-ghost" onClick={() => setLimit((l) => l + 96)}>Ver más ({filtered.length - limit})</button>
        </div>
      )}
      {!filtered.length && <p className="py-10 text-center text-muted">Nada coincide. Prueba a quitar algún filtro.</p>}

      {pick && <PickModal films={pick} onClose={() => setPick(null)} onAgain={pick.length === 1 ? surprise : doubleFeature} />}
    </div>
  );
}

function PersonSelect({ label, value, options, onChange }: {
  label: string;
  value: number | null;
  options: [number, { name: string; n: number }][];
  onChange: (v: number | null) => void;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <select className="input" value={value ?? ""} onChange={(e) => onChange(Number(e.target.value) || null)}>
        <option value="">Todos</option>
        {options.map(([id, p]) => (
          <option key={id} value={id}>{p.name} ({p.n})</option>
        ))}
      </select>
    </div>
  );
}

function PickModal({ films, onClose, onAgain }: { films: FilmCard[]; onClose: () => void; onAgain: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const total = films.reduce((s, m) => s + (m.runtime ?? 0), 0);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <div className="card max-h-[92vh] w-full max-w-3xl overflow-auto p-6" onClick={(e) => e.stopPropagation()}>
        <p className="label">{films.length > 1 ? `Doble función · ${fmtRuntime(total)} en total` : "Esta noche toca…"}</p>
        <div className={`mt-3 grid gap-6 ${films.length > 1 ? "sm:grid-cols-2" : ""}`}>
          {films.map((m, i) => (
            <div key={m.id} className={`flex gap-4 ${films.length > 1 ? "flex-col" : "flex-col sm:flex-row"}`}>
              <div className={films.length > 1 ? "w-40" : "w-56 shrink-0"}>
                {posterUrl(m.posterPath) && <Poster film={m} size="w342" />}
              </div>
              <div>
                {films.length > 1 && <p className="text-xs text-amber">{i === 0 ? "Primero" : "Después"}</p>}
                <h3 className="font-serif text-3xl leading-tight">{m.title}</h3>
                <p className="mt-1 text-muted">
                  {m.year} · {fmtRuntime(m.runtime)}
                  {m.voteAverage ? ` · ★ ${m.voteAverage.toFixed(1)}` : ""}
                </p>
                {m.directors.length > 0 && <p className="mt-3 text-sm">Dirección: {m.directors.map((d) => d.name).join(", ")}</p>}
                {m.cinematographers.length > 0 && (
                  <p className="text-sm text-muted">Fotografía: {m.cinematographers.map((d) => d.name).join(", ")}</p>
                )}
                <p className="mt-2 text-sm text-muted">{m.genres.join(" · ")}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link href={`/pelicula/${m.id}`} className="btn-ghost py-1.5 text-sm">Ficha</Link>
                  {m.lbSlug && (
                    <a href={`https://letterboxd.com/film/${m.lbSlug}/`} target="_blank" rel="noreferrer" className="btn-ghost py-1.5 text-sm">
                      Letterboxd ↗
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button className="btn-ghost" onClick={onClose}>Cerrar</button>
          <button className="btn" onClick={onAgain}>🎲 Otra</button>
        </div>
      </div>
    </div>
  );
}
