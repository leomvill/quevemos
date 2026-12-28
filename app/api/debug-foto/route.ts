import { NextResponse } from "next/server";
import { inspectAvatar } from "@/lib/letterboxd";

// Temporal, solo para revisar la lectura de la foto de Letterboxd en la vista previa.
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams.get("u") || "davidehrlich";
  return NextResponse.json(await inspectAvatar(u));
}
