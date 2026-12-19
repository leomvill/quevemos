"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Elegir", icon: "M4 6h16M7 12h10M10 18h4" },
  { href: "/ruleta", label: "Ruleta", icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 5v4l3 2" },
  { href: "/party", label: "Party", icon: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 20a6.5 6.5 0 0 0-3-5.5" },
  { href: "/creditos", label: "Créditos", icon: "M4 8h16v11H4zM4 8l3-4M10 8l3-4M16 8l3-4" },
  { href: "/resumen", label: "Resumen", icon: "M5 20V10M12 20V4M19 20v-7" },
];

const useActive = () => {
  const path = usePathname();
  return (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
};

export default function NavLinks() {
  const isOn = useActive();
  return (
    <nav className="flex gap-1 text-sm">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href}
          className={`rounded-full px-3.5 py-1.5 transition ${isOn(l.href)
            ? "bg-accent/15 font-semibold text-fg shadow-[inset_0_1px_0_var(--gloss)]"
            : "text-muted hover:text-fg"}`}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

/** Barra de pestañas flotante para móvil. */
export function MobileTabBar() {
  const isOn = useActive();
  return (
    <nav className="glass fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex justify-around rounded-full px-2 py-1.5 md:hidden">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href}
          className={`flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 text-[10px] font-medium transition ${isOn(l.href) ? "bg-accent/15 text-accent" : "text-muted"}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d={l.icon} />
          </svg>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
