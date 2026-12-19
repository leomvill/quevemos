import Link from "next/link";
import { IMG } from "@/lib/tmdb";
import { fmtRuntime } from "./Poster";
import type { FilmCard, Person } from "@/lib/films";

export default function PeopleGrid({
  people,
  filterParam,
}: {
  people: { person: Person; films: FilmCard[]; minutes: number }[];
  filterParam: "director" | "dp" | "actor" | "guion";
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {people.map(({ person, films, minutes }) => (
        <div key={person.id} className="card flex gap-4 p-3 transition hover:-translate-y-0.5">
          <Link href={`/persona/${person.id}`} className="h-24 w-16 shrink-0 overflow-hidden rounded-2xl bg-surface-2">
            {person.profile_path && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`${IMG}/w185${person.profile_path}`} alt={person.name} loading="lazy" className="h-full w-full object-cover" />
            )}
          </Link>
          <div className="min-w-0 flex-1">
            <Link href={`/persona/${person.id}`} className="font-display text-lg hover:text-accent">{person.name}</Link>
            <p className="text-xs text-muted">
              {films.length} {films.length === 1 ? "película" : "películas"} · {fmtRuntime(minutes)}
            </p>
            <p className="mt-1 line-clamp-2 text-xs text-muted/80">{films.map((f) => f.title).join(" · ")}</p>
            <Link href={`/?${filterParam}=${person.id}`} className="mt-1 inline-block text-xs text-accent">Filtrar mi watchlist →</Link>
          </div>
        </div>
      ))}
    </div>
  );
}
