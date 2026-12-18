import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getUserFilms, rankPeople } from "@/lib/films";
import { MOODS } from "@/lib/moods";
import { fmtRuntime } from "@/components/Poster";

function Bars({ rows, href }: { rows: [string, number][]; href?: (k: string) => string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <div className="space-y-1.5">
      {rows.map(([k, v]) => {
        const inner = (
          <div className="grid grid-cols-[6.5rem_1fr_2rem] sm:grid-cols-[8rem_1fr_2.5rem] items-center gap-3 text-sm">
            <span className="truncate text-muted">{k}</span>
            <span className="h-2.5 rounded-full bg-gradient-to-r from-accent to-accent-2 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]" style={{ width: `${(v / max) * 100}%` }} />
            <span className="text-right tabular-nums">{v}</span>
          </div>
        );
        return href ? <Link key={k} href={href(k)} className="block hover:opacity-80">{inner}</Link> : <div key={k}>{inner}</div>;
      })}
    </div>
  );
}

const count = <T,>(items: T[]) => {
  const m = new Map<T, number>();
  items.forEach((x) => m.set(x, (m.get(x) ?? 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};

export default async function Page() {
  const user = await requireUser();
  const films = await getUserFilms(user.id);
  const ready = films.filter((f) => !f.pending && f.runtime);
  const minutes = ready.reduce((s, f) => s + (f.runtime ?? 0), 0);
  const avg = ready.length ? Math.round(minutes / ready.length) : 0;
  const finish = new Date(Date.now() + films.length * 86400000);
  const regionName = new Intl.DisplayNames(["es"], { type: "region" });
  const byRuntime = ready.slice().sort((a, b) => a.runtime! - b.runtime!);
  const oldest = films.filter((f) => f.year).sort((a, b) => a.year! - b.year!)[0];
  const decades = count(films.filter((f) => f.year).map((f) => Math.floor(f.year! / 10) * 10)).sort((a, b) => a[0] - b[0]);
  const topDir = rankPeople(films, "directors")[0];
  const topDp = rankPeople(films, "cinematographers")[0];

  const stat = (label: string, value: React.ReactNode, sub?: React.ReactNode) => (
    <div className="card p-5">
      <p className="label">{label}</p>
      <p className="font-display text-4xl">{value}</p>
      {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
    </div>
  );

  return (
    <div className="space-y-10">
      <h1 className="font-display text-3xl tracking-tight sm:text-4xl">Tu watchlist en números</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stat("Películas", films.length)}
        {stat("Tiempo total", `${Math.round(minutes / 60)} h`, `≈ ${(minutes / 60 / 24).toFixed(1)} días sin parar`)}
        {stat("Duración media", fmtRuntime(avg))}
        {stat("Una al día", finish.toLocaleDateString("es", { month: "short", year: "numeric" }), "terminarías por entonces")}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {byRuntime[0] && stat("La más corta", <Link href={`/pelicula/${byRuntime[0].id}`} className="text-2xl hover:text-accent">{byRuntime[0].title}</Link>, fmtRuntime(byRuntime[0].runtime))}
        {byRuntime.at(-1) && stat("La más larga", <Link href={`/pelicula/${byRuntime.at(-1)!.id}`} className="text-2xl hover:text-accent">{byRuntime.at(-1)!.title}</Link>, fmtRuntime(byRuntime.at(-1)!.runtime))}
        {oldest && stat("La más antigua", <Link href={`/pelicula/${oldest.id}`} className="text-2xl hover:text-accent">{oldest.title}</Link>, oldest.year)}
        {topDir && stat("Director/a más pendiente", <Link href={`/persona/${topDir.person.id}`} className="text-2xl hover:text-accent">{topDir.person.name}</Link>, `${topDir.films.length} películas`)}
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 font-display text-xl">Por década</h2>
          <Bars rows={decades.map(([d, n]) => [`${d}s`, n])} href={(k) => `/?decada=${k.replace("s", "")}`} />
        </div>
        <div className="card p-5">
          <h2 className="mb-4 font-display text-xl">Por ánimo</h2>
          <Bars
            rows={MOODS.map((m) => [`${m.emoji} ${m.label}`, films.filter((f) => f.moods.includes(m.id)).length] as [string, number]).filter((r) => r[1]).sort((a, b) => b[1] - a[1])}
            href={(k) => `/?mood=${MOODS.find((m) => k.endsWith(m.label))?.id}`}
          />
        </div>
        <div className="card p-5">
          <h2 className="mb-4 font-display text-xl">Géneros</h2>
          <Bars rows={count(films.flatMap((f) => f.genres)).slice(0, 12)} href={(k) => `/?genero=${encodeURIComponent(k)}`} />
        </div>
        <div className="card p-5">
          <h2 className="mb-4 font-display text-xl">Países</h2>
          <Bars rows={count(films.flatMap((f) => f.countries)).slice(0, 12).map(([c, n]) => [regionName.of(c) ?? c, n])} />
        </div>
      </div>
      {topDp && (
        <p className="text-muted">
          La persona que más veces sostendrá la cámara en tus próximas noches es{" "}
          <Link className="text-accent underline" href={`/persona/${topDp.person.id}`}>{topDp.person.name}</Link> ({topDp.films.length} películas).
        </p>
      )}
    </div>
  );
}
