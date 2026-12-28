import "server-only";
import { getWatchProviders } from "./tmdb";
import { providerUrl, searchTitle } from "./providerLinks";
import type { Service } from "./films";

export type WatchOffer = { name: string; logo: string; kind: "flatrate" | "rent" | "buy"; url: string; mine: boolean };

/** Dónde ver una película de TMDB en el país del usuario, con un enlace por plataforma (las tuyas primero). */
export async function watchOffers(
  film: { tmdbId: number; title: string; originalTitle: string | null },
  user: { region: string; services: unknown },
) {
  const p = await getWatchProviders(film.tmdbId, user.region);
  const link = p?.link ?? `https://www.themoviedb.org/movie/${film.tmdbId}/watch?locale=${user.region}`;
  const q = searchTitle(film.title, film.originalTitle);
  const mine = new Set(((user.services as Service[]) ?? []).map((s) => s.name));
  const seen = new Set<string>();
  const offers: WatchOffer[] = [];
  for (const kind of ["flatrate", "rent", "buy"] as const)
    for (const o of p?.[kind] ?? []) {
      if (seen.has(o.provider_name)) continue; // si está incluida y también en renta, basta con la primera
      seen.add(o.provider_name);
      offers.push({ name: o.provider_name, logo: o.logo_path, kind, url: providerUrl(o.provider_name, q, link), mine: mine.has(o.provider_name) });
    }
  offers.sort((a, b) => Number(b.mine) - Number(a.mine));
  return { region: user.region, link, offers };
}
