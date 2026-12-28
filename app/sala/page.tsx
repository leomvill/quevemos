import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getUserFilms, rankPeople, type FilmCard } from "@/lib/films";
import { MOODS } from "@/lib/moods";
import { DISCOVER_MODES } from "@/lib/discover";
import { SIGNATURES, eraOf, signatureOf } from "@/lib/visualSignature";
import Poster, { fmtRuntime } from "@/components/Poster";
import Discover from "@/components/Discover";
import CountryExplorer, { type CountryData } from "@/components/CountryExplorer";

export const metadata = { title: "Sala — Spool" };

const count = <T,>(items: T[]) => {
  const m = new Map<T, number>();
  items.forEach((x) => m.set(x, (m.get(x) ?? 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};
const fmtDate = (d: Date) => d.toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });
const flag = (code: string) =>
  /^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)) : "🏳️";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const discover = (await searchParams).vista === "descubrir";
  return (
    <div>
      <h1 className="font-display text-3xl tracking-tight sm:text-4xl">Sala</h1>
      <p className="mt-1 text-muted">Tu universo de cine y un lugar para descubrir más.</p>
      <nav className="mt-5 flex border-b border-line text-sm font-semibold">
        {[
          { href: "/sala", label: "Mi Sala", on: !discover },
          { href: "/sala?vista=descubrir", label: "Descubrir", on: discover },
        ].map((t) => (
          <Link key={t.href} href={t.href} scroll={false}
            className={`relative flex-1 py-3 text-center transition sm:flex-none sm:px-8 ${t.on ? "text-fg" : "text-muted hover:text-fg"}`}>
            {t.label}
            {t.on && <span className="absolute bottom-[-1px] left-1/2 h-[3px] w-12 -translate-x-1/2 rounded-full bg-accent" />}
          </Link>
        ))}
      </nav>
      <div className="mt-8">{discover ? <Discover modes={DISCOVER_MODES} /> : <MySala userId={user.id} user={user} />}</div>
    </div>
  );
}

async function MySala({ user, userId }: { user: Awaited<ReturnType<typeof requireUser>>; userId: string }) {
  const films = await getUserFilms(user);
  if (!films.length)
    return <p className="card p-6 text-muted">Cuando sincronices tu watchlist de Letterboxd, aquí aparecerá tu universo de cine.</p>;
  const extra = await prisma.film.findMany({
    where: { watchlistItems: { some: { userId } } },
    select: { id: true, keywords: true, collection: true },
  });
  const extraById = new Map(extra.map((e) => [e.id, e]));
  return (
    <div className="space-y-16">
      <Numbers films={films} />
      <Geography films={films} />
      <Dna films={films} extraById={extraById} />
    </div>
  );
}

/* ---------- Tu colección en números ---------- */

