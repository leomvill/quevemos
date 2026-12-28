import Logo from "./Logo";

/**
 * Pantalla de carga: el boleto del logo con el talón doblándose por la línea punteada,
 * con un parpadeo suave de proyector antiguo.
 */
export default function FilmLoader({ label = "Cortando tu boleto…" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center justify-center gap-4 py-16">
      <div className="qv-flicker">
        <Logo size={112} tear />
      </div>
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}
