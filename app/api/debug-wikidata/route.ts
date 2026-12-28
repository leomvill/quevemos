// TEMPORAL: solo en una rama de prueba, para medir consultas a Wikidata desde Vercel.
const ENDPOINT = "https://query.wikidata.org/sparql";
const IDS = ["550", "680", "155", "27205", "157336", "496243", "389", "424", "238", "278", "129", "372058"];
const UA = "quevemos/1.1 (https://quevemos-sage.vercel.app; watchlist explorer)";

const Q = {
  trivial: `SELECT ?x WHERE { BIND(1 AS ?x) }`,
  lookup: `SELECT ?film ?tmdb WHERE { VALUES ?tmdb { ${IDS.map((i) => `"${i}"`).join(" ")} } ?film wdt:P4947 ?tmdb . }`,
  actual: `SELECT ?tmdb ?awardEn ?awardEs ?won WHERE {
  VALUES ?tmdb { ${IDS.map((i) => `"${i}"`).join(" ")} }
  ?film wdt:P4947 ?tmdb .
  { ?film wdt:P166 ?award . BIND(true AS ?won) } UNION { ?film wdt:P1411 ?award . BIND(false AS ?won) }
  ?award rdfs:label ?awardEn . FILTER(LANG(?awardEn) = "en")
  OPTIONAL { ?award rdfs:label ?awardEs . FILTER(LANG(?awardEs) = "es") }
}`,
  ordenada: `SELECT ?tmdb ?awardEn ?awardEs ?p WHERE {
  hint:Query hint:optimizer "None" .
  VALUES ?tmdb { ${IDS.map((i) => `"${i}"`).join(" ")} }
  ?film wdt:P4947 ?tmdb .
  VALUES ?p { wdt:P166 wdt:P1411 }
  ?film ?p ?award .
  ?award rdfs:label ?awardEn . FILTER(LANG(?awardEn) = "en")
  OPTIONAL { ?award rdfs:label ?awardEs . FILTER(LANG(?awardEs) = "es") }
}`,
};

async function run(query: string, method: "POST" | "GET") {
  const t0 = Date.now();
  try {
    const init: RequestInit = {
      method,
      headers: { accept: "application/sparql-results+json", "user-agent": UA, ...(method === "POST" ? { "content-type": "application/x-www-form-urlencoded" } : {}) },
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
      ...(method === "POST" ? { body: new URLSearchParams({ query }) } : {}),
    };
    const res = await fetch(method === "GET" ? `${ENDPOINT}?query=${encodeURIComponent(query)}` : ENDPOINT, init);
    const text = await res.text();
    let rows: number | null = null;
    try { rows = JSON.parse(text).results.bindings.length; } catch {}
    return { status: res.status, ms: Date.now() - t0, rows, sample: rows === null ? text.slice(0, 200) : undefined };
  } catch (e: any) {
    return { error: String(e?.name ?? e), ms: Date.now() - t0 };
  }
}

export const maxDuration = 120;
export async function GET(req: Request) {
  const which = new URL(req.url).searchParams.get("q") || "trivial";
  const method = (new URL(req.url).searchParams.get("m") || "POST") as "POST" | "GET";
  return Response.json({ which, method, ...(await run(Q[which as keyof typeof Q] ?? Q.trivial, method)) });
}
