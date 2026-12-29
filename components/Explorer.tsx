"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Logo from "./Logo";
import Poster, { fmtRuntime } from "./Poster";
import { MOODS } from "@/lib/moods";
import type { FilmCard } from "@/lib/films";
import { BUCKETS, applyFilters, emptyFilters, filtersToQuery, type Filters } from "@/lib/filters";
import { AWARD_FAMILIES } from "@/lib/awardFamilies";

const SORTS = [
  { id: "watchlist", label: "Orden de mi watchlist" },
  { id: "corta", label: "Más cortas primero" },
  { id: "larga", label: "Más largas primero" },
  { id: "nueva", label: "Más recientes" },
  { id: "vieja", label: "Más antiguas" },
  { id: "nota", label: "Mejor puntuadas (TMDB)" },
  { id: "azar", label: "Al azar" },
];

// Node y los navegadores traen datos de idioma distintos para algunas regiones: se fijan aquí
// para que el HTML del servidor y el del navegador coincidan.
const REGION_FIX: Record<string, string> = { HK: "Hong Kong", MO: "Macao", PS: "Palestina", XK: "Kosovo", CI: "Costa de Marfil", MM: "Myanmar", CD: "R. D. del Congo", CG: "Congo", KP: "Corea del Norte", KR: "Corea del Sur", SU: "Unión Soviética", XC: "Checoslovaquia", YU: "Yugoslavia", DD: "Alemania Oriental" };
const regionName = (() => {
  try {
    const d = new Intl.DisplayNames(["es"], { type: "region" });
    return (c: string) => REGION_FIX[c] ?? d.of(c) ?? c;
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

type Props = {
  films: FilmCard[];
  initial: Filters;
  /** ruta donde vive el explorador (para guardar los filtros en la URL) */
  basePath?: string;
  /** en una party: participantes */
  party?: { members: string[] };
  /** si el usuario ya eligió sus plataformas */
  hasServices?: boolean;
  /** logo de cada una de tus plataformas, por nombre (para el pie de vidrio de los pósters) */
  serviceLogos?: Record<string, string>;
  empty?: React.ReactNode;
};

export default function Explorer({ films, initial, basePath = "/", party, hasServices = false, serviceLogos = {}, empty }: Props) {
  const [f, setF] = useState<Filters>(initial);
  const [limit, setLimit] = useState(96);
  const [seed, setSeed] = useState(0);
  const [pick, setPick] = useState<FilmCard[] | null>(null);
  const [showMore, setShowMore] = useState(
    Boolean(initial.director || initial.dp || initial.country || initial.genres.length || initial.actor || initial.writer || initial.award),
  );
  const set = (patch: Partial<Filters>) => {
    setF((prev) => ({ ...prev, ...patch }));
    setLimit(96);
  };

  useEffect(() => {
    const q = filtersToQuery(f);
    window.history.replaceState(null, "", q ? `${basePath}?${q}` : basePath);
  }, [f, basePath]);

  const options = useMemo(() => {
    const genres = new Map<string, number>();
    const decades = new Map<number, number>();
    const countries = new Map<string, number>();
    const directors = new Map<number, { name: string; n: number }>();
    const dps = new Map<number, { name: string; n: number }>();
    const actors = new Map<number, { name: string; n: number }>();
    const writers = new Map<number, { name: string; n: number }>();
    const awards = new Map<string, number>();
    for (const m of films) {
      m.cast.forEach((d) => actors.set(d.id, { name: d.name, n: (actors.get(d.id)?.n ?? 0) + 1 }));
      m.writers.forEach((d) => writers.set(d.id, { name: d.name, n: (writers.get(d.id)?.n ?? 0) + 1 }));
      new Set(m.awards.map((a) => a.family)).forEach((fam) => awards.set(fam, (awards.get(fam) ?? 0) + 1));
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
      actors: byCount(actors).filter(([, p]) => p.n > 1 || actors.size < 300),
      writers: byCount(writers),
      awards: AWARD_FAMILIES.filter((a) => awards.has(a.family)).map((a) => ({ ...a, n: awards.get(a.family)! })),
      included: films.filter((m) => m.onMyServices.length).length,
      rentable: films.filter((m) => m.onMyServices.length || m.rentOnMyServices.length).length,
      moods: MOODS.map((m) => ({ ...m, n: films.filter((x) => x.moods.includes(m.id)).length })).filter((m) => m.n > 0),
    };
  }, [films]);

  const partySize = party?.members.length ?? 0;
  const filtered = useMemo(() => sortFilms(applyFilters(films, f, partySize), f.sort, seed), [films, f, seed, partySize]);
  const pending = films.filter((m) => m.pending).length;
  const active = filtersToQuery({ ...f, sort: "watchlist" }) !== "";

  // Antes de mostrar la elección, una ruleta de pósters corre unos instantes (sin ella si pediste menos movimiento)
  const [rolling, setRolling] = useState<FilmCard[] | null>(null);
  const reveal = (result: FilmCard[]) => {
    setPick(null);
    const calm = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm) setPick(result);
    else setRolling(result);
  };
  const surprise = () => {
    if (filtered.length) reveal([filtered[Math.floor(Math.random() * filtered.length)]]);
  };
  const doubleFeature = () => {
    const budget = f.maxRuntime ?? 240;
    const pool = shuffle(filtered.filter((m) => m.runtime));
    for (let i = 0; i < pool.length; i++)
      for (let j = i + 1; j < pool.length; j++)
        if (pool[i].runtime! + pool[j].runtime! <= budget && pool[i].id !== pool[j].id) {
          // la más corta primero, para empezar suave
          reveal([pool[i], pool[j]].sort((a, b) => a.runtime! - b.runtime!));
          return;
        }
    alert(`No encontré dos películas que sumen menos de ${fmtRuntime(budget)} con estos filtros.`);
  };

  if (!films.length && empty) return <>{empty}</>;
  if (!films.length)
    return (
      <div className="card mx-auto mt-10 max-w-xl p-8 text-center">
        <h2 className="font-display text-2xl">Tu watchlist está vacía aquí</h2>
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
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:gap-6">
          <div className="flex-1 lg:min-w-64">
            <label className="label">¿Cuánto tiempo tienes?</label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={60}
                max={245}
                step={5}
                value={maxVal}
                onChange={(e) => set({ maxRuntime: Number(e.target.value) >= 245 ? null : Number(e.target.value) })}
                className="range w-full"
              />
              <span className="w-32 shrink-0 text-right font-display text-xl tabular-nums">
                {f.maxRuntime ? `≤ ${fmtRuntime(f.maxRuntime)}` : "Sin límite"}
              </span>
            </div>
          </div>
          <div className="lg:w-64">
            <label className="label" htmlFor="q">Buscar</label>
            <input
              id="q"
              className="input"
              placeholder="Título, director, fotógrafo…"
              value={f.q}
              onChange={(e) => set({ q: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm sm:flex sm:text-base">
            <button className="btn" onClick={surprise} disabled={!filtered.length}>🎲 Sorpréndeme</button>
            <button className="btn-ghost" onClick={doubleFeature} disabled={filtered.length < 2}
              title="Dos películas que quepan en el tiempo que tienes (o 4 h)">
              🎟️ Doble función
            </button>
          </div>
        </div>

        {party && (
          <div>
            <label className="label">Coincidencias</label>
            <div className="chip-row">
              {[
                { v: 0, label: "Todas" },
                ...Array.from({ length: Math.max(0, partySize - 2) }, (_, i) => ({ v: i + 2, label: `Al menos ${i + 2}` })),
                ...(partySize > 1 ? [{ v: -1, label: `🤝 En común (las ${partySize} personas)` }] : []),
              ].map((o) => (
                <button key={o.v} className="chip" data-on={f.minMatch === o.v} onClick={() => set({ minMatch: o.v })}>
                  {o.label}
                </button>
              ))}
            </div>
            <div className="chip-row mt-2">
              {party.members.map((m) => (
                <button key={m} className="chip" data-on={f.owners.includes(m)} onClick={() => set({ owners: toggle(f.owners, m) })}
                  title={`Solo las que tiene @${m}`}>
                  @{m} <span className="opacity-60">{films.filter((x) => x.owners?.includes(m)).length}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="label">Dónde verla</label>
          {hasServices ? (
            <div className="chip-row">
              <button className="chip" data-on={f.stream === "incluida"} onClick={() => set({ stream: f.stream === "incluida" ? "" : "incluida" })}>
                📺 En mis plataformas <span className="opacity-60">{options.included}</span>
              </button>
              <button className="chip" data-on={f.stream === "alquiler"} onClick={() => set({ stream: f.stream === "alquiler" ? "" : "alquiler" })}>
                💳 También alquiler o compra <span className="opacity-60">{options.rentable}</span>
              </button>
            </div>
          ) : (
            <Link href="/perfil#plataformas" className="text-sm text-accent">📺 Elige tus plataformas en tu perfil para ver qué tienes disponible →</Link>
          )}
        </div>

        <div>
          <label className="label">Duración</label>
          <div className="chip-row">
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
            <div className="chip-row">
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
          <div className="chip-row">
            {options.decades.map(([d, n]) => (
              <button key={d} className="chip" data-on={f.decades.includes(d)} onClick={() => set({ decades: toggle(f.decades, d) })}>
                {d < 2000 ? `${String(d).slice(2)}s` : `${d}s`} <span className="opacity-60">{n}</span>
              </button>
            ))}
          </div>
        </div>

        <button className="text-sm text-accent" onClick={() => setShowMore((v) => !v)}>
          {showMore ? "− Menos filtros" : "+ Género, personas, premios, país"}
        </button>

        {showMore && (
          <div className="space-y-5">
            <div>
              <label className="label">Género</label>
              <div className="chip-row">
                {options.genres.map(([g, n]) => (
                  <button key={g} className="chip" data-on={f.genres.includes(g)} onClick={() => set({ genres: toggle(f.genres, g) })}>
                    {g} <span className="opacity-60">{n}</span>
                  </button>
                ))}
              </div>
            </div>
            {options.awards.length > 0 && (
              <div>
                <label className="label">Premios y nominaciones</label>
                <div className="chip-row">
                  {options.awards.map((a) => (
                    <button key={a.family} className="chip" data-on={f.award === a.family}
                      onClick={() => set({ award: f.award === a.family ? null : a.family })}>
                      {a.emoji} {a.family} <span className="opacity-60">{a.n}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <PersonSelect label="Director/a" value={f.director} options={options.directors} onChange={(v) => set({ director: v })} />
              <PersonSelect label="Dirección de fotografía" value={f.dp} options={options.dps} onChange={(v) => set({ dp: v })} />
              <PersonSelect label="Reparto" value={f.actor} options={options.actors} onChange={(v) => set({ actor: v })} />
              <PersonSelect label="Guion" value={f.writer} options={options.writers} onChange={(v) => set({ writer: v })} />
              <div>
                <label className="label">País</label>
                <select className="input" value={f.country ?? ""} onChange={(e) => set({ country: e.target.value || null })}>
                  <option value="">Todos</option>
                  {options.countries.map(([c, n]) => (
                    <option key={c} value={c} suppressHydrationWarning>{regionName(c)} ({n})</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <p className="text-sm text-muted">
          <span className="font-display text-2xl text-fg">{filtered.length}</span> de {films.length} películas
          {pending > 0 && <span> · {pending} aún sin datos</span>}
        </p>
        {active && (
          <button className="text-sm text-accent underline" onClick={() => set({ ...emptyFilters, sort: f.sort })}>
            Limpiar filtros
          </button>
        )}
        <select className="input ml-auto w-auto" value={f.sort} onChange={(e) => { set({ sort: e.target.value }); setSeed((s) => s + 1); }}>
          {SORTS.map((s) => (
            <option key={s.id} value={s.id}>{s.id === "watchlist" && party ? "Más coincidencias primero" : s.label}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 md:grid-cols-5 lg:grid-cols-7 xl:grid-cols-8">
        {filtered.slice(0, limit).map((m) => (
          <div key={m.id}>
            {/* el pie va dentro del póster, así no tapa el título */}
            <div className="relative">
              <Poster film={m} href={`/pelicula/${m.id}`} size="w185" />
              {(m.onMyServices.length > 0 || party) && (
                <div className={`poster-foot pointer-events-none ${party ? "" : "fit"}`}>
                  {m.onMyServices.slice(0, 3).map((name) =>
                    serviceLogos[name] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={name} src={`https://image.tmdb.org/t/p/w92${serviceLogos[name]}`} alt={name} title={`En ${name}`} className="h-4 w-4 rounded-[5px]" />
                    ) : (
                      <span key={name} title={`En ${name}`} className="grid h-4 w-4 place-items-center rounded-[5px] bg-white/25 text-[8px]">▶</span>
                    ),
                  )}
                  {m.onMyServices.length > 3 && <span className="text-[9px] font-bold text-white/90">+{m.onMyServices.length - 3}</span>}
                  {party && (
                    <span title={(m.owners ?? []).map((o) => "@" + o).join(", ")}
                      className={`ml-auto flex items-center gap-0.5 rounded-full px-1.5 text-[9.5px] font-bold ${(m.owners?.length ?? 0) === partySize ? "accent-grad" : "text-white"}`}>
                      👥 {(m.owners?.length ?? 0) === partySize ? "Todos" : `${m.owners?.length ?? 0}/${partySize}`}
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="mt-1.5 truncate px-0.5 text-xs font-medium text-muted" title={m.title}>{m.title}</div>
          </div>
        ))}
      </div>
      {filtered.length > limit && (
        <div className="text-center">
          <button className="btn-ghost" onClick={() => setLimit((l) => l + 96)}>Ver más ({filtered.length - limit})</button>
        </div>
      )}
      {!filtered.length && <p className="py-10 text-center text-muted">Nada coincide. Prueba a quitar algún filtro.</p>}

      {rolling && (
        <Roller result={rolling} pool={filtered}
          onDone={() => {
            setPick(rolling);
            setRolling(null);
          }} />
      )}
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

/** Ruleta de pósters: pasan rápido, se van frenando y caen en la elección. */
function Roller({ result, pool, onDone }: { result: FilmCard[]; pool: FilmCard[]; onDone: () => void }) {
  const slots = result.length;
  const deck = useMemo(() => {
    const withPoster = shuffle(pool.filter((m) => m.posterPath && !result.some((r) => r.id === m.id))).slice(0, 14);
    return withPoster.length ? withPoster : result;
  }, [pool, result]);
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    // pausas cada vez más largas: arranca rápido y frena, como una ruleta
    const delays = [70, 70, 75, 80, 85, 95, 105, 120, 140, 165, 200, 250];
    let i = 0;
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (i >= delays.length) {
        setDone(true);
        t = setTimeout(onDone, 420);
        return;
      }
      setStep((s) => s + 1);
      t = setTimeout(tick, delays[i++]);
    };
    t = setTimeout(tick, 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const shown = (slot: number) => (done ? result[slot] : deck[(step + slot * 5) % deck.length]);
  return (
    <div className="spool-fade fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-black/60 backdrop-blur-md" role="status" aria-live="polite">
      <Logo size={56} shine className={done ? "" : "spool-spin"} />
      <div className="flex gap-3">
        {Array.from({ length: slots }, (_, slot) => {
          const m = shown(slot);
          return (
            <div key={slot} className={`w-32 sm:w-40 ${done ? "spool-land" : ""}`}>
              <Poster film={m} size="w185" eager />
            </div>
          );
        })}
      </div>
      <p className="text-sm font-semibold text-white/85">{done ? "¡Esta!" : slots > 1 ? "Armando tu doble función…" : "Sorteando…"}</p>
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
  // Una sola película con imagen grande: el título va sobre la imagen y no se repite el póster abajo
  const hero = films.length === 1 && Boolean(films[0].backdropPath);
  return (
    <div className="spool-fade fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div className="spool-sheet-in glass max-h-[88vh] w-full max-w-3xl overflow-auto rounded-t-[2rem] bg-[var(--glass-strong)] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:rounded-[2rem]" onClick={(e) => e.stopPropagation()}>
        {hero ? (
          // Una sola película: imagen grande con el título encima, como en las apps de cine de autor
          <div className="relative -mx-6 -mt-6 mb-4 aspect-[16/9] overflow-hidden sm:rounded-t-[2rem]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://image.tmdb.org/t/p/w1280${films[0].backdropPath}`} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/80" />
            <div className="absolute inset-x-5 bottom-4 text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] opacity-80">Esta noche toca</p>
              <p className="font-display text-3xl leading-tight sm:text-4xl">{films[0].title}</p>
            </div>
          </div>
        ) : (
          <p className="label">{films.length > 1 ? `Doble función · ${fmtRuntime(total)} en total` : "Esta noche toca…"}</p>
        )}
        <div className={`mt-2 grid gap-5 ${films.length > 1 ? "sm:grid-cols-2" : ""}`}>
          {films.map((m, i) => (
            <div key={m.id} className={`flex gap-4 ${films.length > 1 ? "flex-row sm:flex-col" : hero ? "flex-col" : "flex-col items-center text-center sm:flex-row sm:items-start sm:text-left"}`}>
              {!hero && (
                <div className={`shrink-0 ${films.length > 1 ? "w-24 sm:w-40" : "w-44 sm:w-56"}`}>
                  <Poster film={m} size="w342" eager />
                </div>
              )}
              <div>
                {films.length > 1 && <p className="text-xs text-accent">{i === 0 ? "Primero" : "Después"}</p>}
                {!hero && <h3 className="font-display text-2xl leading-tight sm:text-3xl">{m.title}</h3>}
                <p className={`text-sm text-muted ${hero ? "" : "mt-1"}`}>
                  {m.year} · {fmtRuntime(m.runtime)}
                  {m.voteAverage ? ` · ★ ${m.voteAverage.toFixed(1)}` : ""}
                </p>
                {m.directors.length > 0 && <p className="mt-2 text-sm">Dirección: {m.directors.map((d) => d.name).join(", ")}</p>}
                {m.cinematographers.length > 0 && (
                  <p className="text-sm text-muted">Fotografía: {m.cinematographers.map((d) => d.name).join(", ")}</p>
                )}
                <p className="mt-1 text-sm text-muted">{m.genres.join(" · ")}</p>
                <WhereToWatch filmId={m.id} compact={films.length > 1} left={hero} />
                {m.owners && <p className="mt-1 text-sm text-muted">La tienen: {m.owners.map((o) => "@" + o).join(", ")}</p>}
                <div className={`mt-3 flex flex-wrap gap-2 ${films.length > 1 || hero ? "" : "justify-center sm:justify-start"}`}>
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
        <div className="mt-4 flex justify-end gap-2">
          <button className="btn-ghost" onClick={onClose}>Cerrar</button>
          <button className="btn" onClick={onAgain}>🎲 Otra</button>
        </div>
      </div>
    </div>
  );
}

type Offer = { name: string; logo: string; kind: "flatrate" | "rent" | "buy"; url: string; mine: boolean };
const KIND_LABEL = { flatrate: "Incluida", rent: "Renta", buy: "Compra" } as const;

/** Plataformas donde ver la película en tu país, cada una con su enlace. */
function WhereToWatch({ filmId, compact, left = false }: { filmId: number; compact: boolean; left?: boolean }) {
  const [data, setData] = useState<{ link: string | null; offers: Offer[]; region: string } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    setData(null);
    setFailed(false);
    fetch(`/api/watch/${filmId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => alive && setData(d))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [filmId]);

  if (failed) return null;
  if (!data)
    return <p className="mt-2 text-sm text-muted">Buscando dónde verla…</p>;
  if (!data.offers.length)
    return <p className="mt-2 text-sm text-muted">No aparece en plataformas de tu país ({data.region}).</p>;
  const shown = compact ? data.offers.slice(0, 4) : data.offers.slice(0, 8);
  return (
    <div className="mt-3">
      <p className="label mb-1">Dónde verla</p>
      <div className={`flex flex-wrap gap-2 ${compact || left ? "" : "justify-center sm:justify-start"}`}>
        {shown.map((o) => (
          <a key={o.name} href={o.url} target="_blank" rel="noreferrer"
            title={`Abrir ${o.name}${o.mine ? " (la tienes)" : ""}`}
            className={`glass flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-xs transition hover:border-accent/50 ${o.mine ? "ring-2 ring-ok/70" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://image.tmdb.org/t/p/w92${o.logo}`} alt="" className="h-7 w-7 rounded-full" />
            <span className="text-left leading-tight">
              <span className="block font-semibold text-fg">{o.name} ↗</span>
              <span className="block text-[10px] text-muted">{o.mine ? "La tienes · " : ""}{KIND_LABEL[o.kind]}</span>
            </span>
          </a>
        ))}
      </div>
      {data.link && (
        <a href={data.link} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-muted underline">
          Todas las opciones con enlace directo (JustWatch) ↗
        </a>
      )}
    </div>
  );
}
