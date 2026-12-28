"use client";
import { useEffect, useRef, useState } from "react";
import CopyLink from "./CopyLink";

/** Botón compacto: al tocarlo se abre una burbuja que explica la suscripción y da las opciones. */
export default function CalendarButton({ feed, regionName }: { feed: string; regionName: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    window.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative inline-block">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="btn-ghost px-4 py-2 text-sm">
        📅 Estrenos en tu calendario
      </button>
      {open && (
        <div className="spool-sheet-in glass absolute left-0 top-12 z-40 w-[min(22rem,calc(100vw-2rem))] rounded-3xl bg-[var(--glass-strong)] p-4">
          <p className="text-sm">
            Cada película aparece el día que llega a cines en {regionName}. Si te suscribes, se actualiza sola cuando agregas
            películas a tu watchlist o cambia una fecha.
          </p>
          <div className="mt-3 flex flex-col gap-2">
            <a href={`webcal://${feed}`} className="btn px-4 py-2 text-sm">Suscribirme (iPhone, Mac, Outlook)</a>
            <a href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(`webcal://${feed}`)}`} target="_blank" rel="noreferrer" className="btn-ghost px-4 py-2 text-sm">Google Calendar</a>
            <div className="grid grid-cols-2 gap-2">
              <a href="/api/cartelera/ical" className="btn-ghost px-3 py-2 text-sm">Descargar .ics</a>
              <CopyLink text={`https://${feed}`} label="Copiar enlace" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
