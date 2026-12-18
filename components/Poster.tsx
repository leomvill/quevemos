import Link from "next/link";

export const posterUrl = (p: string | null | undefined, size = "w342") =>
  p ? `https://image.tmdb.org/t/p/${size}${p}` : null;

export default function Poster({
  film,
  href,
  size = "w342",
  className = "",
}: {
  film: { title: string; year: number | null; posterPath: string | null; runtime?: number | null };
  href?: string;
  size?: string;
  className?: string;
}) {
  const url = posterUrl(film.posterPath, size);
  const inner = (
    <div className={`group relative aspect-[2/3] overflow-hidden rounded-lg border border-line bg-panel ${className}`}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={film.title} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-[1.03]" />
      ) : (
        <div className="flex h-full flex-col justify-end p-3">
          <div className="font-serif text-lg leading-tight">{film.title}</div>
          <div className="text-xs text-muted">{film.year}</div>
        </div>
      )}
      {film.runtime ? (
        <span className="absolute right-1.5 top-1.5 rounded bg-ink/80 px-1.5 py-0.5 text-[11px] tabular-nums text-paper">
          {fmtRuntime(film.runtime)}
        </span>
      ) : null}
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

export function fmtRuntime(m: number | null | undefined) {
  if (!m) return "—";
  const h = Math.floor(m / 60);
  return h ? `${h} h ${String(m % 60).padStart(2, "0")}` : `${m} min`;
}
