"use client";
import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

/**
 * Botón de regresar en la barra superior. Solo aparece en pantallas a las que se llega desde otra
 * (ficha de película, de persona, una party, tu perfil); en las demás ocupa su lugar tu foto de perfil.
 * Si no hay pantalla anterior dentro de la app (p. ej. abriste un enlace directo), lleva a la sección madre.
 */
const RULES: { test: RegExp; parent: string }[] = [
  { test: /^\/pelicula\/[^/]+/, parent: "/" },
  { test: /^\/sala\/pelicula\/[^/]+/, parent: "/sala?vista=descubrir" },
  { test: /^\/persona\/[^/]+/, parent: "/creditos" },
  { test: /^\/party\/[^/]+/, parent: "/party" },
  { test: /^\/perfil/, parent: "/" },
];

const KEY = "qv-nav";
const readStack = (): string[] => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
};

export default function BackButton({ fallback = null }: { fallback?: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  // Lleva la cuenta de las pantallas visitadas en esta pestaña, para saber si hay a dónde regresar.
  useEffect(() => {
    const st = readStack();
    if (st.at(-1) === path) return;
    if (st.at(-2) === path) st.pop();
    else st.push(path);
    try {
      sessionStorage.setItem(KEY, JSON.stringify(st.slice(-50)));
    } catch {}
  }, [path]);
  const rule = RULES.find((r) => r.test.test(path));
  if (!rule) return <>{fallback}</>;
  const goBack = () => (readStack().length > 1 ? router.back() : router.push(rule.parent));
  return (
    <button onClick={goBack} aria-label="Regresar" title="Regresar"
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface-2 text-fg ring-1 ring-line transition hover:text-accent active:scale-95">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 5l-7 7 7 7" />
      </svg>
    </button>
  );
}
