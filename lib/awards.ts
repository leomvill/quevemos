import "server-only";

// Premios y nominaciones desde Wikidata (TMDB no tiene datos de premios).
// Se buscan las películas por su id de TMDB (propiedad P4947).
const ENDPOINT = process.env.WIKIDATA_SPARQL || "https://query.wikidata.org/sparql";

export type Award = { family: string; label: string; won: boolean };

import { AWARD_FAMILIES } from "./awardFamilies";
export { AWARD_FAMILIES, awardEmoji } from "./awardFamilies";

export async function fetchAwards(tmdbIds: number[]): Promise<Map<number, Award[]>> {
  const out = new Map<number, Award[]>(tmdbIds.map((id) => [id, []]));
  if (!tmdbIds.length) return out;
  const query = `
SELECT ?tmdb ?awardEn ?awardEs ?won WHERE {
  VALUES ?tmdb { ${tmdbIds.map((id) => `"${Number(id)}"`).join(" ")} }
  ?film wdt:P4947 ?tmdb .
  { ?film wdt:P166 ?award . BIND(true AS ?won) } UNION { ?film wdt:P1411 ?award . BIND(false AS ?won) }
  ?award rdfs:label ?awardEn . FILTER(LANG(?awardEn) = "en")
  OPTIONAL { ?award rdfs:label ?awardEs . FILTER(LANG(?awardEs) = "es") }
}`;
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      accept: "application/sparql-results+json",
      "content-type": "application/x-www-form-urlencoded",
      "user-agent": "quevemos-app/1.0 (watchlist explorer)",
    },
    body: new URLSearchParams({ query }),
    cache: "no-store",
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
    const won = b.won?.value === "true";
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
