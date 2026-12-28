"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Poster from "./Poster";

type Slim = { id: number; title: string; year: number | null; posterPath: string | null };
export type CountryData = {
  code: string;
  name: string;
  flag: string;
  count: number;
  pct: number;
  oldest: Slim | null;
  newest: Slim | null;
  directors: { id: number; name: string; count: number }[];
  genre: string | null;
  films: Slim[];
};

type World = { w: number; h: number; paths: Record<string, string> };

/** Geografía cinematográfica: un mapa donde los países con más películas se pintan más intensos; al tocar uno, su cine. */
export default function CountryExplorer({ countries }: { countries: CountryData[] }) {
  const [code, setCode] = useState(countries[0]?.code);
  const [world, setWorld] = useState<World | null>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    fetch("/world.json").then((r) => r.json()).then(setWorld).catch(() => setWorld(null));
  }, []);
  const c = countries.find((x) => x.code === code) ?? countries[0];
  const byCode = new Map(countries.map((x) => [x.code, x]));
  const max = countries[0]?.count ?? 1;
  // escala logarítmica: si no, Estados Unidos opacaría a todos los demás
  const level = (n: number) => Math.log(1 + n) / Math.log(1 + max);
  const fill = (n: number) => `color-mix(in srgb, var(--accent) ${Math.round(18 + 82 * level(n))}%, var(--surface-2))`;
  return (
    <div className="space-y-4">
      <div className="card overflow-hidden p-3 sm:p-4">
        <div className="overflow-auto rounded-2xl" style={{ scrollbarWidth: "none" }}>
          {world ? (
            <svg viewBox={`0 0 ${world.w} ${world.h}`} style={{ width: `${zoom * 100}%` }} className="block max-w-none transition-[width] duration-300" role="img" aria-label="Mapa de los países de tu watchlist">
              {Object.entries(world.paths).map(([k, d]) => {
                const x = byCode.get(k);
                const on = k === c?.code;
                return (
                  <path key={k} d={d} onClick={() => x && setCode(k)}
                    fill={x ? fill(x.count) : "var(--surface-2)"}
                    stroke={on ? "var(--fg)" : "var(--canvas)"} strokeWidth={on ? 1.6 : 0.5} strokeLinejoin="round"
                    className={x ? "cursor-pointer transition-[fill,opacity] hover:opacity-80" : ""}>
                    {x && <title>{`${x.name}: ${x.count} películas`}</title>}
                  </path>
                );
              })}
            </svg>
          ) : (
            <div className="aspect-[1000/438] animate-pulse rounded-2xl bg-surface-2" />
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
          <div className="flex items-center gap-2">
            <span>Menos</span>
            <span className="h-2 w-28 rounded-full" style={{ background: `linear-gradient(90deg, ${fill(0)}, ${fill(max)})` }} />
            <span>Más películas</span>
          </div>
          <div className="flex gap-1">
            {[1, 2, 3].map((z) => (
              <button key={z} type="button" onClick={() => setZoom(z)}
                className={`rounded-full px-2.5 py-1 font-semibold ${zoom === z ? "bg-accent text-accent-ink" : "bg-surface-2 text-muted"}`}>
                {z === 1 ? "Mundo" : `${z}×`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* atajo para países chicos, difíciles de tocar en el mapa */}
      <div className="chip-row">
        {countries.slice(0, 20).map((x) => (
          <button key={x.code} type="button" onClick={() => setCode(x.code)} data-on={x.code === c?.code} className="chip">
            {x.flag} {x.name} <span className="tabular-nums opacity-70">{x.count}</span>
          </button>
        ))}
      </div>

      {c && (
        <div key={c.code} className="spool-fade card p-5">
          <div className="flex items-center gap-3">
            <span className="text-5xl leading-none">{c.flag}</span>
            <div>
              <h3 className="font-display text-2xl leading-tight">{c.name}</h3>
              <p className="text-sm text-muted">{c.count} películas · {c.pct}% de tu watchlist</p>
            </div>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            {c.oldest && (
              <div>
                <dt className="label mb-1">La más antigua</dt>
                <dd><Link href={`/pelicula/${c.oldest.id}`} className="hover:text-accent">{c.oldest.title}</Link> <span className="text-muted">({c.oldest.year})</span></dd>
              </div>
            )}
            {c.newest && c.newest.id !== c.oldest?.id && (
              <div>
                <dt className="label mb-1">La más reciente</dt>
                <dd><Link href={`/pelicula/${c.newest.id}`} className="hover:text-accent">{c.newest.title}</Link> <span className="text-muted">({c.newest.year})</span></dd>
              </div>
            )}
            {c.genre && (
              <div>
                <dt className="label mb-1">Género que domina</dt>
                <dd>{c.genre}</dd>
              </div>
            )}
            {c.directors.length > 0 && (
              <div>
                <dt className="label mb-1">Directores</dt>
                <dd className="space-y-0.5">
                  {c.directors.map((d) => (
                    <Link key={d.id} href={`/persona/${d.id}`} className="block truncate hover:text-accent">
                      {d.name} <span className="text-muted">· {d.count}</span>
                    </Link>
                  ))}
                </dd>
              </div>
            )}
          </dl>
          <div className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-6">
            {c.films.map((f) => (
              <Poster key={f.id} film={f} href={`/pelicula/${f.id}`} size="w185" />
            ))}
          </div>
          {c.count > c.films.length && <p className="mt-2 text-xs text-muted">Y {c.count - c.films.length} más.</p>}
        </div>
      )}
    </div>
  );
}
