import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { syncParty } from "@/lib/sync";
import { PARTY_STALE_MS } from "@/lib/party";

export const maxDuration = 60;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const party = await prisma.party.findUnique({ where: { id: (await params).id } });
  if (!party || party.ownerId !== user.id) return NextResponse.json({ error: "No encontrada" }, { status: 404 });
  const { force } = await req.json().catch(() => ({ force: false }));
  const stale = !party.lastSyncedAt || Date.now() - party.lastSyncedAt.getTime() > PARTY_STALE_MS;
  if (!force && !stale) return NextResponse.json({ status: "fresh" });
  try {
    const r = await syncParty(party.id);
    return NextResponse.json({ status: "synced", ...r });
  } catch (e: any) {
    return NextResponse.json({ status: "error", error: String(e.message ?? e) });
  }
}
