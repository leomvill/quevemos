import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getWatchProviders, IMG } from "@/lib/tmdb";
import { moodById } from "@/lib/moods";
import Poster, { fmtRuntime } from "@/components/Poster";
import type { Person } from "@/lib/films";

export default async function FilmPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const film = await prisma.film.findUnique({ where: { id: Number((await params).id) || 0 } });
  if (!film) notFound();
  const providers = film.tmdbId ? await getWatchProviders(film.tmdbId, user.region) : null;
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
        <div className="-mx-4 -mt-6 mb-[-8rem] h-80 overflow-hidden sm:-mx-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${IMG}/w1280${film.backdropPath}`} alt="" className="h-full w-full object-cover opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        </div>
      )}
      <div className="relative grid gap-8 md:grid-cols-[260px_1fr]">
        <Poster film={film} size="w500" />
        <div>
          <h1 className="font-serif text-5xl leading-tight tracking-tight">{film.title}</h1>
          {film.originalTitle && film.originalTitle !== film.title && <p className="text-muted italic">{film.originalTitle}</p>}
          <p className="mt-2 text-muted">
            {film.year} · {fmtRuntime(film.runtime)}
            {film.voteAverage ? ` · ★ ${film.voteAverage.toFixed(1)} TMDB` : ""}
          </p>
          {film.tagline && <p className="mt-4 font-serif text-xl italic text-amber">“{film.tagline}”</p>}
          {film.overview && <p className="mt-4 max-w-3xl leading-relaxed">{film.overview}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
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
                    <Link key={x.id} href={`/persona/${x.id}`} className="hover:text-amber">{x.name}</Link>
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
                  <span key={c.id}>{i > 0 && " · "}<Link href={`/persona/${c.id}`} className="hover:text-paper">{c.name}</Link></span>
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
                      {providers[k]!.map((p) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={p.provider_name} title={p.provider_name} alt={p.provider_name} src={`${IMG}/w92${p.logo_path}`} className="h-8 w-8 rounded-md" />
                      ))}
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
          {film.enrichError && <p className="mt-4 text-sm text-rose">Datos incompletos: {film.enrichError}</p>}
        </div>
      </div>
    </div>
  );
}
