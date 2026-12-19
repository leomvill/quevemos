"use client";
import { useActionState, useEffect, useState } from "react";
import { createParty, updateParty, type FormState } from "@/app/actions";

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

type Initial = { id: string; name: string; mode: string; members: string[]; listSlug: string | null };

export default function PartyForm({ myUsername, initial }: { myUsername: string | null; initial?: Initial }) {
  const [state, action, pending] = useActionState<FormState, FormData>(initial ? updateParty : createParty, undefined);
  const [mode, setMode] = useState(initial?.mode ?? "watchlists");
  const [name, setName] = useState(initial?.name ?? "");
  const [listName, setListName] = useState(initial?.listSlug ?? "");
  const others = (initial?.members ?? []).filter((m) => m !== myUsername).join(", ");
  const slug = slugify(listName || name);

  useEffect(() => {
    if (state?.ok) window.dispatchEvent(new Event("qv:party-sync"));
  }, [state]);

  return (
    <form action={action} className="space-y-5">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <div>
        <label className="label" htmlFor="pname">Nombre de la party</label>
        <input id="pname" name="name" className="input" required placeholder="p. ej. Cine de los viernes" value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      <div>
        <span className="label">¿Cómo juntamos las películas?</span>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            { id: "watchlists", t: "🔀 Fusionar watchlists", d: "Junta las watchlists públicas de todos. Las que se repiten salen una vez, con quién la tiene." },
            { id: "lista", t: "📝 Lista compartida", d: "Cada persona crea en Letterboxd una lista pública con el mismo nombre; la web las encuentra y las junta." },
          ].map((o) => (
            <label key={o.id}
              className={`cursor-pointer rounded-2xl border p-4 transition ${mode === o.id ? "border-accent bg-accent/12 shadow-[inset_0_1px_0_var(--gloss)]" : "border-line hover:border-accent/40"}`}>
              <input type="radio" name="mode" value={o.id} checked={mode === o.id} onChange={() => setMode(o.id)} className="sr-only" />
              <div className="font-semibold">{o.t}</div>
              <div className="mt-1 text-sm text-muted">{o.d}</div>
            </label>
          ))}
        </div>
      </div>

      {mode === "lista" && (
        <div>
          <label className="label" htmlFor="listName">Nombre de la lista en Letterboxd</label>
          <input id="listName" name="listName" className="input" placeholder={name || "Cine de los viernes"} value={listName} onChange={(e) => setListName(e.target.value)} />
          <p className="mt-1.5 text-xs text-muted">
            Todos deben usar exactamente este nombre. Se buscará en <span className="font-mono">letterboxd.com/&lt;usuario&gt;/list/{slug || "…"}/</span>
            {" "}· También puedes pegar el link de una de las listas.
          </p>
        </div>
      )}

      <div>
        <label className="label" htmlFor="members">Usuarios de Letterboxd</label>
        <textarea id="members" name="members" className="input min-h-24" defaultValue={others}
          placeholder="ana_cine, @pedro, https://letterboxd.com/lucia/" />
        <p className="mt-1.5 text-xs text-muted">Separados por comas o espacios. Sus watchlists o listas deben ser públicas.</p>
        {myUsername && (
          <label className="mt-2 flex items-center gap-2 text-sm">
            <input type="checkbox" name="includeMe" defaultChecked={!initial || initial.members.includes(myUsername)} className="h-4 w-4 accent-[var(--accent)]" />
            Incluirme (@{myUsername})
          </label>
        )}
      </div>

      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
      {state?.ok && <p className="text-sm text-ok">{state.ok}</p>}
      <button className="btn" disabled={pending}>{pending ? "Guardando…" : initial ? "Guardar cambios" : "Crear party"}</button>
    </form>
  );
}
