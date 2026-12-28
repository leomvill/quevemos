import type { MetadataRoute } from "next";

// Para cuando agregas Qué vemos a la pantalla de inicio: se abre como app, con el ícono del boleto.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Qué vemos",
    short_name: "Qué vemos",
    description: "Elige qué ver de tu watchlist de Letterboxd.",
    start_url: "/",
    display: "standalone",
    background_color: "#07070d",
    theme_color: "#07070d",
    lang: "es",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
