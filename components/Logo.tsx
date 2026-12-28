/**
 * Logo de Spool: una tira de película con medio giro, de vidrio holográfico.
 * El color lo pone el tema (--logo-filter en globals.css). Con `shine`, le pasa un brillo y destellos.
 */
const SPARKS: [number, number, number][] = [
  [22, 30, 0],
  [70, 62, 1.7],
  [48, 40, 3.1],
];

export default function Logo({ size = 32, shine = false, className = "" }: { size?: number; shine?: boolean; className?: string }) {
  return (
    <span className={`spool-logo ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/spool.png" alt="" width={size} height={size} draggable={false} />
      {shine && <i className="shine" />}
      {shine && size >= 48 &&
        SPARKS.map(([x, y, d]) => (
          <b key={d} className="spark" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />
        ))}
    </span>
  );
}

/** El nombre de la app, en minúsculas como en el logo. */
export function Wordmark({ className = "" }: { className?: string }) {
  return <span className={`font-display tracking-[-0.05em] ${className}`}>spool</span>;
}
