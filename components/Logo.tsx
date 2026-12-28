"use client";
import { useId } from "react";

/**
 * Logo de Qué vemos: un ojo cuyo contorno es una tira de película (con perforaciones)
 * y cuyo iris es un carrete de 35 mm. Con `spin`, el carrete gira (se usa en la pantalla de carga).
 */
export default function Logo({ size = 32, spin = false, className = "" }: { size?: number; spin?: boolean; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <EyeDefs id={id} />
      <EyeShapes id={id} spin={spin} />
    </svg>
  );
}

/** Perforaciones de la tira: [x, y, ángulo], calculadas a lo largo de las curvas del ojo. */
const HOLES: [number, number, number][] = [[13.01, 24.53, -34.5], [15.88, 22.71, -30.3], [18.88, 21.12, -25.4], [22.02, 19.8, -19.9], [25.27, 18.82, -13.7], [28.61, 18.21, -7.0], [32.0, 18.0, 0.0], [35.39, 18.21, 7.0], [38.73, 18.82, 13.7], [41.98, 19.8, 19.9], [45.12, 21.12, 25.4], [48.12, 22.71, 30.3], [50.99, 24.53, 34.5], [13.01, 39.47, 34.5], [15.88, 41.29, 30.3], [18.88, 42.88, 25.4], [22.02, 44.2, 19.9], [25.27, 45.18, 13.7], [28.61, 45.79, 7.0], [32.0, 46.0, 0.0], [35.39, 45.79, -7.0], [38.73, 45.18, -13.7], [41.98, 44.2, -19.9], [45.12, 42.88, -25.4], [48.12, 41.29, -30.3], [50.99, 39.47, -34.5], [15.72, 26.28, -27.7], [18.78, 24.82, -23.1], [21.97, 23.62, -17.9], [25.25, 22.73, -12.3], [28.61, 22.18, -6.2], [32.0, 22.0, 0.0], [35.39, 22.18, 6.2], [38.75, 22.73, 12.3], [42.03, 23.62, 17.9], [45.22, 24.82, 23.1], [48.28, 26.28, 27.7], [15.72, 37.72, 27.7], [18.78, 39.18, 23.1], [21.97, 40.38, 17.9], [25.25, 41.27, 12.3], [28.61, 41.82, 6.2], [32.0, 42.0, 0.0], [35.39, 41.82, -6.2], [38.75, 41.27, -12.3], [42.03, 40.38, -17.9], [45.22, 39.18, -23.1], [48.28, 37.72, -27.7]];

export function EyeDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-band`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#3b97d3" />
        <stop offset="0.5" stopColor="#0d5b8c" />
        <stop offset="1" stopColor="#8a67a3" />
      </linearGradient>
      <radialGradient id={`${id}-iris`} cx="0.38" cy="0.32" r="0.8">
        <stop offset="0" stopColor="#eef7fc" />
        <stop offset="0.5" stopColor="#a9d3ee" />
        <stop offset="1" stopColor="#2f86c2" />
      </radialGradient>
      {/* Tira de película: el contorno del ojo con dos filas de perforaciones caladas */}
      <mask id={`${id}-filmmask`} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
        <path d="M1 32 Q32 0 63 32 Q32 64 1 32 Z M10 32 Q32 16 54 32 Q32 48 10 32 Z" fill="white" fillRule="evenodd" />
        {HOLES.map(([x, y, a], i) => (
          <rect key={i} x={x - 0.8} y={y - 0.7} width="1.6" height="1.4" rx="0.35" transform={`rotate(${a} ${x} ${y})`} fill="black" />
        ))}
      </mask>
      {/* Carrete: disco con cinco ventanas y el eje al centro */}
      <mask id={`${id}-reelmask`} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
        <circle cx="32" cy="32" r="8.6" fill="white" />
        {[0, 72, 144, 216, 288].map((a) => (
          <circle key={a} cx={32 + 4.5 * Math.sin((a * Math.PI) / 180)} cy={32 - 4.5 * Math.cos((a * Math.PI) / 180)} r="1.85" fill="black" />
        ))}
        <circle cx="32" cy="32" r="1.15" fill="black" />
        <circle cx="32" cy="32" r="7.4" fill="none" stroke="black" strokeWidth="0.45" />
      </mask>
    </defs>
  );
}

export function EyeShapes({ id, spin }: { id: string; spin?: boolean }) {
  return (
    <>
      <rect x="0" y="0" width="64" height="64" fill={`url(#${id}-band)`} mask={`url(#${id}-filmmask)`} />
      <g className={spin ? "qv-reel-spin" : undefined}>
        <rect x="23" y="23" width="18" height="18" fill={`url(#${id}-iris)`} mask={`url(#${id}-reelmask)`} />
      </g>
    </>
  );
}
