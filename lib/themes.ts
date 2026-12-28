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
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];
export const THEME_IDS = THEMES.map((t) => t.id) as readonly string[];
export const isTheme = (v: unknown): v is ThemeId => typeof v === "string" && THEME_IDS.includes(v);

/** Íconos para el perfil cuando no quieres usar tu foto de Letterboxd. */
export const AVATAR_ICONS = ["🎬", "🍿", "🎞️", "📽️", "🎥", "🎟️", "⭐", "🌙", "👁️", "🦉", "🐶", "🌵"] as const;
