import "server-only";

// Premios y nominaciones desde Wikidata (TMDB no tiene datos de premios).
// Se buscan las películas por su id de TMDB (propiedad P4947).
const ENDPOINT = process.env.WIKIDATA_SPARQL || "https://query.wikidata.org/sparql";

export type Award = { family: string; label: string; won: boolean };

import { AWARD_FAMILIES } from "./awardFamilies";
export { AWARD_FAMILIES, awardEmoji } from "./awardFamilies";

/**
 * Consulta Wikidata con un límite de tiempo. Sin límite, una respuesta lenta dejaba colgada la función
 * hasta que Vercel la cortaba a los 30 s y no se guardaba nada (por eso Nominaciones nunca cargaba).
 */
export async function fetchAwards(tmdbIds: number[], timeoutMs = 12000): Promise<Map<number, Award[]>> {
  const out = new Map<number, Award[]>(tmdbIds.map((id) => [id, []]));
  if (!tmdbIds.length) return out;
  // El orden importa: sin la pista "optimizer None", Wikidata empezaba por TODOS los premios del mundo
  // y tardaba más de 25 s. Así parte de las películas pedidas y responde en menos de un segundo.
  const query = `
SELECT ?tmdb ?awardEn ?awardEs ?p WHERE {
  hint:Query hint:optimizer "None" .
  VALUES ?tmdb { ${tmdbIds.map((id) => `"${Number(id)}"`).join(" ")} }
  ?film wdt:P4947 ?tmdb .
  VALUES ?p { wdt:P166 wdt:P1411 }
  ?film ?p ?award .
  ?award rdfs:label ?awardEn . FILTER(LANG(?awardEn) = "en")
  OPTIONAL { ?award rdfs:label ?awardEs . FILTER(LANG(?awardEs) = "es") }
}`;
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      accept: "application/sparql-results+json",
      "content-type": "application/x-www-form-urlencoded",
      // Wikimedia pide un user-agent con forma de contacto; los genéricos se frenan más.
      "user-agent": "quevemos/1.1 (https://quevemos-sage.vercel.app; watchlist explorer)",
    },
    body: new URLSearchParams({ query }),
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
  }).catch((e) => {
    throw new Error(e?.name === "TimeoutError" || e?.name === "AbortError" ? `Wikidata tardó más de ${Math.round(timeoutMs / 1000)} s` : `Wikidata: ${e?.message ?? e}`);
  });
  if (!res.ok) throw new Error(`Wikidata ${res.status}`);
  const json = await res.json();
  for (const b of json.results?.bindings ?? []) {
    const id = Number(b.tmdb?.value);
    const en: string = b.awardEn?.value ?? "";
    const fam = AWARD_FAMILIES.find((f) => f.test.test(en));
    if (!fam || !out.has(id)) continue;
    const list = out.get(id)!;
    const label = translateCategory(b.awardEs?.value || en, fam.family);
    const won = String(b.p?.value ?? "").endsWith("/P166"); // P166 = premio recibido, P1411 = nominación
    const existing = list.find((a) => a.label === label);
    if (existing) existing.won ||= won; // si ganó, la nominación también aparece: nos quedamos con "ganó"
    else list.push({ family: fam.family, label, won });
  }
  return out;
}

/** Quita el nombre del premio de la etiqueta para mostrar solo la categoría ("Mejor fotografía"). */
function translateCategory(label: string, family: string) {
  const l = label
    .replace(/^(Premio |Premios )?(Óscar|Oscar)( a| al)? ?/i, "")
    .replace(/^Academy Award for /i, "")
    .replace(/^Golden Globe Award for /i, "")
    .replace(/^(Premio )?Globo de Oro (a|al) ?/i, "")
    .replace(/^BAFTA Award for /i, "")
    .replace(/^(Premio )?Goya (a|al) ?/i, "")
    .replace(/^Goya Award for /i, "")
    .replace(/^César Award for /i, "")
    .replace(/^Ariel Award for /i, "")
    .replace(/^Independent Spirit Award for /i, "")
    .trim();
  const nice = l.charAt(0).toUpperCase() + l.slice(1);
  return nice || family;
}
