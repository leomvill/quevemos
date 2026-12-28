import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { syncFromLetterboxd, SYNC_INTERVAL_MS } from "@/lib/sync";

export const maxDuration = 60;

// Se llama al abrir la página: si la última sincronización es vieja, vuelve a leer la watchlist de Letterboxd.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const { force } = await req.json().catch(() => ({ force: false }));
  if (!user.letterboxdUsername) return NextResponse.json({ status: "no-username" });
  // avatarUrl null = aún no se ha leído la foto de Letterboxd: sincroniza una vez para traerla
  const stale = !user.lastSyncedAt || Date.now() - user.lastSyncedAt.getTime() > SYNC_INTERVAL_MS || user.avatarUrl === null;
  if (!force && !stale) return NextResponse.json({ status: "fresh", lastSyncedAt: user.lastSyncedAt });
  try {
    const { count } = await syncFromLetterboxd(user.id);
    return NextResponse.json({ status: "synced", count });
  } catch (e: any) {
    return NextResponse.json({ status: "error", error: String(e.message ?? e) });
  }
}
