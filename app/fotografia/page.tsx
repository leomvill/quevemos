import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getUserFilms, rankPeople } from "@/lib/films";
import { findPersonByName, IMG, tmdbConfigured } from "@/lib/tmdb";
import { MASTERS } from "@/lib/cinematographers";
import PeopleGrid from "@/components/PeopleGrid";

export default async function Page() {
  const user = await requireUser();
  const films = await getUserFilms(user.id);
  const ranked = rankPeople(films, "cinematographers");
  const resolved = tmdbConfigured()
    ? await Promise.all(MASTERS.map(async (m) => ({ ...m, tmdb: await findPersonByName(m.name).catch(() => null) })))
    : MASTERS.map((m) => ({ ...m, tmdb: null }));
  const inList = new Map(ranked.map((r) => [r.person.id, r.films.length]));

  return (
    <div>
      <h1 className="font-display text-3xl tracking-tight sm:text-4xl">Dirección de fotografía</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Quienes deciden la luz, el encuadre y el movimiento de cámara. Descubre quién fotografió las películas de tu
        watchlist y conoce a algunos maestros del oficio.
      </p>

      <h2 className="mt-10 mb-4 font-display text-2xl">En tu watchlist</h2>
      {ranked.length ? <PeopleGrid people={ranked.slice(0, 60)} filterParam="dp" /> : <p className="text-muted">Aún no hay datos.</p>}

      <h2 className="mt-14 mb-1 font-display text-2xl">Maestros para conocer</h2>
      <p className="mb-5 text-sm text-muted">Una puerta de entrada. Haz clic para ver su filmografía y qué tienes ya en tu lista.</p>
      <div className="grid gap-4 md:grid-cols-2">
        {resolved.map((m) => {
          const n = m.tmdb ? inList.get(m.tmdb.id) : undefined;
          const body = (
            <div className="card flex h-full gap-4 p-4 transition hover:-translate-y-0.5">
              <div className="h-28 w-20 shrink-0 overflow-hidden rounded-2xl bg-surface-2">
                {m.tmdb?.profile_path && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`${IMG}/w185${m.tmdb.profile_path}`} alt={m.name} loading="lazy" className="h-full w-full object-cover" />
                )}
              </div>
              <div>
                <h3 className="font-display text-xl">{m.name}</h3>
                <p className="text-xs text-muted">{m.country}{n ? <span className="text-accent"> · {n} en tu watchlist</span> : null}</p>
                <p className="mt-2 text-sm text-fg/85">{m.note}</p>
                <p className="mt-2 text-xs text-muted">Para empezar: {m.essentials.join(" · ")}</p>
              </div>
            </div>
          );
          return m.tmdb ? <Link key={m.name} href={`/persona/${m.tmdb.id}`}>{body}</Link> : <div key={m.name}>{body}</div>;
        })}
      </div>
    </div>
  );
}
