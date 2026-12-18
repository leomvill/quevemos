import { requireUser } from "@/lib/auth";
import { getUserFilms } from "@/lib/films";
import Roulette from "@/components/Roulette";

export default async function Page() {
  const user = await requireUser();
  const films = await getUserFilms(user.id);
  return (
    <div>
      <h1 className="mb-2 font-display text-3xl tracking-tight sm:text-4xl">La ruleta</h1>
      <p className="mb-6 text-muted">Cuando no quieres decidir. Elige un modo y deja que el azar trabaje.</p>
      <Roulette films={films} />
    </div>
  );
}