function Numbers({ films }: { films: FilmCard[] }) {
  const ready = films.filter((f) => f.runtime);
  const minutes = ready.reduce((s, f) => s + (f.runtime ?? 0), 0);
  const avg = ready.length ? Math.round(minutes / ready.length) : 0;
  const day = 86400000;
  const oneADay = new Date(Date.now() + films.length * day);
  const twoADay = new Date(Date.now() + Math.ceil(films.length / 2) * day);
  const marathon = avg ? Math.floor((24 * 60) / avg) : 0;
  const byRuntime = ready.slice().sort((a, b) => a.runtime! - b.runtime!);
  const oldest = films.filter((f) => f.year).sort((a, b) => a.year! - b.year!)[0];
  const decades = count(films.filter((f) => f.year).map((f) => Math.floor(f.year! / 10) * 10)).sort((a, b) => a[0] - b[0]);
  const maxDecade = Math.max(1, ...decades.map((d) => d[1]));
  const topDecade = decades.slice().sort((a, b) => b[1] - a[1])[0];

  const tile = (label: string, value: React.ReactNode, sub?: React.ReactNode) => (
    <div className="card p-5">
      <p className="label">{label}</p>
      <p className="font-display text-3xl sm:text-4xl">{value}</p>
      {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
    </div>
  );
  const posterTile = (label: string, f: FilmCard | undefined, sub: React.ReactNode) =>
    f && (
      <Link href={`/pelicula/${f.id}`} className="card flex gap-4 p-4 transition hover:ring-1 hover:ring-accent/40">
        <div className="w-20 shrink-0"><Poster film={f} size="w185" /></div>
        <div className="min-w-0 self-center">
          <p className="label mb-1">{label}</p>
          <p className="font-display text-xl leading-tight">{f.title}</p>
          <p className="mt-1 text-sm text-muted">{sub}</p>
        </div>
      </Link>
    );

  return (
    <section>
      <p className="label">Tu colección en números</p>
      <div className="card relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-accent/20 blur-3xl" />
        <p className="font-display text-7xl leading-none sm:text-8xl">{films.length}</p>
        <p className="mt-2 text-lg text-muted">
          películas esperándote: <span className="text-fg">{Math.round(minutes / 60).toLocaleString("es")} horas</span> de cine, o{" "}
          <span className="text-fg">{(minutes / 60 / 24).toFixed(1)} días</span> sin parar.
        </p>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tile("Duración media", fmtRuntime(avg))}
        {tile("Una al día", fmtDate(oneADay), "terminarías ese día")}
        {tile("Maratón de 24 h", marathon, "películas seguidas, con la duración media")}
        {tile("Compromiso: dos al día", fmtDate(twoADay), `${Math.ceil(films.length / 2)} días de cine`)}
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {posterTile("La más corta", byRuntime[0], fmtRuntime(byRuntime[0]?.runtime))}
        {posterTile("La más larga", byRuntime.at(-1), fmtRuntime(byRuntime.at(-1)?.runtime))}
        {posterTile("La más antigua", oldest, `${oldest?.year} · ${fmtRuntime(oldest?.runtime)}`)}
      </div>
      {decades.length > 0 && (
        <div className="card mt-4 p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-display text-xl">Décadas</h3>
            {topDecade && <p className="text-sm text-muted">Tu década: los {topDecade[0]}s</p>}
          </div>
          <div className="mt-4 flex h-44 items-end gap-1.5 sm:gap-2">
            {decades.map(([d, n]) => (
              <Link key={d} href={`/?decada=${d}`} title={`${n} películas de los ${d}s`} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] tabular-nums text-muted group-hover:text-fg">{n}</span>
                <span className="w-full rounded-t-lg bg-gradient-to-t from-accent-2 to-accent transition group-hover:brightness-110" style={{ height: `${Math.max(4, (n / maxDecade) * 100)}%` }} />
                <span className="text-[10px] text-muted">{String(d).slice(2)}s</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

/* ---------- Geografía cinematográfica ---------- */

function Geography({ films }: { films: FilmCard[] }) {
  const regionName = new Intl.DisplayNames(["es"], { type: "region" });
  const codes = count(films.flatMap((f) => f.countries));
  const data: CountryData[] = codes.map(([code, n]) => {
    const list = films.filter((f) => f.countries.includes(code));
    const dated = list.filter((f) => f.year).sort((a, b) => a.year! - b.year!);
    const slim = (f: FilmCard | undefined) => f && { id: f.id, title: f.title, year: f.year, posterPath: f.posterPath };
    return {
      code,
      name: regionName.of(code) ?? code,
      flag: flag(code),
      count: n,
      pct: Math.round((n / films.length) * 1000) / 10,
      oldest: slim(dated[0]) ?? null,
      newest: slim(dated.at(-1)) ?? null,
      directors: rankPeople(list, "directors").slice(0, 3).map((d) => ({ id: d.person.id, name: d.person.name, count: d.films.length })),
      genre: count(list.flatMap((f) => f.genres))[0]?.[0] ?? null,
      films: list.slice(0, 24).map((f) => slim(f)!),
    };
  });
  if (!data.length) return null;
  return (
    <section>
      <p className="label">Geografía cinematográfica</p>
      <h2 className="font-display text-2xl">Tu watchlist recorre {data.length} países</h2>
      <p className="mt-1 text-sm text-muted">Toca un país para ver qué cine te espera de allá.</p>
      <div className="mt-4">
        <CountryExplorer countries={data} />
      </div>
    </section>
  );
}

/* ---------- ADN cinematográfico ---------- */

const SLICE_COLORS = [
  "var(--accent)",
  "var(--accent-2)",
  "var(--soft)",
  "color-mix(in srgb, var(--accent) 55%, var(--canvas))",
  "color-mix(in srgb, var(--accent-2) 55%, var(--canvas))",
  "color-mix(in srgb, var(--soft) 50%, var(--canvas))",
  "color-mix(in srgb, var(--fg) 22%, var(--canvas))",
];

function Donut({ rows }: { rows: [string, number][] }) {
  const total = rows.reduce((s, r) => s + r[1], 0) || 1;
  const R = 42;
  const C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <svg viewBox="0 0 100 100" className="h-44 w-44 shrink-0 -rotate-90">
        {rows.map(([g, n], i) => {
          const len = (n / total) * C;
          const el = (
            <circle key={g} cx="50" cy="50" r={R} fill="none" strokeWidth="14" stroke={SLICE_COLORS[i % SLICE_COLORS.length]}
              strokeDasharray={`${Math.max(0, len - 0.8)} ${C}`} strokeDashoffset={-acc} />
          );
          acc += len;
          return el;
        })}
      </svg>
      <ul className="grid w-full grid-cols-1 gap-1.5 text-sm">
        {rows.map(([g, n], i) => (
          <li key={g} className="flex items-center gap-2">
            <i className="h-3 w-3 shrink-0 rounded-full" style={{ background: SLICE_COLORS[i % SLICE_COLORS.length] }} />
            <span className="flex-1 truncate">{g}</span>
            <span className="tabular-nums text-muted">{Math.round((n / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Dna({ films, extraById }: { films: FilmCard[]; extraById: Map<number, { keywords: string[]; collection: string | null }> }) {
  const genres = count(films.flatMap((f) => f.genres));
  const donut: [string, number][] = [...genres.slice(0, 6), ...(genres.length > 6 ? [["Otros", genres.slice(6).reduce((s, g) => s + g[1], 0)] as [string, number]] : [])];
  const moods = MOODS.map((m) => ({ m, n: films.filter((f) => f.moods.includes(m.id)).length })).filter((x) => x.n).sort((a, b) => b.n - a.n);
  const maxMood = Math.max(1, ...moods.map((x) => x.n));
  const topDir = rankPeople(films, "directors")[0];
  const writers = rankPeople(films, "writers").filter((w) => w.films.length > 1).slice(0, 5);
  const sagas = count(films.flatMap((f) => (extraById.get(f.id)?.collection ? [extraById.get(f.id)!.collection!] : []))).slice(0, 8);
  const sigs = count(films.flatMap((f) => signatureOf(extraById.get(f.id)?.keywords ?? [])));
  const eras = count(films.flatMap((f) => (eraOf(f.year) ? [eraOf(f.year)!] : [])));

  return (
    <section>
      <p className="label">ADN cinematográfico</p>
      <h2 className="font-display text-2xl">Lo que dice tu watchlist de ti</h2>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-4 font-display text-xl">Géneros</h3>
          <Donut rows={donut} />
        </div>

        <div className="card p-5">
          <h3 className="font-display text-xl">Nube emocional</h3>
          <p className="text-sm text-muted">Los ánimos que más se repiten, más grandes.</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            {moods.map(({ m, n }) => (
              <Link key={m.id} href={`/?mood=${m.id}`} title={`${n} películas`}
                className="font-display leading-none transition hover:text-accent"
                style={{ fontSize: `${0.9 + (n / maxMood) * 1.6}rem`, opacity: 0.45 + (n / maxMood) * 0.55 }}>
                {m.emoji} {m.label}
              </Link>
            ))}
          </div>
        </div>

        {topDir && (
          <Link href={`/persona/${topDir.person.id}`} className="card flex items-center gap-4 p-5 transition hover:ring-1 hover:ring-accent/40">
            {topDir.person.profile_path ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`https://image.tmdb.org/t/p/w185${topDir.person.profile_path}`} alt="" className="h-24 w-24 shrink-0 rounded-full object-cover ring-2 ring-accent/50" />
            ) : (
              <span className="accent-grad grid h-24 w-24 shrink-0 place-items-center rounded-full font-display text-3xl">{topDir.person.name[0]}</span>
            )}
            <div>
              <p className="label mb-1">Tu director/a con más películas</p>
              <p className="font-display text-2xl leading-tight">{topDir.person.name}</p>
              <p className="text-sm text-muted">{topDir.films.length} películas · {fmtRuntime(topDir.minutes)} en total</p>
            </div>
          </Link>
        )}

        <div className="card p-5">
          <h3 className="font-display text-xl">Guionistas recurrentes</h3>
          {writers.length ? (
            <ul className="mt-3 space-y-2 text-sm">
              {writers.map((w) => (
                <li key={w.person.id} className="flex items-center justify-between gap-3">
                  <Link href={`/persona/${w.person.id}`} className="truncate hover:text-accent">{w.person.name}</Link>
                  <span className="tabular-nums text-muted">{w.films.length}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted">Ningún guionista se repite todavía en tu watchlist.</p>
          )}
        </div>

        <div className="card p-5">
          <h3 className="font-display text-xl">Franquicias y sagas</h3>
          {sagas.length ? (
            <ul className="mt-3 space-y-2 text-sm">
              {sagas.map(([name, n]) => (
                <li key={name} className="flex items-center justify-between gap-3">
                  <span className="truncate">{name.replace(/ - Colección$| \(Colección\)$/i, "")}</span>
                  <span className="tabular-nums text-muted">{n}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted">Aún no hay sagas en tu watchlist, o todavía estoy leyendo esos datos (se completan solos en unos minutos).</p>
          )}
        </div>

        <div className="card p-5">
          <h3 className="font-display text-xl">Firma visual</h3>
          <p className="text-sm text-muted">Según las etiquetas de TMDB, que no todas las películas tienen.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {sigs.map(([id, n]) => {
              const s = SIGNATURES.find((x) => x.id === id)!;
              return <span key={id} className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-sm ring-1 ring-line">{s.emoji} {s.label} <b className="tabular-nums text-muted">{n}</b></span>;
            })}
            {!sigs.length && <p className="text-sm text-muted">Ninguna película tiene etiquetas de formato todavía.</p>}
          </div>
          {eras.length > 0 && (
            <div className="mt-4 space-y-1.5">
              <p className="label mb-1">Época, por año de estreno</p>
              {eras.map(([e, n]) => (
                <div key={e} className="grid grid-cols-[9.5rem_1fr_2.5rem] items-center gap-3 text-sm">
                  <span className="truncate text-muted">{e}</span>
                  <span className="h-2.5 rounded-full bg-gradient-to-r from-accent to-accent-2" style={{ width: `${(n / films.length) * 100}%` }} />
                  <span className="text-right tabular-nums">{n}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
