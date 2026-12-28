import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { discover, isMode } from "@/lib/discover";
import { tmdbConfigured } from "@/lib/tmdb";
import { watchOffers } from "@/lib/watchOffers";

export const maxDuration = 30;

/** Una película para Descubrir: ?modo=afin|fuera|gemas|importacion&excluir=1,2,3 */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  if (!tmdbConfigured()) return NextResponse.json({ error: "TMDB no está configurado en el servidor" }, { status: 503 });
  const q = new URL(req.url).searchParams;
  const mode = q.get("modo");
  if (!isMode(mode)) return NextResponse.json({ error: "Modo inválido" }, { status: 400 });
  const exclude = (q.get("excluir") ?? "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(-200);
  try {
    const film = await discover(user.id, mode, exclude);
    if (!film) return NextResponse.json({ error: "No encontré una película para este modo. Prueba otra vez." }, { status: 404 });
    const watch = await watchOffers(film, user);
    return NextResponse.json({ film, watch });
  } catch (e: any) {
    return NextResponse.json({ error: `No pude buscar ahora (${String(e.message ?? e)}).` }, { status: 502 });
  }
}
