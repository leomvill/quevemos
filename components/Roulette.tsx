"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import Poster, { fmtRuntime } from "./Poster";
import type { FilmCard } from "@/lib/films";

type Preset = { id: string; label: string; hint: string; test: (f: FilmCard) => boolean };

const PRESETS: Preset[] = [
  { id: "todo", label: "Cualquiera", hint: "Toda tu watchlist", test: () => true },
  { id: "90", label: "Tengo hora y media", hint: "≤ 90 min", test: (f) => !!f.runtime && f.runtime <= 90 },
  { id: "enigma", label: "Algo enigmático", hint: "🌀", test: (f) => f.moods.includes("enigmatica") },
  { id: "reir", label: "Quiero reír", hint: "😂 y ≤ 2 h", test: (f) => f.moods.includes("comedia") && (f.runtime ?? 999) <= 120 },
  { id: "clasico", label: "Un clásico", hint: "Antes de 1970", test: (f) => !!f.year && f.year < 1970 },
  { id: "noche", label: "Noche larga", hint: "> 2 h 30", test: (f) => (f.runtime ?? 0) > 150 },
  { id: "lejos", label: "Viajar lejos", hint: "Ni EE. UU. ni Reino Unido", test: (f) => f.countries.length > 0 && !f.countries.some((c) => c === "US" || c === "GB") },
  { id: "latam", label: "Latinoamericana", hint: "🌎", test: (f) => f.countries.some((c) => ["MX", "AR", "BR", "CL", "CO", "PE", "EC", "UY", "VE", "BO", "PY", "CU", "GT", "DO", "PR", "CR", "PA", "SV", "HN", "NI"].includes(c)) },
  { id: "olvidada", label: "La más olvidada", hint: "El fondo de tu lista", test: () => true },
];

export default function Roulette({ films }: { films: FilmCard[] }) {
  const [preset, setPreset] = useState(PRESETS[0]);
  const [current, setCurrent] = useState<FilmCard | null>(null);
  const [spinning, setSpinning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pool = useMemo(() => {
    const ready = films.filter((f) => !f.pending);
    if (preset.id === "olvidada") {
      const sorted = ready.slice().sort((a, b) => b.position - a.position);
      return sorted.slice(0, Math.max(10, Math.ceil(sorted.length * 0.1)));
    }
    return ready.filter(preset.test);
  }, [films, preset]);

  const spin = () => {
    if (!pool.length || spinning) return;
    setSpinning(true);
    let i = 0;
    const steps = 14;
    const tick = () => {
      setCurrent(pool[Math.floor(Math.random() * pool.length)]);
      i++;
      if (i < steps) timer.current = setTimeout(tick, 35 + i * i * 1.2);
      else setSpinning(false);
    };
    tick();
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div>
        <div className="chip-row">
          {PRESETS.map((p) => (
            <button key={p.id} className="chip" data-on={p.id === preset.id} onClick={() => { setPreset(p); setCurrent(null); }}>
              {p.label} <span className="opacity-60">{p.hint}</span>
            </button>
          ))}
        </div>
        <p className="mt-4 text-sm text-muted">{pool.length} películas en el bombo.</p>
        <button className="btn mt-6 px-10 py-4 text-xl" onClick={spin} disabled={!pool.length || spinning}>
          {spinning ? "Girando…" : current ? "🎲 Otra vez" : "🎲 Girar"}
        </button>
        {current && !spinning && (
          <div className="mt-8">
            <h2 className="font-display text-3xl leading-tight sm:text-4xl">{current.title}</h2>
            <p className="mt-1 text-muted">
              {current.year} · {fmtRuntime(current.runtime)} · {current.directors.map((d) => d.name).join(", ")}
            </p>
            <p className="mt-1 text-sm text-muted">{current.genres.join(" · ")}</p>
            <div className="mt-4 flex gap-2">
              <Link href={`/pelicula/${current.id}`} className="btn-ghost">Ver ficha</Link>
              {current.lbSlug && (
                <a className="btn-ghost" target="_blank" rel="noreferrer" href={`https://letterboxd.com/film/${current.lbSlug}/`}>Letterboxd ↗</a>
              )}
            </div>
          </div>
        )}
      </div>
      <div className={`order-first mx-auto w-44 transition-transform duration-200 sm:w-64 lg:order-none lg:w-full ${spinning ? "scale-95" : ""}`}>
        {current ? <Poster key={current.id} film={current} size="w500" eager /> : (
          <div className="glass flex aspect-[2/3] items-center justify-center rounded-3xl text-6xl">🎬</div>
        )}
      </div>
    </div>
  );
}
