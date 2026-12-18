"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Props = { hasUsername: boolean; username: string | null; lastSyncedAt: string | null; lastError: string | null };

/**
 * Vinculación constante: cada vez que abres la web (o inicias sesión) se pide una sincronización.
 * El servidor decide si hace falta (según SYNC_INTERVAL_MINUTES) y luego completa los datos de TMDB por tandas.
 */
export default function SyncStatus({ hasUsername, username, lastSyncedAt, lastError }: Props) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "syncing" | "enriching" | "error">(lastError ? "error" : "idle");
  const [msg, setMsg] = useState(lastError ?? "");
  const [remaining, setRemaining] = useState(0);
  const started = useRef(false);

  async function enrichLoop() {
    for (let i = 0; i < 400; i++) {
      const r = await fetch("/api/enrich", { method: "POST" }).then((r) => r.json());
      if (r.error) {
        setState("error");
        setMsg(r.error);
        return;
      }
      setRemaining(r.remaining);
      if (r.enriched > 0 && i % 3 === 0) router.refresh();
      if (!r.remaining) break;
      setState("enriching");
    }
    setState("idle");
    router.refresh();
  }

  async function run(force = false) {
    setState("syncing");
    const r = await fetch("/api/sync", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ force }),
    }).then((r) => r.json());
    if (r.status === "error") {
      setState("error");
      setMsg(r.error);
    } else {
      setMsg("");
      if (r.status === "synced") router.refresh();
    }
    await enrichLoop();
    if (r.status === "error") {
      setState("error");
      setMsg(r.error);
    }
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    run(false);
    const onForce = () => run(true);
    window.addEventListener("qv:sync", onForce);
    return () => window.removeEventListener("qv:sync", onForce);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!hasUsername)
    return (
      <Link href="/perfil" className="text-xs text-amber underline">
        Vincula tu Letterboxd
      </Link>
    );

  const ago = lastSyncedAt ? timeAgo(new Date(lastSyncedAt)) : "nunca";
  return (
    <button
      onClick={() => run(true)}
      title={msg || `Watchlist de @${username}. Última sincronización: ${ago}. Clic para sincronizar ahora.`}
      className="flex items-center gap-2 text-xs text-muted hover:text-paper"
    >
      <span
        className={`h-2 w-2 rounded-full ${
          state === "error" ? "bg-rose" : state === "idle" ? "bg-teal" : "animate-pulse bg-amber"
        }`}
      />
      {state === "syncing" && "Leyendo Letterboxd…"}
      {state === "enriching" && `Completando datos… faltan ${remaining}`}
      {state === "idle" && `@${username} · ${ago}`}
      {state === "error" && <span className="max-w-56 truncate">Error de sincronización</span>}
    </button>
  );
}

function timeAgo(d: Date) {
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return "ahora";
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  return `hace ${Math.floor(s / 86400)} d`;
}
