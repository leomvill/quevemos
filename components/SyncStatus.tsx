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
  const [open, setOpen] = useState(false);
  const [justDone, setJustDone] = useState(false);
  const started = useRef(false);

  const looping = useRef(false);
  // "hace X min" depende del reloj: se calcula solo en el navegador para no desajustar la hidratación.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, [lastSyncedAt]);

  async function enrichLoop(didWork = false) {
    if (looping.current) return;
    looping.current = true;
    for (let i = 0; i < 400; i++) {
      // Si el servidor corta la petición (respuesta que no es JSON), se para sin romper el ciclo;
      // la próxima visita lo vuelve a intentar.
      const r = await fetch("/api/enrich", { method: "POST" })
        .then((r) => r.json())
        .catch(() => ({ enriched: 0, remaining: 0, failed: true }));
      if (r.failed) break;
      if (r.error) {
        setState("error");
        setMsg(r.error);
        looping.current = false;
        return;
      }
      if (r.enriched > 0) didWork = true;
      setRemaining(r.remaining);
      if (r.enriched > 0 && i % 3 === 0) router.refresh();
      if (!r.remaining) break;
      setState("enriching");
    }
    looping.current = false;
    setState("idle");
    if (didWork) {
      setJustDone(true);
      setTimeout(() => setJustDone(false), 2500);
      router.refresh();
    }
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
    await enrichLoop(r.status === "synced");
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
    const onEnrich = () => enrichLoop(true);
    window.addEventListener("qv:sync", onForce);
    window.addEventListener("qv:enrich", onEnrich);
    return () => {
      window.removeEventListener("qv:sync", onForce);
      window.removeEventListener("qv:enrich", onEnrich);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!hasUsername)
    return (
      <Link href="/perfil" className="flex h-9 items-center whitespace-nowrap rounded-full bg-surface-2 px-3 text-xs text-accent ring-1 ring-line">
        Vincula tu Letterboxd
      </Link>
    );

  const ago = !lastSyncedAt ? "nunca" : now === null ? "sincronizado" : timeAgo(new Date(lastSyncedAt), now);
  const busy = state === "syncing" || state === "enriching";
  const label =
    state === "syncing" ? "Leyendo Letterboxd…" :
    state === "enriching" ? `Completando datos… faltan ${remaining}` :
    state === "error" ? "No se pudo sincronizar" :
    justDone ? "Sincronizado" : `@${username} · ${ago}`;
  return (
    <div className="relative">
      <button
        onClick={() => (state === "error" ? setOpen((v) => !v) : busy ? null : run(true))}
        aria-label={busy ? label : "Sincronizar con Letterboxd ahora"}
        title={state === "error" ? msg : `${label}. Toca para sincronizar ahora.`}
        className={`flex h-9 items-center bg-surface-2 ring-1 ring-line gap-2 rounded-full pl-2.5 pr-2.5 text-xs transition lg:pr-3.5 ${
          state === "error" ? "text-danger" : busy ? "text-accent" : "text-muted hover:text-fg"
        }`}
      >
        <span className="relative grid h-5 w-5 place-items-center">
          {justDone && !busy && state !== "error" ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="text-ok">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
              className={busy ? "animate-spin [animation-duration:1.1s]" : ""}>
              <path d="M20 11a8 8 0 0 0-14.3-4.9L4 8" />
              <path d="M4 3.5V8h4.5" />
              <path d="M4 13a8 8 0 0 0 14.3 4.9L20 16" />
              <path d="M20 20.5V16h-4.5" />
            </svg>
          )}
          {state === "error" && (
            <span className="absolute -right-1 -top-1 grid h-3.5 w-3.5 place-items-center rounded-full bg-danger text-[9px] font-bold text-white">!</span>
          )}
        </span>
        <span className="hidden max-w-56 truncate lg:inline">{label}</span>
        {state === "enriching" && <span className="tabular-nums lg:hidden">{remaining}</span>}
      </button>
      {open && state === "error" && (
        <div className="glass absolute right-0 top-11 z-50 w-72 rounded-2xl bg-[var(--glass-strong)] p-4 text-sm">
          <p className="font-semibold text-danger">No se pudo leer tu watchlist</p>
          <p className="mt-1 text-muted">{msg}</p>
          <div className="mt-3 flex gap-2">
            <button className="btn px-4 py-1.5 text-sm" onClick={() => { setOpen(false); run(true); }}>Reintentar</button>
            <Link href="/perfil" className="btn-ghost px-4 py-1.5 text-sm" onClick={() => setOpen(false)}>Perfil</Link>
          </div>
        </div>
      )}
    </div>
  );
}

function timeAgo(d: Date, now: number) {
  const s = (now - d.getTime()) / 1000;
  if (s < 60) return "ahora";
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  return `hace ${Math.floor(s / 86400)} d`;
}
