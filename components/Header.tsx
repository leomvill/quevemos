import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import SyncStatus from "./SyncStatus";
import NavLinks from "./NavLinks";

export default async function Header() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-ink/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/" className="font-serif text-2xl italic tracking-tight">
          qué<span className="text-amber">·</span>vemos
        </Link>
        {user ? (
          <>
            <NavLinks />
            <div className="ml-auto flex items-center gap-4">
              <SyncStatus
                hasUsername={Boolean(user.letterboxdUsername)}
                username={user.letterboxdUsername}
                lastSyncedAt={user.lastSyncedAt?.toISOString() ?? null}
                lastError={user.lastSyncError}
              />
              <Link href="/perfil" className="text-sm text-muted hover:text-paper">
                {user.name || user.email.split("@")[0]}
              </Link>
            </div>
          </>
        ) : (
          <div className="ml-auto flex gap-3 text-sm">
            <Link href="/login" className="btn-ghost py-1.5">Entrar</Link>
            <Link href="/registro" className="btn py-1.5">Crear cuenta</Link>
          </div>
        )}
      </div>
    </header>
  );
}
