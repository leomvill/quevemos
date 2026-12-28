import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getWatchProviders, IMG } from "@/lib/tmdb";
import { moodById } from "@/lib/moods";
import Poster, { fmtRuntime } from "@/components/Poster";
import type { Person, Service } from "@/lib/films";
import type { Award } from "@/lib/awards";
import { awardEmoji } from "@/lib/awardFamilies";

export default async function FilmPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const film = await prisma.film.findUnique({ where: { id: Number((await params).id) || 0 } });
  if (!film) notFound();
  const providers = film.tmdbId ? await getWatchProviders(film.tmdbId, user.region) : null;
  const myServices = ((user.services as Service[]) ?? []).map((x) => x.name);
  const awards = ((film.awards as Award[]) ?? []).slice().sort((x, y) => Number(y.won) - Number(x.won));
  const people = (j: unknown) => (j as Person[]) ?? [];
  const crew: [string, Person[]][] = [
    ["Dirección", people(film.directors)],
    ["Dirección de fotografía", people(film.cinematographers)],
    ["Guion", people(film.writers)],
    ["Música", people(film.composers)],
    ["Montaje", people(film.editors)],
  ];
  return (
    <div>
      {film.backdropPath && (
        // Imagen grande de la película detrás de la ficha, que se funde con el fondo del tema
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
          <h1 className="font-display text-4xl leading-tight tracking-tight sm:text-5xl">{film.title}</h1>
          {film.originalTitle && film.originalTitle !== film.title && <p className="text-muted">{film.originalTitle}</p>}
          <p className="mt-2 text-muted">
            {film.year} · {fmtRuntime(film.runtime)}
            {film.voteAverage ? ` · ★ ${film.voteAverage.toFixed(1)} TMDB` : ""}
          </p>
          {film.tagline && <p className="mt-4 font-display text-xl text-accent">“{film.tagline}”</p>}
          {film.overview && <p className="mt-4 max-w-3xl leading-relaxed">{film.overview}</p>}
          <div className="mt-4 chip-row">
            {film.moods.map((m) => (
              <Link key={m} href={`/?mood=${m}`} className="chip">{moodById[m]?.emoji} {moodById[m]?.label}</Link>
            ))}
            {film.genres.map((g) => (
              <Link key={g} href={`/?genero=${encodeURIComponent(g)}`} className="chip">{g}</Link>
            ))}
          </div>
          <dl className="mt-8 grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {crew.filter(([, p]) => p.length).map(([role, p]) => (
              <div key={role}>
                <dt className="label">{role}</dt>
                <dd className="flex flex-wrap gap-x-3">
                  {p.map((x) => (
                    <Link key={x.id} href={`/persona/${x.id}`} className="hover:text-accent">{x.name}</Link>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
          {people(film.cast).length > 0 && (
            <div className="mt-6">
              <p className="label">Reparto</p>
              <p className="text-sm text-muted">
                {people(film.cast).map((c, i) => (
                  <span key={c.id}>{i > 0 && " · "}<Link href={`/persona/${c.id}`} className="hover:text-fg">{c.name}</Link></span>
                ))}
              </p>
            </div>
          )}
          <div className="card mt-8 p-4">
            <p className="label">Dónde verla ({user.region})</p>
            {providers && (providers.flatrate || providers.rent || providers.buy) ? (
              <div className="space-y-2 text-sm">
                {(["flatrate", "rent", "buy"] as const).map((k) =>
                  providers[k]?.length ? (
                    <div key={k} className="flex flex-wrap items-center gap-2">
                      <span className="w-24 text-muted">{{ flatrate: "Suscripción", rent: "Alquiler", buy: "Compra" }[k]}</span>
                      {providers[k]!.map((p) => {
                        const mine = myServices.includes(p.provider_name);
                        return (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img key={p.provider_name} title={mine ? `${p.provider_name} · la tienes` : p.provider_name} alt={p.provider_name}
                            src={`${IMG}/w92${p.logo_path}`}
                            className={`h-9 w-9 rounded-xl shadow ${mine ? "ring-2 ring-ok ring-offset-2 ring-offset-[var(--canvas)]" : myServices.length ? "opacity-50" : ""}`} />
                        );
                      })}
                    </div>
                  ) : null,
                )}
                <a href={providers.link} target="_blank" rel="noreferrer" className="text-xs text-muted underline">Ver detalles en JustWatch/TMDB ↗</a>
              </div>
            ) : (
              <p className="text-sm text-muted">Sin datos de plataformas para tu país. Cámbialo en tu perfil.</p>
            )}
          </div>
          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            {film.lbSlug && <a className="btn-ghost" target="_blank" rel="noreferrer" href={`https://letterboxd.com/film/${film.lbSlug}/`}>Letterboxd ↗</a>}
            {film.tmdbId && <a className="btn-ghost" target="_blank" rel="noreferrer" href={`https://www.themoviedb.org/movie/${film.tmdbId}`}>TMDB ↗</a>}
          </div>
          {awards.length > 0 && (
            <div className="card mt-6 p-4">
              <p className="label">Premios y nominaciones</p>
              <ul className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                {awards.map((a) => (
                  <li key={a.family + a.label} className={a.won ? "font-semibold" : "text-muted"}>
                    {awardEmoji[a.family]} {a.family}: {a.label} {a.won ? "· ganó" : "· nominada"}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {film.enrichError && <p className="mt-4 text-sm text-danger">Datos incompletos: {film.enrichError}</p>}
        </div>
      </div>
    </div>
  );
}
