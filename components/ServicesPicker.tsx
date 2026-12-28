"use client";
import { useEffect, useMemo, useState, useTransition } from "react";
import { saveServices } from "@/app/actions";

type Service = { id: number; name: string; logo: string };
const IMG = "https://image.tmdb.org/t/p/w92";

/** Elige qué plataformas tienes: así la web sabe qué puedes ver "fácilmente". */
export default function ServicesPicker({ initial, region }: { initial: Service[]; region: string }) {
  const [all, setAll] = useState<Service[] | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Service[]>(initial);
  const [q, setQ] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();

  useEffect(() => {
    setAll(null);
    fetch(`/api/providers?region=${region}`)
      .then((r) => r.json())
      .then((r) => (r.error ? setError(r.error) : setAll(r.providers)))
      .catch(() => setError("No se pudo cargar la lista de plataformas"));
  }, [region]);

  const ids = new Set(selected.map((s) => s.id));
  const list = useMemo(() => {
    const src = all ?? [];
    const term = q.trim().toLowerCase();
    const filtered = term ? src.filter((p) => p.name.toLowerCase().includes(term)) : src;
    // las elegidas primero; luego las más populares del país
    const chosen = filtered.filter((p) => ids.has(p.id));
    const rest = filtered.filter((p) => !ids.has(p.id));
    return term || showAll ? [...chosen, ...rest] : [...chosen, ...rest.slice(0, Math.max(0, 24 - chosen.length))];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, q, showAll, selected]);

  const toggle = (p: Service) => {
    setMsg("");
    setSelected((s) => (s.some((x) => x.id === p.id) ? s.filter((x) => x.id !== p.id) : [...s, p]));
  };
  const save = () =>
    start(async () => {
      const r = await saveServices(selected);
      setMsg(r?.error ?? r?.ok ?? "");
    });
  const dirty = JSON.stringify([...ids].sort()) !== JSON.stringify(initial.map((s) => s.id).sort());

  return (
    <div id="plataformas" className="card scroll-mt-28 space-y-4 p-5">
      <div>
        <h2 className="font-display text-2xl">Mis plataformas</h2>
        <p className="mt-1 text-sm text-muted">
          Marca los servicios que tienes. En “Elegir” podrás filtrar lo que puedes ver sin pagar extra. Disponibilidad
          para tu país según JustWatch (vía TMDB).
        </p>
      </div>
      <input className="input" placeholder="Buscar plataforma…" value={q} onChange={(e) => setQ(e.target.value)} />
      {error && <p className="text-sm text-danger">{error}</p>}
      {!all && !error && <p className="text-sm text-muted">Cargando plataformas…</p>}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
        {list.map((p) => {
          const on = ids.has(p.id);
          return (
            <button key={p.id} type="button" onClick={() => toggle(p)} aria-pressed={on}
              className={`relative flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center transition active:scale-95 ${
                on ? "border-accent bg-accent/15 shadow-[inset_0_1px_0_var(--gloss)]" : "border-line opacity-70 hover:opacity-100"
              }`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${IMG}${p.logo}`} alt="" className="h-11 w-11 rounded-xl shadow" loading="lazy" />
              <span className="line-clamp-2 text-[11px] leading-tight">{p.name}</span>
              {on && (
                <span className="absolute right-1.5 top-1.5 grid h-4 w-4 place-items-center rounded-full bg-accent text-[10px] font-bold text-accent-ink">✓</span>
              )}
            </button>
          );
        })}
      </div>
      {all && !q && all.length > 24 && (
        <button type="button" className="text-sm text-accent" onClick={() => setShowAll((v) => !v)}>
          {showAll ? "Ver menos" : `Ver todas (${all.length})`}
        </button>
      )}
      <div className="flex items-center gap-3">
        <button type="button" className="btn" onClick={save} disabled={pending || !dirty}>
          {pending ? "Guardando…" : `Guardar (${selected.length})`}
        </button>
        {msg && <span className="text-sm text-ok">{msg}</span>}
      </div>
    </div>
  );
}
