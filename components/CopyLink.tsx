"use client";
import { useState } from "react";

export default function CopyLink({ text, label = "Copiar link" }: { text?: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="btn-ghost px-4 py-2 text-sm"
      onClick={async () => {
        const value = text ?? window.location.href.split("?")[0];
        try {
          if (navigator.share && /Mobi/i.test(navigator.userAgent)) await navigator.share({ url: value });
          else await navigator.clipboard.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch {}
      }}>
      {done ? "✓ Copiado" : `🔗 ${label}`}
    </button>
  );
}
