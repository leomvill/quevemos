"use client";
import { useState } from "react";
import Link from "next/link";
import Logo from "./Logo";
import { fmtRuntime } from "./Poster";

type Mode = { id: string; label: string; emoji: string; blurb: string };
type Offer = { name: string; logo: string; kind: "flatrate" | "rent" | "buy"; url: string; mine: boolean };
type Film = {
  tmdbId: number; title: string; originalTitle: string | null; year: number | null; runtime: number | null;
  posterPath: string | null; backdropPath: string | null; overview: string | null; voteAverage: number | null;
  genres: string[]; directors: string[]; countries: string[]; reason: string; filmId: number | null;
};
type Result = { film: Film; watch: { link: string | null; offers: Offer[]; region: string } };
const KIND = { flatrate: "Incluida", rent: "Renta", buy: "Compra" } as const;
const IMG = "https://image.tmdb.org/t/p";

/** Descubrir: cuatro maneras de encontrar películas que todavía no están en tu watchlist. */
export default function Discover({ modes }: { modes: readonly Mode[] }) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [seen, setSeen] = useState<number[]>([]);

  async function run(m: Mode) {
    setMode(m);
    setBusy(true);
    setError(null);
    const t0 = Date.now();
    try {
      const r = await fetch(`/api/descubrir?modo=${m.id}&excluir=${seen.join(",")}`);
      const d = await r.json();
      // deja correr la animación un momento aunque la respuesta llegue rápido
      await new Promise((ok) => setTimeout(ok, Math.max(0, 900 - (Date.now() - t0))));
      if (!r.ok) throw new Error(d.error || "No pude buscar ahora.");
      setRes(d);
      setSeen((s) => [...s, d.film.tmdbId].slice(-200));
    } catch (e: any) {
      setRes(null);
      setError(String(e.message ?? e));
    } finally {
      setBusy(false);
    }
  }

  const f = res?.film;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {modes.map((m) => (
          <button key={m.id} type="button" onClick={() => run(m)} disabled={busy}
            className={`card flex flex-col items-start gap-1 p-4 text-left transition active:scale-[0.97] disabled:opacity-60 ${mode?.id === m.id ? "ring-2 ring-[var(--accent)]" : ""}`}>
            <span className="text-2xl">{m.emoji}</span>
            <span className="font-display text-lg leading-tight">{m.label}</span>
            <span className="text-xs text-muted">{m.blurb}</span>
          </button>
        ))}
      </div>

      {busy && (
        <div role="status" className="spool-fade flex flex-col items-center gap-3 py-12">
          <Logo size={72} shine className="spool-spin" />
          <p className="text-sm text-muted">Buscando en la cinemateca…</p>
        </div>
      )}

      {!busy && error && <p className="card p-5 text-sm text-muted">{error}</p>}

      {!busy && f && res && (
        <article className="spool-sheet-in card overflow-hidden">
          <div className="relative aspect-[16/9] max-h-[26rem] w-full overflow-hidden bg-surface-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {f.backdropPath || f.posterPath ? <img src={`${IMG}/w1280${f.backdropPath ?? f.posterPath}`} alt="" className="h-full w-full object-cover" /> : null}
            <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/80" />
            <div className="absolute inset-x-5 bottom-4 text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] opacity-80">{mode?.emoji} {mode?.label}</p>
              <h3 className="font-display text-3xl leading-tight sm:text-4xl">{f.title}</h3>
            </div>
          </div>
          <div className="space-y-3 p-5">
            <p className="text-sm text-muted">
              {[f.year, fmtRuntime(f.runtime), f.voteAverage ? `★ ${f.voteAverage.toFixed(1)}` : null, f.genres.slice(0, 3).join(" · ")].filter(Boolean).join(" · ")}
            </p>
            {f.directors.length > 0 && <p className="text-sm">Dirección: {f.directors.join(", ")}</p>}
            <p className="text-sm font-medium text-accent">{f.reason}</p>
            {f.overview && <p className="line-clamp-4 text-sm leading-relaxed text-muted">{f.overview}</p>}

            <div>
              <p className="label mb-1">Dónde verla</p>
              {res.watch.offers.length ? (
                <div className="flex flex-wrap gap-2">
                  {res.watch.offers.slice(0, 8).map((o) => (
                    <a key={o.name} href={o.url} target="_blank" rel="noreferrer"
                      className={`flex items-center gap-2 rounded-full bg-surface-2 py-1 pl-1 pr-3 text-xs ring-1 ring-line ${o.mine ? "ring-2 ring-ok/70" : ""}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`${IMG}/w92${o.logo}`} alt="" className="h-7 w-7 rounded-full" />
                      <span className="leading-tight">
                        <span className="block font-semibold">{o.name} ↗</span>
                        <span className="block text-[10px] text-muted">{o.mine ? "La tienes · " : ""}{KIND[o.kind]}</span>
                      </span>
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted">No aparece en plataformas de tu país ({res.watch.region}).</p>
              )}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <a href={`https://letterboxd.com/tmdb/${f.tmdbId}/`} target="_blank" rel="noreferrer" className="btn py-2 text-sm">
                Añadir en Letterboxd ↗
              </a>
              <button type="button" onClick={() => mode && run(mode)} className="btn-ghost py-2 text-sm">🎲 Otra película</button>
              <Link href={f.filmId ? `/pelicula/${f.filmId}` : `/sala/pelicula/${f.tmdbId}`} className="btn-ghost py-2 text-sm">Ver ficha</Link>
            </div>
            <p className="text-xs text-muted">
              Letterboxd no deja que otras apps agreguen películas por ti: el botón abre la película allá y tú tocas «Watchlist».
            </p>
          </div>
        </article>
      )}

      {!busy && !f && !error && (
        <p className="text-sm text-muted">Elige un modo y Spool te sugiere una película que todavía no está en tu watchlist.</p>
      )}
    </div>
  );
}
