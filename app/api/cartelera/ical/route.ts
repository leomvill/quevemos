import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getUserFilms } from "@/lib/films";
import { getWatchlistCinema, tmdbConfigured } from "@/lib/tmdb";
import { buildIcal, icalTokenOk, type IcalEvent } from "@/lib/ical";

export const maxDuration = 60;

/**
 * Calendario de estrenos en cines de tu watchlist (.ics).
 * - Con sesión (desde la web): descarga; `?id=<tmdbId>` baja solo esa película.
 * - Con `?u=<usuario>&t=<token>`: suscripción desde la app de calendario (se actualiza sola).
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const u = url.searchParams.get("u");
  const user = u
    ? icalTokenOk(u, url.searchParams.get("t"))
      ? await prisma.user.findUnique({ where: { id: u } })
      : null
    : await getCurrentUser();
  if (!user) return new Response("No autorizado", { status: 401 });
  if (!tmdbConfigured()) return new Response("TMDB no está configurado", { status: 503 });

  const only = Number(url.searchParams.get("id")) || null;
  const films = await getUserFilms(user);
  const byTmdb = new Map(films.filter((f) => f.tmdbId).map((f) => [f.tmdbId!, f]));
  const pool = only ? films.filter((f) => f.tmdbId === only) : films;
  const { inTheaters, upcoming } = await getWatchlistCinema(pool, user.region);

  const events: IcalEvent[] = [...upcoming, ...inTheaters].map((x) => {
    const f = byTmdb.get(x.tmdbId)!;
    const who = f.directors.length ? `Dirección: ${f.directors.map((d) => d.name).join(", ")}. ` : "";
    return {
      uid: `estreno-${x.tmdbId}-${user.region}@quevemos`,
      date: x.date!,
      title: `🎬 En cines: ${f.title}`,
      description: `Desde hoy la puedes ver en cines (${user.region}). ${who}Está en tu watchlist de Letterboxd.`,
      url: f.lbSlug ? `https://letterboxd.com/film/${f.lbSlug}/` : `https://www.themoviedb.org/movie/${x.tmdbId}`,
    };
  });
  const single = only && events.length === 1;
  return new Response(buildIcal("Estrenos de mi watchlist · Qué vemos", events), {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `${u ? "inline" : "attachment"}; filename="${single ? "estreno" : "estrenos-watchlist"}.ics"`,
      "cache-control": "private, max-age=3600",
    },
  });
}
