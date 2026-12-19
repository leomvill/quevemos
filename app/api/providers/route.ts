import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getRegionProviders } from "@/lib/tmdb";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const region = (new URL(req.url).searchParams.get("region") || user.region).toUpperCase().slice(0, 2);
  try {
    return NextResponse.json({ region, providers: await getRegionProviders(region) });
  } catch (e: any) {
    return NextResponse.json({ error: String(e.message ?? e) }, { status: 502 });
  }
}
