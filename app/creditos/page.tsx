import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getUserFilms, rankPeople, type FilmCard, type Role } from "@/lib/films";
import { AWARD_FAMILIES } from "@/lib/awardFamilies";
import PeopleGrid from "@/components/PeopleGrid";
import Masters from "@/components/Masters";
import Poster from "@/components/Poster";

const TABS: { id: string; label: string; role?: Role; param?: "director" | "dp" | "actor" | "guion"; intro: string }[] = [
  { id: "direccion", label: "Dirección", role: "directors", param: "director", intro: "Directores y directoras con más películas pendientes en tu watchlist." },
  { id: "fotografia", label: "Fotografía", role: "cinematographers", param: "dp", intro: "Quienes deciden la luz, el encuadre y el movimiento de cámara." },
  { id: "reparto", label: "Reparto", role: "cast", param: "actor", intro: "Las caras que más se repiten entre tus pendientes." },
  { id: "guion", label: "Guion", role: "writers", param: "guion", intro: "Guionistas y autores de las historias que tienes pendientes." },
  { id: "nominaciones", label: "Nominaciones", intro: "Premios y nominaciones de tu watchlist en los grandes festivales y academias (datos de Wikidata)." },
];

export default async function Page({ searchParams }: { searchParams: Promise<{ rol?: string }> }) {
  const user = await requireUser();
  const { rol } = await searchParams;
  const tab = TABS.find((t) => t.id === rol) ?? TABS[0];
  const films = await getUserFilms(user);

  return (
    <div>
      <h1 className="font-display text-3xl tracking-tight sm:text-4xl">Créditos</h1>
      <p className="mt-2 max-w-2xl text-muted">{tab.intro}</p>

      {/* selector de rol */}
      <nav className="glass mt-6 inline-flex max-w-full gap-1 overflow-x-auto rounded-full p-1" style={{ scrollbarWidth: "none" }}>
        {TABS.map((t) => (
          <Link key={t.id} href={`/creditos?rol=${t.id}`} scroll={false}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
              t.id === tab.id
                ? "bg-gradient-to-r from-[#1f78b4] via-[#0d5b8c] to-[#76578b] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.4)]"
                : "text-muted hover:text-fg"
            }`}>
            {t.label}
          </Link>
        ))}
      </nav>

      <div className="mt-8">
        {tab.role ? (
          <People films={films} role={tab.role} param={tab.param!} withMasters={tab.id === "fotografia"} />
        ) : (
          <Awards films={films} />
        )}
      </div>
    </div>
  );
}

async function People({ films, role, param, withMasters }: { films: FilmCard[]; role: Role; param: "director" | "dp" | "actor" | "guion"; withMasters: boolean }) {
  const ranked = rankPeople(films, role);
  const shown = role === "cast" ? ranked.filter((r) => r.films.length > 1).slice(0, 90) : ranked.slice(0, 120);
  return (
    <>
      {shown.length ? <PeopleGrid people={shown} filterParam={param} /> : <p className="text-muted">Aún no hay datos.</p>}
      {withMasters && <Masters inList={new Map(ranked.map((r) => [r.person.id, r.films.length]))} />}
    </>
  );
}

function Awards({ films }: { films: FilmCard[] }) {
  const withAwards = films.filter((f) => f.awards.length);
  if (!withAwards.length)
    return (
      <div className="card p-6 text-muted">
        Todavía no hay premios cargados. Se buscan en segundo plano mientras usas la web (puede tardar unos minutos la
        primera vez); vuelve a esta pestaña en un rato.
      </div>
    );
  const families = AWARD_FAMILIES.map((fam) => {
    const list = withAwards
      .map((f) => ({ film: f, awards: f.awards.filter((a) => a.family === fam.family) }))
      .filter((x) => x.awards.length)
      .sort((a, b) => b.awards.filter((x) => x.won).length - a.awards.filter((x) => x.won).length || b.awards.length - a.awards.length);
    return { ...fam, list, wins: list.filter((x) => x.awards.some((a) => a.won)).length };
  }).filter((f) => f.list.length);

  return (
    <div className="space-y-12">
      <div className="chip-row">
        {families.map((f) => (
          <a key={f.family} href={`#${encodeURIComponent(f.family)}`} className="chip">
            {f.emoji} {f.family} <span className="opacity-60">{f.list.length}</span>
          </a>
        ))}
      </div>
      {families.map((fam) => (
        <section key={fam.family} id={encodeURIComponent(fam.family)} className="scroll-mt-28">
          <div className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h2 className="font-display text-2xl">{fam.emoji} {fam.family}</h2>
            <p className="text-sm text-muted">
              {fam.list.length} {fam.list.length === 1 ? "película" : "películas"} · {fam.wins} con premio
            </p>
            <Link href={`/?premio=${encodeURIComponent(fam.family)}`} className="text-sm text-accent">Filtrar mi watchlist →</Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {fam.list.slice(0, 30).map(({ film, awards }) => (
              <div key={film.id} className="card flex gap-3 p-3">
                <div className="w-16 shrink-0"><Poster film={film} href={`/pelicula/${film.id}`} size="w185" /></div>
                <div className="min-w-0">
                  <Link href={`/pelicula/${film.id}`} className="font-display leading-tight hover:text-accent">{film.title}</Link>
                  <p className="text-xs text-muted">{film.year}</p>
                  <ul className="mt-1.5 space-y-0.5 text-xs">
                    {awards.sort((a, b) => Number(b.won) - Number(a.won)).slice(0, 5).map((a) => (
                      <li key={a.label} className={a.won ? "font-semibold text-fg" : "text-muted"}>
                        {a.won ? "🏆 Ganó" : "· Nominada"}: {a.label}
                      </li>
                    ))}
                    {awards.length > 5 && <li className="text-muted">y {awards.length - 5} más</li>}
                  </ul>
                </div>
              </div>
            ))}
          </div>
          {fam.list.length > 30 && (
            <Link href={`/?premio=${encodeURIComponent(fam.family)}`} className="mt-3 inline-block text-sm text-accent">
              Ver las {fam.list.length} en mi watchlist →
            </Link>
          )}
        </section>
      ))}
    </div>
  );
}
