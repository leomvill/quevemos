import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", axes: ["opsz"] });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Qué vemos — tu watchlist de Letterboxd, filtrada",
  description:
    "Conecta tu watchlist de Letterboxd y elige qué ver según el tiempo que tienes, el ánimo, el género, la década, el director o el director de fotografía.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${fraunces.variable} ${inter.variable}`}>
      <body className="min-h-screen antialiased">
        <Header />
        <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6">{children}</main>
        <footer className="mx-auto max-w-7xl px-4 pb-10 text-xs text-muted sm:px-6">
          Datos de películas y personas: <a className="underline" href="https://www.themoviedb.org/">TMDB</a>. Este
          producto usa la API de TMDB pero no está avalado ni certificado por TMDB. Disponibilidad en plataformas:
          JustWatch vía TMDB. No afiliado a Letterboxd.
        </footer>
      </body>
    </html>
  );
}
