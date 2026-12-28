"use client";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { updateProfile, type FormState } from "@/app/actions";

const REGIONS = ["EC", "MX", "AR", "CO", "CL", "PE", "ES", "US", "BR", "UY", "VE", "BO", "PY", "CR", "GT", "DO", "PA", "GB", "FR", "DE", "IT", "CA"];

export function ProfileForm({ name, letterboxd, region }: { name: string; letterboxd: string; region: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, undefined);
  const regionName = new Intl.DisplayNames(["es"], { type: "region" });
  useEffect(() => {
    if (state?.ok?.includes("Sincronizando")) window.dispatchEvent(new Event("qv:sync"));
  }, [state]);
  return (
    <form action={action} className="card space-y-4 p-5">
      <h2 className="font-display text-2xl">Perfil</h2>
      <div>
        <label className="label" htmlFor="name">Nombre</label>
        <input className="input" id="name" name="name" defaultValue={name} />
      </div>
      <div>
        <label className="label" htmlFor="letterboxd">Usuario de Letterboxd</label>
        <div className="flex items-center gap-2">
          <span className="text-muted">letterboxd.com/</span>
          <input className="input" id="letterboxd" name="letterboxd" defaultValue={letterboxd} placeholder="tu_usuario" />
        </div>
        <p className="mt-1 text-xs text-muted">
          Tu watchlist debe ser pública. Se vuelve a leer automáticamente cada vez que entras.
        </p>
      </div>
      <div>
        <label className="label" htmlFor="region">País (para saber dónde ver cada película)</label>
        <select className="input" id="region" name="region" defaultValue={region}>
          {REGIONS.map((r) => <option key={r} value={r}>{regionName.of(r)}</option>)}
        </select>
      </div>
      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
      {state?.ok && <p className="text-sm text-ok">{state.ok}</p>}
      <button className="btn" disabled={pending}>{pending ? "Guardando…" : "Guardar"}</button>
    </form>
  );
}

export function CsvImport() {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>({});
  const [busy, setBusy] = useState(false);
  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    const fd = new FormData();
    fd.append("file", file);
    const r = await fetch("/api/import", { method: "POST", body: fd }).then((r) => r.json());
    setBusy(false);
    e.target.value = "";
    if (r.error) setMsg({ error: r.error });
    else {
      setMsg({ ok: `Importadas ${r.count} películas. Completando datos…` });
      window.dispatchEvent(new Event("qv:sync"));
      router.refresh();
    }
  }
  return (
    <div className="card space-y-3 p-5">
      <h2 className="font-display text-2xl">Importar CSV (alternativa)</h2>
      <p className="text-sm text-muted">
        Si tu watchlist es privada o Letterboxd bloquea la lectura automática: en Letterboxd ve a{" "}
        <em>Settings → Data → Export your data</em>, descomprime el ZIP y sube aquí <code>watchlist.csv</code>.
        Reemplaza tu watchlist actual en esta web.
      </p>
      <input type="file" accept=".csv,text/csv" onChange={onChange} disabled={busy} className="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-accent file:px-4 file:py-1.5 file:font-semibold file:text-accent-ink" />
      {msg.error && <p className="text-sm text-danger">{msg.error}</p>}
      {msg.ok && <p className="text-sm text-ok">{msg.ok}</p>}
    </div>
  );
}

export function SyncNowButton() {
  return (
    <button type="button" className="btn-ghost" onClick={() => window.dispatchEvent(new Event("qv:sync"))}>
      Sincronizar ahora
    </button>
  );
}
