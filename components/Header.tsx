import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import SyncStatus from "./SyncStatus";
import NavLinks, { MobileTabBar } from "./NavLinks";
import Logo, { Wordmark } from "./Logo";
import BackButton from "./BackButton";
import Avatar from "./Avatar";

/** Barra superior como en X: tu foto a la izquierda, el logo al centro, la sincronización a la derecha y pestañas debajo. */
export default async function Header() {
  const user = await getCurrentUser();
  return (
    <>
      <header className="topbar sticky top-0 z-30 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto grid h-14 max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 sm:px-6">
          <div className="flex items-center">
            {user && (
              <BackButton
                fallback={
                  <Link href="/perfil" title="Tu cuenta" aria-label="Tu cuenta" className="transition active:scale-95">
                    <Avatar user={user} size={34} />
                  </Link>
                }
              />
            )}
          </div>
          <Link href="/" className="flex items-center gap-1.5" aria-label="Spool, inicio">
            <Logo size={34} shine className="-my-1" />
            <Wordmark className="text-[22px]" />
          </Link>
          <div className="flex items-center justify-end gap-2">
            {user ? (
              <SyncStatus
                hasUsername={Boolean(user.letterboxdUsername)}
                username={user.letterboxdUsername}
                lastSyncedAt={user.lastSyncedAt?.toISOString() ?? null}
                lastError={user.lastSyncError}
              />
            ) : (
              <>
                <Link href="/login" className="hidden px-2 text-sm font-medium text-muted hover:text-fg sm:inline">Entrar</Link>
                <Link href="/registro" className="btn px-4 py-1.5 text-sm">Crear cuenta</Link>
              </>
            )}
          </div>
        </div>
        {user && (
          <div className="mx-auto hidden max-w-3xl md:block">
            <NavLinks />
          </div>
        )}
      </header>
      {user && <MobileTabBar />}
    </>
  );
}
