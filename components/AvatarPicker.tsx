"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveAvatar } from "@/app/actions";
import { AVATAR_ICONS } from "@/lib/themes";
import Avatar from "./Avatar";

/** Foto de perfil: tu foto de Letterboxd (se lee al sincronizar) o un ícono. */
export default function AvatarPicker({ avatarUrl, avatarIcon, name, hasLetterboxd }:
  { avatarUrl: string | null; avatarIcon: string | null; name: string | null; hasLetterboxd: boolean }) {
  const router = useRouter();
  const [choice, setChoice] = useState(avatarIcon || "letterboxd");
  const [pending, start] = useTransition();
  const pick = (c: string) => {
    setChoice(c);
    start(async () => {
      await saveAvatar(c);
      router.refresh();
    });
  };
  const opt = "grid h-12 w-12 place-items-center rounded-full transition active:scale-95";
  const ring = (on: boolean) => (on ? "ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface)]" : "");
  return (
    <section className="card space-y-4 p-5">
      <div className="flex items-center gap-4">
        <Avatar user={{ name, avatarUrl, avatarIcon: choice }} size={64} />
        <div>
          <h2 className="font-display text-2xl">Foto de perfil</h2>
          <p className="text-sm text-muted">{pending ? "Guardando…" : "Usa tu foto de Letterboxd o elige un ícono."}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => pick("letterboxd")} className={`${opt} ${ring(choice === "letterboxd")}`}
          title={avatarUrl ? "Tu foto de Letterboxd" : "Tu foto de Letterboxd (aparece al sincronizar)"}>
          <Avatar user={{ name, avatarUrl, avatarIcon: null }} size={48} />
        </button>
        {AVATAR_ICONS.map((i) => (
          <button key={i} type="button" onClick={() => pick(i)} className={`${opt} bg-surface-2 text-2xl ${ring(choice === i)}`}>
            {i}
          </button>
        ))}
      </div>
      {!avatarUrl && (
        <p className="text-xs text-muted">
          {hasLetterboxd
            ? "Tu foto de Letterboxd aparece aquí después de la próxima sincronización, si tienes una."
            : "Vincula tu usuario de Letterboxd para usar tu foto."}
        </p>
      )}
    </section>
  );
}
