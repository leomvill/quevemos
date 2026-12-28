import { Suspense } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { requireUser } from "@/lib/auth";
import { getUserFilms, type FilmCard } from "@/lib/films";
import { getCinemaListings, getWatchlistCinema, tmdbConfigured, type CinemaFilm } from "@/lib/tmdb";
import { icalToken } from "@/lib/ical";
import CopyLink from "@/components/CopyLink";
import Poster from "@/components/Poster";
import FilmLoader from "@/components/FilmLoader";

export const metadata = { title: "Cartelera — Qué vemos" };

const REGION_FIX: Record<string, string> = { MX: "México", EC: "Ecuador", ES: "España", US: "Estados Unidos" };
const regionName = (c: string) => {
  try {
    return REGION_FIX[c] ?? new Intl.DisplayNames(["es"], { type: "region" }).of(c) ?? c;
  } catch {
    return c;
  }
};

const fmtDay = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const fmtMonth = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("es-MX", { month: "long", year: "numeric", timeZone: "UTC" });

type User = Awaited<ReturnType<typeof requireUser>>;

export default async function Page({ searchParams }: { searchParams: Promise<{ pais?: string; vista?: string }> }) {
  const user = await requireUser();
  const { pais, vista } = await searchParams;
  const region = (pais || user.region || "MX").toUpperCase().slice(0, 2);
  const all = vista === "todo";
  return (
    <div>
      <h1 className="font-display text-3xl tracking-tight sm:text-4xl">Cartelera</h1>
      <p className="mt-2 max-w-2xl text-muted">
        {all
          ? `Todo lo que está en cines en ${regionName(region)} y lo que viene, con su fecha de estreno.`
          : `Las películas de tu watchlist que están en cines en ${regionName(region)} o que se van a estrenar, con la fecha en que llegan.`}
      </p>
      <nav className="glass mt-6 inline-flex max-w-full gap-1 rounded-full p-1">
        {[
          { href: "/cartelera", label: "Mi watchlist", on: !all },
          { href: "/cartelera?vista=todo", label: "Toda la cartelera", on: all },
        ].map((t) => (
          <Link key={t.href} href={t.href} scroll={false}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
              t.on
                ? "bg-gradient-to-r from-[#1f78b4] via-[#0d5b8c] to-[#76578b] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.4)]"
                : "text-muted hover:text-fg"
            }`}>
            {t.label}
          </Link>
        ))}
      </nav>
      <Suspense key={all ? "todo" : "mia"} fallback={<FilmLoader label="Revisando la cartelera…" />}>
        {all ? <Listings region={region} user={user} /> : <MyListings region={region} user={user} />}
      </Suspense>
    </div>
  );
}

async function MyListings({ region, user }: { region: string; user: User }) {
  if (!tmdbConfigured()) return <p className="mt-8 text-muted">TMDB no está configurado en el servidor.</p>;
  const films = await getUserFilms(user);
  let data: Awaited<ReturnType<typeof getWatchlistCinema>>;
  try {
    data = await getWatchlistCinema(films, region);
  } catch (e: any) {
    return <p className="card mt-8 p-6 text-muted">No pude revisar la cartelera ahora ({String(e.message ?? e)}). Intenta en un rato.</p>;
  }
  const byTmdb = new Map(films.filter((f) => f.tmdbId).map((f) => [f.tmdbId!, f]));
  const pick = (xs: { tmdbId: number; date: string | null }[]) =>
    xs.map((x) => ({ film: byTmdb.get(x.tmdbId)!, date: x.date })).filter((x) => x.film);
  const now = pick(data.inTheaters);
  const soon = pick(data.upcoming);
  const noDate = pick(data.noDate);
  const months = new Map<string, typeof soon>();
  for (const x of soon) months.set(x.date!.slice(0, 7), [...(months.get(x.date!.slice(0, 7)) ?? []), x]);

  // La app de calendario descarga el enlace por su cuenta, sin tu sesión de Vercel: tiene que apuntar al dominio
  // público de producción, no al de la rama (quevemos-git-main-…), que está protegido y daba "error con la URL".
  const h = await headers();
  const host =
    process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.PUBLIC_HOST || h.get("x-forwarded-host") || h.get("host") || "quevemos-sage.vercel.app";
  const feed = `${host}/api/cartelera/ical?u=${encodeURIComponent(user.id)}&t=${icalToken(user.id)}`;

  return (
    <div className="mt-8 space-y-14">
      <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <div className="flex-1">
          <p className="font-display text-lg">📅 Estrenos en tu calendario</p>
          <p className="text-sm text-muted">
            Cada película aparece el día que llega a cines en {regionName(region)}. Si te suscribes, se actualiza sola cuando
            agregas películas a tu watchlist o cambia una fecha.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`webcal://${feed}`} className="btn px-4 py-2 text-sm">Suscribirme (iPhone, Mac, Outlook)</a>
          <a href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(`webcal://${feed}`)}`} target="_blank" rel="noreferrer" className="btn-ghost px-4 py-2 text-sm">Google Calendar</a>
          <a href="/api/cartelera/ical" className="btn-ghost px-4 py-2 text-sm">Descargar .ics</a>
          <CopyLink text={`https://${feed}`} label="Copiar enlace" />
        </div>
      </div>

      <section>
        <h2 className="mb-4 font-display text-2xl">🎬 En cines ahora <span className="text-base text-muted">{now.length}</span></h2>
        {now.length ? (
          <MyGrid items={now} label={(d) => `Desde ${fmtDay(d)}`} />
        ) : (
          <p className="text-muted">Ninguna película de tu watchlist está en cines en {regionName(region)} ahora mismo.</p>
        )}
      </section>

      <section>
        <h2 className="mb-1 font-display text-2xl">🗓️ Próximos estrenos <span className="text-base text-muted">{soon.length}</span></h2>
        <p className="mb-6 text-sm text-muted">Fecha de llegada a cines de {regionName(region)} según TMDB; puede moverse. Toca 📅 para agregar solo esa.</p>
        {months.size ? (
          <div className="space-y-10">
            {[...months.entries()].map(([k, items]) => (
              <div key={k}>
                <h3 className="label">{fmtMonth(`${k}-01`)}</h3>
                <MyGrid items={items} label={(d) => fmtDay(d)} calendar />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted">Ninguna película de tu watchlist tiene fecha de estreno anunciada en {regionName(region)}.</p>
        )}
      </section>

      {noDate.length > 0 && (
        <section>
          <h2 className="mb-1 font-display text-2xl">⏳ Sin fecha en {regionName(region)} todavía <span className="text-base text-muted">{noDate.length}</span></h2>
          <p className="mb-6 text-sm text-muted">Películas recientes o por estrenarse de tu watchlist que aún no tienen fecha en cines de tu país. Cuando la tengan, aparecen arriba y en tu calendario.</p>
          <MyGrid items={noDate} label={() => ""} />
        </section>
      )}
    </div>
  );
}

function MyGrid({ items, label, calendar = false }: { items: { film: FilmCard; date: string | null }[]; label: (d: string) => string; calendar?: boolean }) {
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 md:grid-cols-5 lg:grid-cols-7 xl:grid-cols-8">
      {items.map(({ film, date }) => (
        <div key={film.id}>
          <Poster film={film} href={`/pelicula/${film.id}`} size="w185" />
          <div className="mt-1.5 px-0.5">
            <div className="truncate text-xs font-medium" title={film.title}>{film.title}</div>
            {date && label(date) && (
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-accent">{label(date)}</span>
                {calendar && film.tmdbId && (
                  <a href={`/api/cartelera/ical?id=${film.tmdbId}`} title="Agregar este estreno a tu calendario" className="text-sm leading-none">📅</a>
                )}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

async function Listings({ region, user }: { region: string; user: User }) {
  if (!tmdbConfigured()) return <p className="mt-8 text-muted">TMDB no está configurado en el servidor.</p>;
  let data: Awaited<ReturnType<typeof getCinemaListings>>;
  try {
    data = await getCinemaListings(region);
  } catch (e: any) {
    return <p className="card mt-8 p-6 text-muted">No pude leer la cartelera ahora ({String(e.message ?? e)}). Intenta en un rato.</p>;
  }
  const mine = new Set<number>();
  for (const f of await getUserFilms(user)) if (f.tmdbId) mine.add(f.tmdbId);

  // próximos estrenos agrupados por mes
  const months = new Map<string, CinemaFilm[]>();
  for (const f of data.upcoming) {
    const k = f.date!.slice(0, 7);
    months.set(k, [...(months.get(k) ?? []), f]);
  }

  return (
    <div className="mt-8 space-y-14">
      <nav className="chip-row">
        <a href="#en-cines" className="chip">🎬 En cines ahora <span className="opacity-60">{data.inTheaters.length}</span></a>
        <a href="#proximamente" className="chip">🗓️ Próximos estrenos <span className="opacity-60">{data.upcoming.length}</span></a>
      </nav>

      <section id="en-cines" className="scroll-mt-28">
        <h2 className="mb-4 font-display text-2xl">🎬 En cines ahora</h2>
        {data.inTheaters.length ? (
          <Grid films={data.inTheaters} mine={mine} showDate={false} />
        ) : (
          <p className="text-muted">TMDB no tiene cartelera para este país.</p>
        )}
      </section>

      <section id="proximamente" className="scroll-mt-28">
        <h2 className="mb-1 font-display text-2xl">🗓️ Próximos estrenos</h2>
        <p className="mb-6 text-sm text-muted">
          Fechas de estreno en cines de {regionName(region)} según TMDB; pueden moverse. Con * va la fecha mundial cuando aún no hay fecha local.
          Toca un póster para abrirla en Letterboxd y agregarla a tu watchlist.
        </p>
        {months.size ? (
          <div className="space-y-10">
            {[...months.entries()].map(([k, films]) => (
              <div key={k}>
                <h3 className="label">{fmtMonth(`${k}-01`)}</h3>
                <Grid films={films} mine={mine} showDate />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted">No hay estrenos anunciados por ahora.</p>
        )}
      </section>
    </div>
  );
}

function Grid({ films, mine, showDate }: { films: CinemaFilm[]; mine: Set<number>; showDate: boolean }) {
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 md:grid-cols-5 lg:grid-cols-7 xl:grid-cols-8">
      {films.map((f) => (
        <div key={f.tmdbId} className="relative">
          <a href={`https://letterboxd.com/tmdb/${f.tmdbId}/`} target="_blank" rel="noreferrer" title={f.overview ?? f.title}>
            <Poster film={{ title: f.title, year: f.date ? Number(f.date.slice(0, 4)) : null, posterPath: f.posterPath }} size="w185" />
          </a>
          {mine.has(f.tmdbId) && (
            <span className="pointer-events-none absolute left-1.5 top-1.5 rounded-full border border-white/20 bg-gradient-to-r from-[#1f78b4] to-[#76578b] px-1.5 py-0.5 text-[10px] font-bold text-white">
              ✓ En tu lista
            </span>
          )}
          <div className="mt-1.5 px-0.5">
            <div className="truncate text-xs font-medium" title={f.title}>{f.title}</div>
            {showDate && f.date && (
              <div className="text-[11px] font-semibold text-accent" title={f.localDate ? "Fecha en cines del país" : "Fecha mundial (sin fecha local)"}>
                {fmtDay(f.date)}{f.localDate ? "" : "*"}
              </div>
            )}
            {!showDate && f.genres.length > 0 && <div className="truncate text-[11px] text-muted">{f.genres.slice(0, 2).join(" · ")}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}
