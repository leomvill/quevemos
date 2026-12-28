import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import { getCurrentUser } from "@/lib/auth";
import { isTheme } from "@/lib/themes";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", weight: ["400", "500", "600", "700", "800"] });

export const metadata: Metadata = {
  applicationName: "Spool",
  // En el iPhone, al agregarla a la pantalla de inicio se abre a pantalla completa, como app.
  appleWebApp: { capable: true, title: "Spool", statusBarStyle: "black-translucent" },
  title: "Spool — tu watchlist de Letterboxd, filtrada",
  description:
    "Conecta tu watchlist de Letterboxd y elige qué ver según el tiempo que tienes, el ánimo, el género, la década, el director o el director de fotografía.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#101116" },
    { media: "(prefers-color-scheme: light)", color: "#f5f5f7" },
  ],
};

// Aplica el tema antes de pintar, para que no parpadee. El de tu cuenta manda; si no hay sesión, el de este dispositivo.
// Los valores viejos de la versión anterior (claro/oscuro) pasan a Claro y Plata holográfica.
const themeScript = `try{var d=document.documentElement,k="spool-theme",ok=["plata","negro","acido","rojo","claro"];if(d.dataset.theme){localStorage.setItem(k,d.dataset.theme)}else{var t=localStorage.getItem(k);if(!t){var o=localStorage.getItem("qv-theme");t=o==="light"?"claro":o==="dark"?"plata":null}if(ok.indexOf(t)>=0)d.dataset.theme=t}}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const saved = user?.theme;
  const theme = isTheme(saved) ? saved : undefined;
  return (
    <html lang="es" className={inter.variable} data-theme={theme} suppressHydrationWarning>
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
