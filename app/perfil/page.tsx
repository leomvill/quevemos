import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { logout, retryFailed } from "@/app/actions";
import { CsvImport, ProfileForm, SyncNowButton } from "@/components/ProfileForm";
import ServicesPicker from "@/components/ServicesPicker";
import ThemePicker from "@/components/ThemePicker";
import AvatarPicker from "@/components/AvatarPicker";
import type { Service } from "@/lib/films";

export default async function Page() {
  const user = await requireUser();
  const [total, failed] = await Promise.all([
    prisma.watchlistItem.count({ where: { userId: user.id } }),
    prisma.film.findMany({
      where: { enrichError: { not: null }, watchlistItems: { some: { userId: user.id } } },
      select: { id: true, title: true, year: true, enrichError: true },
    }),
  ]);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="font-display text-3xl tracking-tight sm:text-4xl">Tu cuenta</h1>
      <AvatarPicker avatarUrl={user.avatarUrl} avatarIcon={user.avatarIcon} name={user.name} hasLetterboxd={Boolean(user.letterboxdUsername)} />
      <ThemePicker initial={user.theme} />
      <ProfileForm name={user.name ?? ""} letterboxd={user.letterboxdUsername ?? ""} region={user.region} />
      <ServicesPicker initial={(user.services as Service[]) ?? []} region={user.region} />

      <div className="card space-y-3 p-5">
        <h2 className="font-display text-2xl">Sincronización</h2>
        <p className="text-sm text-muted">
          {total} películas en tu watchlist.{" "}
          {user.lastSyncedAt ? `Última lectura: ${user.lastSyncedAt.toLocaleString("es")}.` : "Aún no se ha sincronizado."}
        </p>
        {user.lastSyncError && <p className="text-sm text-danger">Último error: {user.lastSyncError}</p>}
        <div className="flex flex-wrap gap-2">
          {user.letterboxdUsername && <SyncNowButton />}
          {failed.length > 0 && (
            <form action={retryFailed}>
              <button className="btn-ghost">Reintentar {failed.length} sin datos</button>
            </form>
          )}
        </div>
        {failed.length > 0 && (
          <details className="text-sm text-muted">
            <summary className="cursor-pointer">Películas sin datos de TMDB</summary>
            <ul className="mt-2 space-y-1">
              {failed.map((f) => (
                <li key={f.id}>{f.title} {f.year ? `(${f.year})` : ""} — {f.enrichError}</li>
              ))}
            </ul>
          </details>
        )}
      </div>

      <CsvImport />

      <form action={logout}>
        <button className="text-sm text-danger underline">Cerrar sesión</button>
      </form>
      <p className="text-xs text-muted">Correo: {user.email}</p>
    </div>
  );
}
