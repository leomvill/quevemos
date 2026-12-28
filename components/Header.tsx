import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import SyncStatus from "./SyncStatus";
import NavLinks, { MobileTabBar } from "./NavLinks";
import ThemeToggle from "./ThemeToggle";
import Logo from "./Logo";
import BackButton from "./BackButton";

export default async function Header() {
  const user = await getCurrentUser();
  const initial = (user?.name || user?.email || "?").trim()[0]?.toUpperCase();
  return (
    <>
      <header className="sticky top-0 z-30 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
        <div className="glass mx-auto flex max-w-7xl items-center gap-3 rounded-full py-2 pl-3 pr-2 sm:pl-4 sm:gap-6">
          {user && <BackButton />}
          <Link href="/" className="flex items-center gap-2 font-display text-xl tracking-tight sm:text-2xl" aria-label="Qué vemos, inicio">
            <Logo size={34} className="-my-1 shrink-0" />
            <span>qué<span className="bg-gradient-to-r from-accent to-accent-2 bg-clip-text text-transparent">·</span>vemos</span>
          </Link>
          {user && (
            <div className="hidden md:block">
              <NavLinks />
            </div>
          )}
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {user ? (
              <>
                <SyncStatus
                  hasUsername={Boolean(user.letterboxdUsername)}
                  username={user.letterboxdUsername}
                  lastSyncedAt={user.lastSyncedAt?.toISOString() ?? null}
                  lastError={user.lastSyncError}
                />
                <ThemeToggle />
                <Link href="/perfil" title="Tu cuenta"
                  className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-accent to-accent-2 font-display text-sm text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.4)]">
                  {initial}
                </Link>
              </>
            ) : (
              <>
                <ThemeToggle />
                <Link href="/login" className="btn-ghost hidden px-4 py-1.5 text-sm sm:inline-flex">Entrar</Link>
                <Link href="/registro" className="btn px-4 py-1.5 text-sm">Crear cuenta</Link>
              </>
            )}
          </div>
        </div>
      </header>
      {user && <MobileTabBar />}
    </>
  );
}
