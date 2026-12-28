import type { Metadata, Viewport } from "next";
import { Inter, Nunito } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";

const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", weight: ["600", "700", "800", "900"] });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  applicationName: "Qué vemos",
  // En el iPhone, al agregarla a la pantalla de inicio se abre a pantalla completa, como app.
  appleWebApp: { capable: true, title: "Qué vemos", statusBarStyle: "black-translucent" },
  title: "Qué vemos — tu watchlist de Letterboxd, filtrada",
  description:
    "Conecta tu watchlist de Letterboxd y elige qué ver según el tiempo que tienes, el ánimo, el género, la década, el director o el director de fotografía.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#07070d" },
    { media: "(prefers-color-scheme: light)", color: "#f2f7fb" },
  ],
};

// Aplica el tema guardado antes de pintar, para que no parpadee.
const themeScript = `try{var t=localStorage.getItem("qv-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${nunito.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen antialiased">
        <Header />
        <main className="mx-auto max-w-7xl px-4 pb-32 pt-6 sm:px-6 md:pb-20">{children}</main>
        <footer className="mx-auto max-w-7xl px-4 pb-28 text-xs text-muted sm:px-6 md:pb-10">
          Datos de películas y personas: <a className="underline" href="https://www.themoviedb.org/">TMDB</a>. Este
          producto usa la API de TMDB pero no está avalado ni certificado por TMDB. Disponibilidad en plataformas:
          JustWatch vía TMDB. No afiliado a Letterboxd.
        </footer>
      </body>
    </html>
  );
}
