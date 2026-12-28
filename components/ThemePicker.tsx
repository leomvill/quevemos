"use client";
import { useEffect, useState, useTransition, type CSSProperties } from "react";
import { THEMES, isTheme, type ThemeId } from "@/lib/themes";
import { saveTheme } from "@/app/actions";
import Logo from "./Logo";

export const THEME_KEY = "spool-theme";

/** Elige el tema de Spool: cambia toda la app al instante, incluido el logo, y se guarda en tu cuenta. */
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
  return (
    <section className="card space-y-4 p-5">
      <div>
        <h2 className="font-display text-2xl">Tema</h2>
        <p className="text-sm text-muted">Cambia toda la app, incluido el color del logo.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {THEMES.map((t) => {
          const on = current === t.id;
          return (
            <button key={t.id} type="button" onClick={() => pick(t.id)} aria-pressed={on}
              style={{ background: t.bg, color: t.ink, "--logo-filter": t.logoFilter } as CSSProperties}
              className={`relative flex h-28 flex-col justify-between rounded-2xl p-3 text-left transition active:scale-[0.97] ${on ? "ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface)]" : "ring-1 ring-black/10"}`}>
              {/* --logo-filter en el botón hace que el logo de muestra tome los colores de ese tema */}
              <Logo size={40} />
              <span className="flex items-center justify-between gap-2">
                <b className="text-xs font-bold">{t.name}</b>
                <i className="h-5 w-5 shrink-0 rounded-full" style={{ background: t.swatch }} />
              </span>
              {on && (
                <span className="absolute right-2.5 top-2.5 grid h-5 w-5 place-items-center rounded-full text-[11px] font-extrabold" style={{ background: t.accent, color: t.bg }}>
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
