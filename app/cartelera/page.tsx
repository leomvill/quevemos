import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { getUserFilms } from "@/lib/films";
import { getCinemaListings, tmdbConfigured, type CinemaFilm } from "@/lib/tmdb";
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

export default async function Page({ searchParams }: { searchParams: Promise<{ pais?: string }> }) {
  const user = await getCurrentUser();
  const { pais } = await searchParams;
  const region = (pais || user?.region || "MX").toUpperCase().slice(0, 2);
  return (
    <div>
      <h1 className="font-display text-3xl tracking-tight sm:text-4xl">Cartelera</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Lo que está en cines en {regionName(region)} y lo que viene, con su fecha de estreno.
        {user ? " Las que ya tienes en tu watchlist llevan una marca." : ""}
      </p>
      <Suspense fallback={<FilmLoader label="Revisando la cartelera…" />}>
        <Listings region={region} user={user} />
      </Suspense>
    </div>
  );
}

async function Listings({ region, user }: { region: string; user: Awaited<ReturnType<typeof getCurrentUser>> }) {
  if (!tmdbConfigured()) return <p className="mt-8 text-muted">TMDB no está configurado en el servidor.</p>;
  let data: Awaited<ReturnType<typeof getCinemaListings>>;
  try {
    data = await getCinemaListings(region);
  } catch (e: any) {
    return <p className="card mt-8 p-6 text-muted">No pude leer la cartelera ahora ({String(e.message ?? e)}). Intenta en un rato.</p>;
  }
  const mine = new Set<number>();
  if (user) for (const f of await getUserFilms(user)) if (f.tmdbId) mine.add(f.tmdbId);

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
