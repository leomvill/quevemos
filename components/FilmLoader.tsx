import Logo from "./Logo";

/**
 * Pantalla de carga: el ojo con el carrete girando, una tira de película que corre
 * y un parpadeo suave de proyector, como en las primeras funciones de cine.
 */
export default function FilmLoader({ label = "Cargando…" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center justify-center gap-5 py-16">
      <div className="qv-flicker">
        <Logo size={112} spin />
      </div>
      <div className="qv-filmstrip w-56" aria-hidden="true" />
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}
