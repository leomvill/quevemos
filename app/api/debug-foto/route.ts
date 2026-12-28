import { NextResponse } from "next/server";

// Temporal, solo para revisar la lectura de la foto de Letterboxd en la vista previa.
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams.get("u") || "davidehrlich";
  const res = await fetch(`https://letterboxd.com/${u}/watchlist/`, {
    headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", accept: "text/html" },
    cache: "no-store",
  });
  const html = await res.text();
  const imgs = [...html.matchAll(/<img[^>]+>/g)].map((m) => m[0]).filter((t) => /avatar/i.test(t)).slice(0, 6);
  const metas = [...html.matchAll(/<meta[^>]+(og:image|twitter:image)[^>]*>/g)].map((m) => m[0]);
  return NextResponse.json({ status: res.status, imgs, metas });
}
