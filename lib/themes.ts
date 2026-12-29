/** Temas de Spool. Cada uno cambia toda la app, incluido el color del logo (ver globals.css). */
export const THEMES = [
  { id: "plata", logoFilter: "none", name: "Plata holográfica", bg: "#101116", panel: "#1a1b22", ink: "#f4f5fa", accent: "#c8d0dc",
    swatch: "conic-gradient(#c8d0dc,#a99bce,#f3c4e4,#a4f0e8,#c8d0dc)" },
  { id: "negro", logoFilter: "saturate(1.35)", name: "Negro puro", bg: "#000000", panel: "#121212", ink: "#ffffff", accent: "#b9a8ff",
    swatch: "conic-gradient(#9be7ff,#b9a8ff,#ff9bd6,#ffe39b,#9bffd4,#9be7ff)" },
  { id: "acido", logoFilter: "hue-rotate(210deg) saturate(2)", name: "Verde ácido", bg: "#10150b", panel: "#1a2112", ink: "#f2ffe0", accent: "#b6f23a",
    swatch: "conic-gradient(#e9ffb0,#b6f23a,#80a52b,#d9ff65,#e9ffb0)" },
  { id: "rojo", logoFilter: "hue-rotate(135deg) saturate(2)", name: "Rojo y ámbar", bg: "#140707", panel: "#221010", ink: "#fff1e6", accent: "#ff8a3d",
    swatch: "conic-gradient(#ffd39a,#ff6b2c,#c4281f,#ffb347,#ffd39a)" },
  { id: "claro", logoFilter: "saturate(1.6) contrast(1.1)", name: "Claro", bg: "#f5f5f7", panel: "#ffffff", ink: "#111114", accent: "#6a5acd",
    swatch: "conic-gradient(#f5f5f7,#c8d0dc,#a99bce,#f3c4e4,#f5f5f7)" },
  { id: "medianoche", logoFilter: "hue-rotate(-40deg) saturate(1.6)", name: "Medianoche", bg: "#0a0f1f", panel: "#131a2e", ink: "#eaf0ff", accent: "#7aa2ff",
    swatch: "conic-gradient(#7aa2ff,#5ee0ff,#b8ccff,#7aa2ff)" },
  { id: "neon", logoFilter: "hue-rotate(40deg) saturate(2.2)", name: "Rosa neón", bg: "#0d0610", panel: "#1a0c1f", ink: "#ffeefe", accent: "#ff4fd8",
    swatch: "conic-gradient(#ff4fd8,#8b5cff,#ffb3f0,#ff4fd8)" },
  { id: "oceano", logoFilter: "hue-rotate(-80deg) saturate(1.8)", name: "Océano", bg: "#04141a", panel: "#0b2129", ink: "#e6fbff", accent: "#3fe0c5",
    swatch: "conic-gradient(#3fe0c5,#2aa6d9,#a8f0e6,#3fe0c5)" },
  { id: "sepia", logoFilter: "sepia(0.8) saturate(1.4) hue-rotate(-10deg)", name: "Cuarto oscuro", bg: "#17120c", panel: "#221a12", ink: "#f6ead8", accent: "#e0b878",
    swatch: "conic-gradient(#e0b878,#b07a4a,#f2d6a8,#e0b878)" },
  { id: "grafito", logoFilter: "grayscale(1) contrast(1.2) brightness(1.1)", name: "Grafito", bg: "#18181b", panel: "#222226", ink: "#f2f2f3", accent: "#e5e5e7",
    swatch: "conic-gradient(#f2f2f3,#9a9aa2,#52525b,#f2f2f3)" },
  { id: "papel", logoFilter: "hue-rotate(135deg) saturate(2.2) contrast(1.15)", name: "Papel", bg: "#f6f1e7", panel: "#fffaf0", ink: "#2a2118", accent: "#b5562f",
    swatch: "conic-gradient(#f6f1e7,#e8c9a0,#d9925b,#b5562f,#f6f1e7)" },
  { id: "lavanda", logoFilter: "saturate(2.2) contrast(1.25) brightness(0.92)", name: "Lavanda", bg: "#f4f1fb", panel: "#ffffff", ink: "#1d1730", accent: "#7b5cff",
    swatch: "conic-gradient(#f4f1fb,#c9bdf5,#7b5cff,#e07bc2,#f4f1fb)" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];
export const THEME_IDS = THEMES.map((t) => t.id) as readonly string[];
export const isTheme = (v: unknown): v is ThemeId => typeof v === "string" && THEME_IDS.includes(v);

/** Íconos para el perfil cuando no quieres usar tu foto de Letterboxd. */
export const AVATAR_ICONS = ["🎬", "🍿", "🎞️", "📽️", "🎥", "🎟️", "⭐", "🌙", "👁️", "🦉", "🐶", "🌵"] as const;
