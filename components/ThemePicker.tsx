"use client";
import { useEffect, useState, useTransition, type CSSProperties } from "react";
import { THEMES, isTheme, type ThemeId } from "@/lib/themes";
import { saveTheme } from "@/app/actions";
import Logo from "./Logo";

export const THEME_KEY = "spool-theme";

/** Elige el tema de Spool: una cuadrícula compacta de muestras. Cambia toda la app al instante, logo incluido. */
export default function ThemePicker({ initial }: { initial: string | null }) {
  const [current, setCurrent] = useState<ThemeId | null>(isTheme(initial) ? initial : null);
  const [, start] = useTransition();
  useEffect(() => {
    const t = document.documentElement.dataset.theme;
    if (isTheme(t)) setCurrent(t);
  }, []);
  const pick = (id: ThemeId) => {
    setCurrent(id);
    document.documentElement.dataset.theme = id;
    try {
      localStorage.setItem(THEME_KEY, id);
    } catch {}
    start(() => saveTheme(id));
  };
  const name = THEMES.find((t) => t.id === current)?.name ?? "Automático";
  return (
    <section className="card space-y-4 p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-2xl">Tema</h2>
        <p className="text-sm text-muted">{name}</p>
      </div>
      <div className="grid grid-cols-6 gap-2.5 sm:grid-cols-12">
        {THEMES.map((t) => {
          const on = current === t.id;
          return (
            <button key={t.id} type="button" onClick={() => pick(t.id)} aria-pressed={on} title={t.name} aria-label={t.name}
              style={{ background: t.bg, "--logo-filter": t.logoFilter } as CSSProperties}
              className={`relative grid aspect-square place-items-center rounded-2xl transition active:scale-95 ${on ? "ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface)]" : "ring-1 ring-black/15"}`}>
              <Logo size={28} />
              <i className="absolute bottom-1 right-1 h-2.5 w-2.5 rounded-full" style={{ background: t.accent }} />
            </button>
          );
        })}
      </div>
    </section>
  );
}
