"use client";
import { useId } from "react";

/**
 * Logo de Qué vemos: un boleto de cine con el signo de pregunta (la app responde "¿qué vemos?").
 * Con `tear`, el talón se dobla por la línea punteada (se usa en la pantalla de carga).
 */
export default function Logo({ size = 32, tear = false, className = "" }: { size?: number; tear?: boolean; className?: string }) {
  const n = useId().replace(/:/g, "");
  const glossAndFill = (
    <>
      <rect width="64" height="64" fill={`url(#${n}-g)`} mask={`url(#${n}-m)`} />
      <rect x="4" y="14" width="56" height="18" rx="7" fill={`url(#${n}-gl)`} mask={`url(#${n}-m)`} />
    </>
  );
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${n}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b97d3" />
          <stop offset="0.5" stopColor="#0d5b8c" />
          <stop offset="1" stopColor="#8a67a3" />
        </linearGradient>
        <linearGradient id={`${n}-gl`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.05" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${n}-m`} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <rect x="4" y="14" width="56" height="36" rx="7" fill="white" />
          <circle cx="4" cy="32" r="5" fill="black" />
          <circle cx="60" cy="32" r="5" fill="black" />
          <line x1="44" y1="17" x2="44" y2="47" stroke="black" strokeWidth="1.6" strokeDasharray="2.2 2.4" strokeLinecap="round" />
          <g transform="translate(24 32.5)">
            <path d="M-5.2 -4.6 C-5.2 -9 -2.6 -11 0.2 -11 C3.4 -11 5.6 -8.9 5.6 -5.8 C5.6 -2.9 3.6 -1.8 2.1 -0.9 C0.9 -0.2 0.6 0.4 0.6 1.8"
              fill="none" stroke="black" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="0.6" cy="7.2" r="2.1" fill="black" />
          </g>
          <circle cx="52" cy="26" r="1.6" fill="black" />
          <circle cx="52" cy="32" r="1.6" fill="black" />
          <circle cx="52" cy="38" r="1.6" fill="black" />
        </mask>
        <clipPath id={`${n}-l`}><rect x="0" y="0" width="44" height="64" /></clipPath>
        <clipPath id={`${n}-r`}><rect x="44" y="0" width="20" height="64" /></clipPath>
      </defs>
      <g transform="rotate(-8 32 32)">
        <g clipPath={`url(#${n}-l)`}>{glossAndFill}</g>
        <g className={tear ? "qv-tear" : undefined}>
          <g clipPath={`url(#${n}-r)`}>{glossAndFill}</g>
        </g>
      </g>
    </svg>
  );
}
