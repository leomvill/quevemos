import Logo from "./Logo";

/** Pantalla de carga: el logo de Spool respira mientras le cruza el brillo holográfico. */
export default function FilmLoader({ label = "Enrollando la cinta…" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center justify-center gap-4 py-20">
      <div className="spool-breathe spool-loader">
        <Logo size={112} shine />
      </div>
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}
