import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { watchOffers } from "@/lib/watchOffers";

export type { WatchOffer } from "@/lib/watchOffers";

/** Dónde ver una película (id interno) en el país del usuario, con un enlace por plataforma. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const film = await prisma.film.findUnique({
    where: { id: Number((await params).id) || 0 },
    select: { tmdbId: true, title: true, originalTitle: true },
  });
  if (!film?.tmdbId) return NextResponse.json({ region: user.region, link: null, offers: [] });
  return NextResponse.json(await watchOffers({ tmdbId: film.tmdbId, title: film.title, originalTitle: film.originalTitle }, user));
}
