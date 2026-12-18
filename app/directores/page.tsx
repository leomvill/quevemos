import { requireUser } from "@/lib/auth";
import { getUserFilms, rankPeople } from "@/lib/films";
import PeopleGrid from "@/components/PeopleGrid";

export default async function Page() {
  const user = await requireUser();
  const ranked = rankPeople(await getUserFilms(user.id), "directors");
  return (
    <div>
      <h1 className="font-display text-3xl tracking-tight sm:text-4xl">Directores en tu watchlist</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Ordenados por cuántas películas suyas tienes pendientes. Entra a cada uno para ver su filmografía completa y lo
        que te falta.
      </p>
      <div className="mt-6">
        {ranked.length ? <PeopleGrid people={ranked} filterParam="director" /> : <p className="text-muted">Aún no hay datos.</p>}
      </div>
    </div>
  );
}
