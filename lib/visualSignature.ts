// "Firma visual": pistas de formato y estilo a partir de las palabras clave de TMDB (en inglés).
// TMDB no guarda el formato de filmación, así que es aproximado: solo cuenta lo que alguien etiquetó.
export const SIGNATURES: { id: string; label: string; emoji: string; test: RegExp }[] = [
  { id: "bn", label: "Blanco y negro", emoji: "🖤", test: /black and white|black-and-white|monochrome/ },
  { id: "imax", label: "IMAX", emoji: "🟦", test: /\bimax\b/ },
  { id: "70mm", label: "70 mm", emoji: "🎞️", test: /\b(70|65) ?mm\b/ },
  { id: "35mm", label: "35 mm / filmada en película", emoji: "📽️", test: /\b35 ?mm\b|shot on film|celluloid/ },
  { id: "16mm", label: "16 mm", emoji: "📼", test: /\b(super )?16 ?mm\b/ },
  { id: "wide", label: "Formato panorámico", emoji: "↔️", test: /widescreen|cinemascope|anamorphic|scope format/ },
  { id: "digital", label: "Cine digital", emoji: "💾", test: /shot on digital|digital cinematography|shot on (an )?iphone/ },
  { id: "take", label: "Plano secuencia", emoji: "⏺️", test: /one take|single take|long take|oner\b/ },
  { id: "found", label: "Found footage", emoji: "📹", test: /found footage|mockumentary/ },
  { id: "silent", label: "Cine mudo", emoji: "🤫", test: /silent film/ },
  { id: "stop", label: "Stop motion", emoji: "🧸", test: /stop[- ]motion|claymation/ },
  { id: "hand", label: "Cámara en mano", emoji: "✋", test: /handheld camera|shaky cam/ },
];

export function signatureOf(keywords: string[]) {
  const k = keywords.map((x) => x.toLowerCase()).join(" | ");
  return SIGNATURES.filter((s) => s.test.test(k)).map((s) => s.id);
}

/** Época aproximada según el año: antes del 2000 casi todo se filmaba en película. */
export function eraOf(year: number | null) {
  if (!year) return null;
  if (year < 2000) return "Era del fotoquímico";
  if (year < 2013) return "Transición al digital";
  return "Era digital";
}
