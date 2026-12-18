import Link from "next/link";

export const posterUrl = (p: string | null | undefined, size = "w342") =>
  p ? `https://image.tmdb.org/t/p/${size}${p}` : null;

// Respaldo cuando TMDB no tiene póster (o aún no se descargan los datos): degradado de la paleta según el título.
const FALLBACKS = [
  ["#1a2740", "#0d5b8c"],
  ["#1a2740", "#76578b"],
  ["#0d5b8c", "#76578b"],
  ["#07070d", "#1a2740"],
];
const pickFallback = (t: string) => FALLBACKS[[...t].reduce((a, c) => a + c.charCodeAt(0), 0) % FALLBACKS.length];

export default function Poster({
  film,
  href,
  size = "w342",
  className = "",
  eager = false,
}: {
  film: { title: string; year: number | null; posterPath: string | null; runtime?: number | null };
  href?: string;
  size?: string;
  className?: string;
  eager?: boolean;
}) {
  const url = posterUrl(film.posterPath, size);
  const [a, b] = pickFallback(film.title);
  const inner = (
    <div
      className={`group relative aspect-[2/3] overflow-hidden rounded-2xl border border-line bg-surface-2 shadow-[0_14px_30px_-16px_rgb(0_0_0/0.6)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_40px_-18px_rgb(13_91_140/0.7)] ${className}`}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={film.title} loading={eager ? "eager" : "lazy"} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
      ) : (
        <div className="flex h-full flex-col justify-end p-3 text-white" style={{ background: `linear-gradient(160deg, ${a}, ${b})` }}>
          <div className="font-display text-base leading-tight sm:text-lg">{film.title}</div>
          <div className="text-xs opacity-70">{film.year}</div>
        </div>
      )}
      {/* brillo glossy sobre el póster */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/12 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
      {film.runtime ? (
        <span className="absolute right-1.5 top-1.5 rounded-full border border-white/15 bg-black/45 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-white backdrop-blur-md">
          {fmtRuntime(film.runtime)}
        </span>
      ) : null}
    </div>
  );
  return href ? <Link href={href} className="block">{inner}</Link> : inner;
}

export function fmtRuntime(m: number | null | undefined) {
  if (!m) return "—";
  const h = Math.floor(m / 60);
  return h ? `${h} h ${String(m % 60).padStart(2, "0")}` : `${m} min`;
}
