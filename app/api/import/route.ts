import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { parseWatchlistCsv } from "@/lib/letterboxd";
import { importFromCsv } from "@/lib/sync";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Falta el archivo" }, { status: 400 });
  if (file.size > 5_000_000) return NextResponse.json({ error: "Archivo demasiado grande" }, { status: 400 });
  try {
    const rows = parseWatchlistCsv(await file.text());
    if (!rows.length) return NextResponse.json({ error: "El CSV está vacío" }, { status: 400 });
    const { count } = await importFromCsv(user.id, rows);
    return NextResponse.json({ count });
  } catch (e: any) {
    return NextResponse.json({ error: String(e.message ?? e) }, { status: 400 });
  }
}
