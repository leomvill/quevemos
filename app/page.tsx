import Logo from "@/components/Logo";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getUserFilms } from "@/lib/films";
import { filtersFromParams } from "@/lib/filters";
import Explorer from "@/components/Explorer";
import { MOODS } from "@/lib/moods";

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await getCurrentUser();
  if (!user) return <Landing />;
  const films = await getUserFilms(user);
  return (
    <>
      <h1 className="mb-5 font-display text-3xl tracking-tight sm:text-4xl">
        ¿Qué vemos hoy{user.name ? `, ${user.name.split(" ")[0]}` : ""}?
      </h1>
      <Explorer films={films} initial={filtersFromParams(await searchParams)} hasServices={(user.services as unknown[]).length > 0}
        serviceLogos={Object.fromEntries(((user.services as { name: string; logo: string }[]) ?? []).map((x) => [x.name, x.logo]))} />
    </>
  );
}

function Landing() {
  return (
    <div className="mx-auto max-w-4xl py-12">
      <Logo size={120} shine className="mb-6" />
      <p className="label">Spool · para tu watchlist de Letterboxd</p>
      <h1 className="mt-2 font-display text-4xl leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
        Tienes 400 películas pendientes y <span className="bg-gradient-to-r from-accent via-soft to-accent-2 bg-clip-text text-transparent">una hora y media</span>.
      </h1>
      <p className="mt-6 max-w-2xl text-lg text-muted">
        Conecta tu usuario de Letterboxd y filtra tu watchlist por lo que dura, el ánimo, el género, la década, quién la
        dirigió o quién la fotografió. Se sincroniza sola cada vez que entras.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/registro" className="btn px-6 py-3 text-lg">Crear cuenta gratis</Link>
        <Link href="/login" className="btn-ghost px-6 py-3 text-lg">Ya tengo cuenta</Link>
      </div>
      <div className="mt-16 grid gap-4 sm:grid-cols-3">
        {[
          ["⏱️ Por tiempo", "Dile cuánto tienes y te muestra solo lo que cabe. O arma una doble función."],
          ["🌀 Por ánimo", "Enigmática, para reír, contemplativa, para llorar… calculado a partir de géneros y temas."],
          ["🎞️ Por oficio", "Filtra por directores y descubre a los directores de fotografía detrás de tus películas."],
        ].map(([t, d]) => (
          <div key={t} className="card p-6">
            <h3 className="font-display text-xl">{t}</h3>
            <p className="mt-2 text-sm text-muted">{d}</p>
          </div>
        ))}
      </div>
      <div className="mt-10 chip-row">
        {MOODS.map((m) => (
          <span key={m.id} className="chip">{m.emoji} {m.label}</span>
        ))}
      </div>
    </div>
  );
}
