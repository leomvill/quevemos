"use client";
import { useState } from "react";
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

/** Geografía cinematográfica: los países de tu watchlist, y al tocar uno, su cine. */
export default function CountryExplorer({ countries }: { countries: CountryData[] }) {
  const [code, setCode] = useState(countries[0]?.code);
  const [all, setAll] = useState(false);
  const c = countries.find((x) => x.code === code) ?? countries[0];
  const max = countries[0]?.count ?? 1;
  const shown = all ? countries : countries.slice(0, 12);
  return (
    <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <div className="card p-3">
        <ul className="space-y-0.5">
          {shown.map((x) => (
            <li key={x.code}>
              <button type="button" onClick={() => setCode(x.code)}
                className={`grid w-full grid-cols-[1.75rem_minmax(0,1fr)_2.5rem] items-center gap-2 rounded-xl px-2 py-1.5 text-left text-sm transition ${x.code === c.code ? "bg-accent/15 text-fg" : "text-muted hover:bg-surface-2 hover:text-fg"}`}>
                <span className="text-lg leading-none">{x.flag}</span>
                <span className="min-w-0">
                  <span className="block truncate font-medium">{x.name}</span>
                  <span className="mt-1 block h-1 rounded-full bg-accent/70" style={{ width: `${Math.max(4, (x.count / max) * 100)}%` }} />
                </span>
                <span className="text-right tabular-nums">{x.count}</span>
              </button>
            </li>
          ))}
        </ul>
        {countries.length > 12 && (
          <button type="button" onClick={() => setAll((v) => !v)} className="mt-2 w-full rounded-xl py-1.5 text-sm text-accent">
            {all ? "Ver menos" : `Ver los ${countries.length} países`}
          </button>
        )}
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
