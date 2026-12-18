// Clasificaciones "de ánimo" derivadas de géneros + palabras clave de TMDB.
// Las palabras clave de TMDB vienen en inglés, por eso se comparan en inglés.

export type Mood = {
  id: string;
  label: string;
  emoji: string;
  description: string;
  genres?: string[]; // nombres de género TMDB en español (language=es-ES)
  keywords?: string[]; // fragmentos de keywords TMDB (inglés, minúsculas)
  requireKeyword?: boolean; // si es true, el género solo no basta
  test?: (f: { runtime: number | null; genres: string[] }) => boolean;
};

export const MOODS: Mood[] = [
  {
    id: "enigmatica",
    label: "Enigmática",
    emoji: "🌀",
    description: "Misterios, puzles, finales abiertos, realidades que no cuadran.",
    genres: ["Misterio"],
    keywords: [
      "mystery", "puzzle", "surreal", "mind-bend", "mindfuck", "nonlinear", "non-linear",
      "dream", "ambiguous", "enigma", "twist ending", "plot twist", "unreliable narrator",
      "paranoia", "conspiracy", "identity", "memory loss", "amnesia", "doppelg", "labyrinth",
      "cryptic", "metaphysical", "existential",
    ],
  },
  {
    id: "comedia",
    label: "Para reír",
    emoji: "😂",
    description: "Comedias, sátiras y humor negro.",
    genres: ["Comedia"],
    keywords: ["satire", "parody", "dark comedy", "black comedy", "slapstick", "absurd", "spoof", "screwball"],
  },
  {
    id: "reconfortante",
    label: "Reconfortante",
    emoji: "☕",
    description: "Para sentirse bien: amistad, familia, ternura.",
    genres: ["Familia", "Animación"],
    keywords: ["feel-good", "feel good", "heartwarming", "friendship", "coming of age", "found family", "wholesome", "cozy"],
  },
  {
    id: "intensa",
    label: "Intensa",
    emoji: "⚡",
    description: "Tensión, suspenso y adrenalina.",
    genres: ["Suspense", "Acción", "Crimen"],
    keywords: ["suspense", "survival", "chase", "heist", "hostage", "revenge", "race against time", "cat and mouse", "tense"],
  },
  {
    id: "oscura",
    label: "Oscura / perturbadora",
    emoji: "🖤",
    description: "Terror, violencia, distopías y lo inquietante.",
    genres: ["Terror"],
    keywords: [
      "dystopi", "serial killer", "psychological horror", "disturbing", "nihilis", "body horror",
      "cult", "gore", "violence", "torture", "folk horror", "dread",
    ],
  },
  {
    id: "romantica",
    label: "Romántica",
    emoji: "💘",
    description: "Historias de amor, desamor y encuentros.",
    genres: ["Romance"],
    keywords: ["love", "romance", "relationship", "heartbreak", "unrequited", "lovers"],
  },
  {
    id: "contemplativa",
    label: "Contemplativa",
    emoji: "🌾",
    description: "Cine lento, poético y de atmósfera.",
    keywords: [
      "slow cinema", "meditative", "minimalis", "art house", "arthouse", "poetic", "melanchol",
      "loneliness", "solitude", "nature", "contemplat", "spiritual", "silence", "long take",
    ],
    requireKeyword: true,
  },
  {
    id: "emotiva",
    label: "Para llorar",
    emoji: "🥲",
    description: "Dramas sobre pérdida, duelo y segundas oportunidades.",
    keywords: ["grief", "tragedy", "loss of", "death of", "terminal illness", "cancer", "tearjerker", "mourning", "dying", "sacrifice"],
    requireKeyword: true,
  },
  {
    id: "epica",
    label: "Épica",
    emoji: "🏔️",
    description: "Grandes aventuras, guerras y sagas largas.",
    genres: ["Bélica", "Historia", "Aventura", "Fantasía", "Western"],
    keywords: ["epic", "saga", "battle", "quest", "empire", "kingdom"],
    test: (f) => (f.runtime ?? 0) >= 140,
  },
  {
    id: "alucinante",
    label: "Ciencia y asombro",
    emoji: "🚀",
    description: "Ciencia ficción, viajes en el tiempo, otros mundos.",
    genres: ["Ciencia ficción"],
    keywords: ["time travel", "artificial intelligence", "alternate reality", "parallel universe", "space", "alien", "simulation", "cyberpunk", "robot"],
  },
  {
    id: "politica",
    label: "Política y sociedad",
    emoji: "✊",
    description: "Cine social, histórico y político.",
    keywords: [
      "politic", "social commentary", "class differences", "class struggle", "protest", "dictator",
      "corruption", "immigra", "racism", "inequality", "revolution", "military junta", "propaganda", "labor",
    ],
    requireKeyword: true,
  },
  {
    id: "documental",
    label: "Real",
    emoji: "🎥",
    description: "Documentales y cine basado en hechos reales.",
    genres: ["Documental"],
    keywords: ["based on true story", "biography", "true crime", "based on real events"],
  },
];

export function computeMoods(f: { genres: string[]; keywords: string[]; runtime: number | null }): string[] {
  const kws = f.keywords.map((k) => k.toLowerCase());
  const out: string[] = [];
  for (const m of MOODS) {
    const genreHit = (m.genres ?? []).some((g) => f.genres.includes(g));
    const kwHits = (m.keywords ?? []).filter((k) => kws.some((kw) => kw.includes(k))).length;
    let hit = false;
    if (m.requireKeyword) hit = kwHits >= 1;
    else hit = genreHit || kwHits >= 2;
    if (m.id === "epica") hit = genreHit && (kwHits >= 1 || (m.test?.(f) ?? false));
    if (hit) out.push(m.id);
  }
  return out;
}

export const moodById = Object.fromEntries(MOODS.map((m) => [m.id, m]));
