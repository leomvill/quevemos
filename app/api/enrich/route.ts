import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { enrichPending } from "@/lib/sync";

export const maxDuration = 30;

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  return NextResponse.json(await enrichPending(user.id, 8000));
}
