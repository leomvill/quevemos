import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { enrichPending } from "@/lib/sync";

// Margen de sobra: el trabajo se corta solo a los ~8 s, más lo que tarde la última consulta (máx. 12 s).
export const maxDuration = 60;

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  return NextResponse.json(await enrichPending(user.id, 8000));
}
