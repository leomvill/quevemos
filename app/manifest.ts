import type { MetadataRoute } from "next";

// Para cuando agregas Spool a la pantalla de inicio: se abre como app, con el ícono de la tira holográfica.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Spool",
    short_name: "Spool",
    description: "Elige qué ver de tu watchlist de Letterboxd.",
    start_url: "/",
    display: "standalone",
    background_color: "#101116",
    theme_color: "#101116",
    lang: "es",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
