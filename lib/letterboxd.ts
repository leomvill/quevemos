import "server-only";
import * as cheerio from "cheerio";

const LB = process.env.LETTERBOXD_BASE || "https://letterboxd.com";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

export type LbFilm = { slug: string; title: string; year: number | null };

export class LetterboxdError extends Error {}

async function get(url: string) {
  const res = await fetch(url, {
    headers: { "user-agent": UA, accept: "text/html", "accept-language": "es,en;q=0.8" },
    cache: "no-store",
    redirect: "follow",
  });
  return res;
}

/** Parsea una página de grilla de Letterboxd (watchlist / listas). Tolera los dos formatos de HTML conocidos. */
export function parsePosterGrid(html: string): { films: LbFilm[]; hasNext: boolean } {
  const $ = cheerio.load(html);
  const films: LbFilm[] = [];
  const seen = new Set<string>();
  $("[data-film-slug], [data-item-slug], [data-target-link^='/film/'], [data-item-link^='/film/']").each((_, el) => {
    const e = $(el);
    let slug = e.attr("data-film-slug") || e.attr("data-item-slug") || "";
    if (!slug) {
      const link = e.attr("data-target-link") || e.attr("data-item-link") || "";
      slug = link.match(/\/film\/([^/]+)\//)?.[1] ?? "";
    }
    if (!slug || seen.has(slug)) return;
    seen.add(slug);
    const fullName =
      e.attr("data-item-full-display-name") ||
      e.attr("data-item-name") ||
      e.attr("data-film-name") ||
      e.find("img").attr("alt") ||
      slug.replace(/-/g, " ");
    const m = fullName.match(/^(.*)\s\((\d{4})\)$/);
    const yearAttr = e.attr("data-film-release-year") || e.attr("data-item-release-year");
    films.push({
      slug,
      title: (m ? m[1] : fullName).trim(),
      year: m ? Number(m[2]) : yearAttr ? Number(yearAttr) : null,
    });
  });
  const hasNext = $("a.next, .paginate-nextprev a.next").length > 0;
  return { films, hasNext };
}

/** Foto de perfil pública de Letterboxd, o null si el usuario no tiene una propia o no se pudo leer. */
export async function fetchAvatar(username: string): Promise<string | null> {
  const r = await inspectAvatar(username);
  console.log(`[foto] @${username}: ${r.status} ${r.url ?? r.reason}`);
  return r.url;
}

export async function inspectAvatar(username: string): Promise<{ status: number; url: string | null; reason?: string; candidates?: string[] }> {
  try {
    const res = await get(`${LB}/${encodeURIComponent(username)}/`);
    if (!res.ok) return { status: res.status, url: null, reason: "la página de perfil no respondió" };
    const $ = cheerio.load(await res.text());
    const candidates = [
      $(".profile-avatar img").first().attr("src"),
      $(".profile-avatar img").first().attr("srcset")?.split(/\s+/)[0],
      $("img.avatar, .avatar img").first().attr("src"),
      $('meta[property="og:image"]').attr("content"),
      $('meta[name="twitter:image"]').attr("content"),
    ].filter((x): x is string => Boolean(x));
    const own = candidates.find((src) => /ltrbxd\.com\/.*avatar\/upload\//i.test(src));
    if (!own) return { status: res.status, url: null, reason: "sin foto propia", candidates };
    // pide la versión grande si viene recortada a un tamaño chico
    const url = own.replace(/^\/\//, "https://").replace(/-0-\d+-0-\d+-crop/, "-0-220-0-220-crop");
    return { status: res.status, url, candidates };
  } catch (e: any) {
    return { status: 0, url: null, reason: String(e?.message ?? e) };
  }
}

export async function fetchWatchlist(username: string, maxPages = 150): Promise<LbFilm[]> {
  return fetchGrid(username, "watchlist", maxPages, (user) => `No existe el usuario "${user}" en Letterboxd`);
}

/** Convierte un nombre de lista ("Party de viernes") o su URL en el slug que usa Letterboxd. */
export function listSlug(nameOrUrl: string) {
  const fromUrl = nameOrUrl.match(/letterboxd\.com\/[^/]+\/list\/([^/?#]+)/)?.[1];
  if (fromUrl) return fromUrl.toLowerCase();
  return nameOrUrl
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Películas de una lista pública: letterboxd.com/<usuario>/list/<slug>/ */
export async function fetchList(username: string, slug: string, maxPages = 60): Promise<LbFilm[]> {
  return fetchGrid(username, `list/${slug}`, maxPages, (user) => `@${user} no tiene una lista pública llamada "${slug}"`);
}

async function fetchGrid(username: string, path: string, maxPages: number, notFound: (user: string) => string): Promise<LbFilm[]> {
  const user = username.trim().toLowerCase().replace(/^@/, "");
  if (!/^[a-z0-9_]+$/.test(user)) throw new LetterboxdError(`Usuario de Letterboxd inválido: "${username}"`);
  const all: LbFilm[] = [];
  const seen = new Set<string>();
  for (let page = 1; page <= maxPages; page++) {
    const url = `${LB}/${user}/${path}/${page > 1 ? `page/${page}/` : ""}`;
    const res = await get(url);
    if (res.status === 404) throw new LetterboxdError(notFound(user));
    if (res.status === 403 || res.status === 429 || res.status === 503)
      throw new LetterboxdError(
        `Letterboxd bloqueó la consulta (HTTP ${res.status}). Prueba más tarde o importa tu watchlist en CSV.`,
      );
    if (!res.ok) throw new LetterboxdError(`Letterboxd respondió HTTP ${res.status}`);
    const html = await res.text();
    if (page === 1 && /watchlist is private|is private/i.test(html) && !/data-(film|item)-slug/.test(html))
      throw new LetterboxdError(`La watchlist de @${user} es privada (Letterboxd → Settings → Privacy).`);
    const { films, hasNext } = parsePosterGrid(html);
    for (const f of films) if (!seen.has(f.slug)) (seen.add(f.slug), all.push(f));
    if (!films.length || !hasNext) break;
    await new Promise((r) => setTimeout(r, 250)); // amable con el servidor
  }
  return all;
}

/** Obtiene el id de TMDB desde la página de la película en Letterboxd. */
export async function fetchTmdbIdForSlug(slug: string): Promise<{ id: number; type: "movie" | "tv" } | null> {
  const res = await get(`${LB}/film/${slug}/`);
  if (!res.ok) return null;
  const html = await res.text();
  const body = html.match(/<body[^>]*>/)?.[0] ?? "";
  const id = body.match(/data-tmdb-id="(\d+)"/)?.[1];
  const type = body.match(/data-tmdb-type="(\w+)"/)?.[1];
  if (id) return { id: Number(id), type: type === "tv" ? "tv" : "movie" };
  const link = html.match(/themoviedb\.org\/(movie|tv)\/(\d+)/);
  return link ? { id: Number(link[2]), type: link[1] as "movie" | "tv" } : null;
}

/** CSV de la exportación oficial de Letterboxd (watchlist.csv): Date,Name,Year,Letterboxd URI */
export function parseWatchlistCsv(text: string): { title: string; year: number | null; uri: string | null; date: string | null }[] {
  const rows = parseCsv(text.replace(/^\uFEFF/, ""));
  if (!rows.length) return [];
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const iName = header.indexOf("name");
  const iYear = header.indexOf("year");
  const iUri = header.indexOf("letterboxd uri");
  const iDate = header.indexOf("date");
  if (iName < 0) throw new Error("El CSV no tiene la columna 'Name'. Usa watchlist.csv de la exportación de Letterboxd.");
  return rows
    .slice(1)
    .filter((r) => r[iName]?.trim())
    .map((r) => ({
      title: r[iName].trim(),
      year: iYear >= 0 && /^\d{4}$/.test(r[iYear]?.trim() ?? "") ? Number(r[iYear]) : null,
      uri: iUri >= 0 ? r[iUri]?.trim() || null : null,
      date: iDate >= 0 ? r[iDate]?.trim() || null : null,
    }));
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") row.push(cell), (cell = "");
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell), rows.push(row), (row = []), (cell = "");
    } else cell += c;
  }
  if (cell || row.length) row.push(cell), rows.push(row);
  return rows.filter((r) => r.some((x) => x.trim()));
}
