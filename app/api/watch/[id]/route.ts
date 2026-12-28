import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getWatchProviders } from "@/lib/tmdb";
import { providerUrl, searchTitle } from "@/lib/providerLinks";
import type { Service } from "@/lib/films";

export type WatchOffer = { name: string; logo: string; kind: "flatrate" | "rent" | "buy"; url: string; mine: boolean };

/** Dónde ver una película (id interno) en el país del usuario, con un enlace por plataforma. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const film = await prisma.film.findUnique({
    where: { id: Number((await params).id) || 0 },
    select: { tmdbId: true, title: true, originalTitle: true },
  });
  if (!film?.tmdbId) return NextResponse.json({ region: user.region, link: null, offers: [] });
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
  // primero las tuyas, luego las incluidas en suscripción
  offers.sort((a, b) => Number(b.mine) - Number(a.mine));
  return NextResponse.json({ region: user.region, link, offers });
}
