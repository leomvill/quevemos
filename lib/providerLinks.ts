// Enlaces a cada plataforma. TMDB/JustWatch no dan enlaces directos por plataforma, así que se abre
// la búsqueda de la película dentro de la plataforma; si no la conocemos, se usa la página de JustWatch.
const SEARCH: { test: RegExp; url: (q: string) => string }[] = [
  { test: /netflix/i, url: (q) => `https://www.netflix.com/search?q=${q}` },
  { test: /amazon|prime video/i, url: (q) => `https://www.primevideo.com/search?phrase=${q}` },
  { test: /disney/i, url: (q) => `https://www.disneyplus.com/search?q=${q}` },
  { test: /^(hbo )?max\b|hbo max/i, url: (q) => `https://play.hbomax.com/search?q=${q}` },
  { test: /apple tv/i, url: (q) => `https://tv.apple.com/search?term=${q}` },
  { test: /google play/i, url: (q) => `https://play.google.com/store/search?q=${q}&c=movies` },
  { test: /youtube/i, url: (q) => `https://www.youtube.com/results?search_query=${q}` },
  { test: /mubi/i, url: (q) => `https://mubi.com/es/search/films?query=${q}` },
  { test: /criterion/i, url: (q) => `https://www.criterionchannel.com/search?q=${q}` },
];

export function providerUrl(providerName: string, title: string, fallback: string) {
  const hit = SEARCH.find((s) => s.test.test(providerName));
  return hit ? hit.url(encodeURIComponent(title)) : fallback;
}

/** Para buscar en las plataformas sirve más el título original (si está en alfabeto latino). */
export function searchTitle(title: string, originalTitle: string | null) {
  return originalTitle && /^[\p{Script=Latin}\p{N}\p{P}\p{Zs}]+$/u.test(originalTitle) ? originalTitle : title;
}
