"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

/** Al abrir una party se vuelven a leer las watchlists/listas (si pasó media hora) y se completan los datos. */
export default function PartySync({ id, canSync }: { id: string; canSync: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const started = useRef(false);

  async function run(force: boolean) {
    setBusy(true);
    setMsg(force ? "Leyendo Letterboxd…" : "");
    const r = await fetch(`/api/party/${id}/sync`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ force }),
    })
      .then((r) => r.json())
      .catch(() => ({ status: "error", error: "Sin conexión" }));
    setBusy(false);
    if (r.status === "error") setMsg(r.error);
    else if (r.status === "synced") {
      setMsg(`${r.count} películas juntadas`);
      router.refresh();
      window.dispatchEvent(new Event("qv:enrich")); // completa duración, géneros, etc.
    } else setMsg("");
  }

  useEffect(() => {
    if (!canSync || started.current) return;
    started.current = true;
    run(false);
    const again = () => run(true);
    window.addEventListener("qv:party-sync", again);
    return () => window.removeEventListener("qv:party-sync", again);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!canSync) return null;
  return (
    <div className="flex items-center gap-3">
      <button className="btn-ghost px-4 py-2 text-sm" disabled={busy} onClick={() => run(true)}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
          className={busy ? "animate-spin" : ""}>
          <path d="M20 11a8 8 0 0 0-14.3-4.9L4 8" /><path d="M4 3.5V8h4.5" /><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16" /><path d="M20 20.5V16h-4.5" />
        </svg>
        {busy ? "Actualizando…" : "Actualizar"}
      </button>
      {msg && <span className="text-sm text-muted">{msg}</span>}
    </div>
  );
}
