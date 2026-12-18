"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Elegir" },
  { href: "/ruleta", label: "Ruleta" },
  { href: "/directores", label: "Directores" },
  { href: "/fotografia", label: "Fotografía" },
  { href: "/resumen", label: "Resumen" },
];

export default function NavLinks() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 text-sm">
      {LINKS.map((l) => {
        const on = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-md px-2.5 py-1 transition ${on ? "bg-panel text-paper" : "text-muted hover:text-paper"}`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
