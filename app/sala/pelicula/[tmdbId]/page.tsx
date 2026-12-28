import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getMovieMeta, IMG } from "@/lib/tmdb";
import { watchOffers } from "@/lib/watchOffers";
import Poster, { fmtRuntime } from "@/components/Poster";

/** Ficha de una película que todavía no está en tu watchlist (viene de Descubrir), con datos de TMDB. */
export default async function Page({ params }: { params: Promise<{ tmdbId: string }> }) {
  const user = await requireUser();
  const tmdbId = Number((await params).tmdbId);
  if (!Number.isInteger(tmdbId) || tmdbId <= 0) notFound();
  const inDb = await prisma.film.findUnique({ where: { tmdbId }, select: { id: true } });
  if (inDb) redirect(`/pelicula/${inDb.id}`);
  const film = await getMovieMeta(tmdbId).catch(() => null);
  if (!film) notFound();
  const watch = await watchOffers(film, user);
  const regionName = new Intl.DisplayNames(["es"], { type: "region" });
  const crew: [string, typeof film.directors][] = [
    ["Dirección", film.directors],
    ["Dirección de fotografía", film.cinematographers],
    ["Guion", film.writers],
    ["Música", film.composers],
  ];
  return (
    <div>
      {film.backdropPath && (
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[26rem] overflow-hidden sm:h-[34rem]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${IMG}/w1280${film.backdropPath}`} alt="" className="h-full w-full object-cover opacity-80" />
          <div className="absolute inset-0 bg-gradient-to-b from-canvas/40 via-canvas/20 to-canvas" />
        </div>
      )}
      <div className={`relative grid grid-cols-1 gap-8 md:grid-cols-[260px_minmax(0,1fr)] md:pt-28 ${film.backdropPath ? "pt-40" : "pt-6"}`}>
        <div className="mx-auto w-40 sm:w-56 md:w-auto">
          <Poster film={film} size="w500" />
        </div>
        <div>
          <p className="label">No está en tu watchlist</p>
          <h1 className="font-display text-4xl leading-tight tracking-tight sm:text-5xl">{film.title}</h1>
          {film.originalTitle && film.originalTitle !== film.title && <p className="text-muted">{film.originalTitle}</p>}
          <p className="mt-2 text-muted">
            {[film.year, fmtRuntime(film.runtime), film.voteAverage ? `★ ${film.voteAverage.toFixed(1)} TMDB` : null, film.countries.map((c) => regionName.of(c)).join(", ")]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {film.tagline && <p className="mt-4 font-display text-xl text-accent">“{film.tagline}”</p>}
          {film.overview && <p className="mt-4 max-w-3xl leading-relaxed">{film.overview}</p>}
          <div className="mt-4 chip-row">
            {film.genres.map((g) => <span key={g} className="chip">{g}</span>)}
          </div>
          <dl className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {crew.filter(([, p]) => p.length).map(([role, p]) => (
              <div key={role}>
                <dt className="label">{role}</dt>
                <dd className="flex flex-wrap gap-x-3">
                  {p.map((x) => <Link key={x.id} href={`/persona/${x.id}`} className="hover:text-accent">{x.name}</Link>)}
                </dd>
              </div>
            ))}
          </dl>
          <div className="card mt-6 p-4">
            <p className="label">Dónde verla ({user.region})</p>
            {watch.offers.length ? (
              <div className="flex flex-wrap gap-2">
                {watch.offers.map((o) => (
                  <a key={o.name} href={o.url} target="_blank" rel="noreferrer"
                    className={`flex items-center gap-2 rounded-full bg-surface-2 py-1 pl-1 pr-3 text-xs ring-1 ring-line ${o.mine ? "ring-2 ring-ok/70" : ""}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`${IMG}/w92${o.logo}`} alt="" className="h-7 w-7 rounded-full" />
                    <span className="font-semibold">{o.name} ↗</span>
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">Sin datos de plataformas para tu país.</p>
            )}
          </div>
          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            <a className="btn" target="_blank" rel="noreferrer" href={`https://letterboxd.com/tmdb/${film.tmdbId}/`}>Añadir en Letterboxd ↗</a>
            <a className="btn-ghost" target="_blank" rel="noreferrer" href={`https://www.themoviedb.org/movie/${film.tmdbId}`}>TMDB ↗</a>
          </div>
        </div>
      </div>
    </div>
  );
}
