import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getUserFilms } from "@/lib/films";
import { getPerson, getPersonEnglishBio, IMG, tmdbConfigured } from "@/lib/tmdb";
import Poster from "@/components/Poster";

const ROLE: Record<string, string> = {
  Directing: "Dirección",
  Camera: "Fotografía",
  Acting: "Actuación",
  Writing: "Guion",
  Sound: "Música",
  Editing: "Montaje",
  Production: "Producción",
};

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  if (!id || !tmdbConfigured()) notFound();
  const [person, films] = await Promise.all([getPerson(id).catch(() => null), getUserFilms(user)]);
  if (!person) notFound();
  const bio = person.biography || (await getPersonEnglishBio(id).catch(() => ""));

  const mineByTmdb = new Map(films.filter((f) => f.tmdbId).map((f) => [f.tmdbId!, f]));
  const asDirector = films.filter((f) => f.directors.some((d) => d.id === id));
  const asDp = films.filter((f) => f.cinematographers.some((d) => d.id === id));
  const asActor = films.filter((f) => f.cast.some((d) => d.id === id));
  const asWriter = films.filter((f) => f.writers.some((d) => d.id === id));
  const inWatchlist = films.filter(
    (f) => asDirector.includes(f) || asDp.includes(f) || (f.tmdbId && isCredited(person, f.tmdbId)),
  );

  const crew: any[] = person.movie_credits?.crew ?? [];
  const section = (jobs: string[]) => {
    const seen = new Set<number>();
    return crew
      .filter((c) => jobs.includes(c.job) && !seen.has(c.id) && seen.add(c.id))
      .sort((a, b) => (b.release_date || "0").localeCompare(a.release_date || "0"));
  };
  const directed = section(["Director"]);
  const shot = section(["Director of Photography", "Cinematography"]);
  const wrote = section(["Screenplay", "Writer", "Novel"]);
  const acted = (person.movie_credits?.cast ?? [])
    .sort((a: any, b: any) => (b.popularity ?? 0) - (a.popularity ?? 0))
    .slice(0, 24);

  return (
    <div>
      <div className="grid grid-cols-1 gap-8 md:grid-cols-[220px_minmax(0,1fr)]">
        <div className="mx-auto aspect-[2/3] w-40 overflow-hidden rounded-3xl border border-line bg-surface-2 shadow-xl sm:w-52 md:w-auto">
          {person.profile_path && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`${IMG}/h632${person.profile_path}`} alt={person.name} className="h-full w-full object-cover" />
          )}
        </div>
        <div>
          <p className="label">{ROLE[person.known_for_department] ?? person.known_for_department}</p>
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{person.name}</h1>
          <p className="mt-1 text-muted">
            {person.birthday?.slice(0, 4)}
            {person.deathday ? `–${person.deathday.slice(0, 4)}` : ""}
            {person.place_of_birth ? ` · ${person.place_of_birth}` : ""}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {asDirector.length > 0 && <Link className="btn py-1.5 text-sm" href={`/?director=${id}`}>Ver sus {asDirector.length} películas de mi watchlist</Link>}
            {asDp.length > 0 && <Link className="btn py-1.5 text-sm" href={`/?dp=${id}`}>Ver las {asDp.length} que fotografió en mi watchlist</Link>}
            {asActor.length > 0 && <Link className="btn py-1.5 text-sm" href={`/?actor=${id}`}>Ver sus {asActor.length} actuaciones en mi watchlist</Link>}
            {asWriter.length > 0 && <Link className="btn py-1.5 text-sm" href={`/?guion=${id}`}>Ver los {asWriter.length} guiones en mi watchlist</Link>}
            <a className="btn-ghost py-1.5 text-sm" target="_blank" rel="noreferrer" href={`https://www.themoviedb.org/person/${id}`}>TMDB ↗</a>
          </div>
          {bio && <p className="mt-6 max-w-3xl whitespace-pre-line leading-relaxed text-fg/90">{bio}</p>}
        </div>
      </div>

      {inWatchlist.length > 0 && (
        <Section title={`En tu watchlist (${inWatchlist.length})`}>
          {inWatchlist.map((f) => (
            <Poster key={f.id} film={f} href={`/pelicula/${f.id}`} size="w185" />
          ))}
        </Section>
      )}
      {shot.length > 0 && <Filmography title="Como director/a de fotografía" credits={shot} mine={mineByTmdb} />}
      {directed.length > 0 && <Filmography title="Como director/a" credits={directed} mine={mineByTmdb} />}
      {wrote.length > 0 && person.known_for_department === "Writing" && (
        <Filmography title="Como guionista" credits={wrote} mine={mineByTmdb} />
      )}
      {acted.length > 0 && person.known_for_department === "Acting" && (
        <Filmography title="Como intérprete (más conocidas)" credits={acted} mine={mineByTmdb} />
      )}
    </div>
  );
}

function isCredited(person: any, tmdbId: number) {
  const c = person.movie_credits;
  return Boolean(c?.cast?.some((x: any) => x.id === tmdbId) || c?.crew?.some((x: any) => x.id === tmdbId));
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="mb-4 font-display text-2xl">{title}</h2>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-4 md:grid-cols-6 lg:grid-cols-8">{children}</div>
    </section>
  );
}

function Filmography({ title, credits, mine }: { title: string; credits: any[]; mine: Map<number, { id: number }> }) {
  return (
    <Section title={title}>
      {credits.map((c) => {
        const m = mine.get(c.id);
        const film = { title: c.title, year: c.release_date ? Number(c.release_date.slice(0, 4)) : null, posterPath: c.poster_path };
        return (
          <div key={c.id + (c.job ?? "")} className={m ? "" : "opacity-60 hover:opacity-100"}>
            {m ? (
              <Poster film={film} href={`/pelicula/${m.id}`} size="w185" className="ring-2 ring-accent" />
            ) : (
              <a href={`https://www.themoviedb.org/movie/${c.id}`} target="_blank" rel="noreferrer">
                <Poster film={film} size="w185" />
              </a>
            )}
            <div className="mt-1 truncate text-xs text-muted" title={c.title}>
              {m && <span className="text-accent">● </span>}
              {c.title} {film.year ? `(${film.year})` : ""}
            </div>
          </div>
        );
      })}
    </Section>
  );
}
