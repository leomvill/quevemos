"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/cartelera", label: "Cartelera", icon: "M3 7h18v12H3zM3 11h18M7 7V4M17 7V4M8 15h3" },
  { href: "/party", label: "Party", icon: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 20a6.5 6.5 0 0 0-3-5.5" },
  // Elegir va al centro de la barra
  { href: "/", label: "Elegir", icon: "M4 6h16M7 12h10M10 18h4" },
  { href: "/creditos", label: "Créditos", icon: "M4 8h16v11H4zM4 8l3-4M10 8l3-4M16 8l3-4" },
  // asiento de cine
  { href: "/sala", label: "Sala", icon: "M6 12V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v6M4 11a1 1 0 0 1 2 0v3h12v-3a1 1 0 0 1 2 0v5H4zM7 16v4M17 16v4" },
];

const useActive = () => {
  const path = usePathname();
  return (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
};

/** Pestañas bajo la barra superior (en pantallas grandes), subrayadas como en X. */
export default function NavLinks() {
  const isOn = useActive();
  return (
    <nav className="flex text-sm font-semibold">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href}
          className={`relative flex-1 py-3 text-center transition ${isOn(l.href) ? "text-fg" : "text-muted hover:text-fg"}`}>
          {l.label}
          {isOn(l.href) && <span className="absolute bottom-0 left-1/2 h-[3px] w-12 -translate-x-1/2 rounded-full bg-accent" />}
        </Link>
      ))}
    </nav>
  );
}

/** Barra de pestañas para móvil: una burbuja flotante y traslúcida que deja ver lo de atrás. */
export function MobileTabBar() {
  const isOn = useActive();
  return (
    <nav className="glass fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex justify-around rounded-full px-1.5 py-1.5 md:hidden">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href}
          className={`flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold transition ${isOn(l.href) ? "bg-accent/15 text-accent" : "text-muted"}`}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d={l.icon} />
          </svg>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
