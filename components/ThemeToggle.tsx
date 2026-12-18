"use client";
import { useEffect, useState } from "react";

type Mode = "auto" | "light" | "dark";
const NEXT: Record<Mode, Mode> = { auto: "light", light: "dark", dark: "auto" };
const LABEL: Record<Mode, string> = { auto: "Tema: automático", light: "Tema: claro", dark: "Tema: oscuro" };

/** Automático (sigue al sistema) → claro → oscuro. */
export default function ThemeToggle() {
  const [mode, setMode] = useState<Mode>("auto");
  useEffect(() => {
    const t = localStorage.getItem("qv-theme");
    if (t === "light" || t === "dark") setMode(t);
  }, []);
  const cycle = () => {
    const m = NEXT[mode];
    setMode(m);
    if (m === "auto") {
      localStorage.removeItem("qv-theme");
      delete document.documentElement.dataset.theme;
    } else {
      localStorage.setItem("qv-theme", m);
      document.documentElement.dataset.theme = m;
    }
  };
  return (
    <button onClick={cycle} title={LABEL[mode]} aria-label={LABEL[mode]}
      className="glass grid h-9 w-9 place-items-center rounded-full text-muted transition hover:text-fg active:scale-95">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        {mode === "light" && (<><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>)}
        {mode === "dark" && <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />}
        {mode === "auto" && (<><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" /></>)}
      </svg>
    </button>
  );
}
