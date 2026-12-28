import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La ruleta se quitó (la página principal ya elige al azar): los enlaces viejos van a la cartelera.
  async redirects() {
    return [
      { source: "/ruleta", destination: "/cartelera", permanent: false },
      // Resumen ahora es Mi Sala
      { source: "/resumen", destination: "/sala", permanent: false },
    ];
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "image.tmdb.org" }],
  },
};

export default nextConfig;
