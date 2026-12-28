import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getPartyFilms } from "@/lib/films";
import { filtersFromParams } from "@/lib/filters";
import { getPartyForViewer } from "@/lib/party";
import { deleteParty } from "@/app/actions";
import Explorer from "@/components/Explorer";
import PartySync from "@/components/PartySync";
import PartyForm from "@/components/PartyForm";
import CopyLink from "@/components/CopyLink";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const found = await getPartyForViewer(id, user.id);
  if (!found) notFound();
  const { party, isOwner } = found;
  const films = await getPartyFilms(party.id, user);
  const errors = (party.memberErrors as Record<string, string>) ?? {};
  const counts = Object.fromEntries(party.members.map((m) => [m, films.filter((f) => f.owners?.includes(m)).length]));
  // Quien no se pudo leer (y no aporta películas) no cuenta para "en común".
  const active = party.members.filter((m) => !errors[m] || counts[m] > 0);
  const common = active.length > 1 ? films.filter((f) => (f.owners?.length ?? 0) >= active.length).length : 0;
  const initial = filtersFromParams(await searchParams);
  if (!(await searchParams).orden) initial.sort = "watchlist"; // = más coincidencias primero

  return (
    <div className="space-y-6">
      <div>
        <Link href="/party" className="text-sm text-muted hover:text-fg">← Mis parties</Link>
        <p className="label mt-3">{party.mode === "lista" ? `📝 Lista compartida · “${party.listSlug}”` : "🔀 Watchlists fusionadas"}</p>
        <h1 className="font-display text-3xl tracking-tight sm:text-5xl">{party.name}</h1>
        <p className="mt-2 text-muted">
          {films.length} películas · <span className="text-fg">🤝 {common} en común</span> entre las {active.length} personas
        </p>
      </div>

      <div className="chip-row">
        {party.members.map((m) => (
          <a key={m} href={`https://letterboxd.com/${m}/${party.mode === "lista" && party.listSlug ? `list/${party.listSlug}/` : "watchlist/"}`}
            target="_blank" rel="noreferrer" className="chip" title={errors[m] ?? `Ver en Letterboxd`}>
            <span className={errors[m] ? "text-danger" : ""}>{errors[m] ? "⚠️" : "●"}</span> @{m}
            <span className="opacity-60">{counts[m]}</span>
          </a>
        ))}
      </div>

      {Object.keys(errors).length > 0 && (
        <div className="card space-y-1 border-danger/40 p-4 text-sm">
          <p className="font-semibold text-danger">No se pudo leer a {Object.keys(errors).length === 1 ? "una persona" : "algunas personas"}:</p>
          {Object.entries(errors).map(([m, e]) => (
            <p key={m} className="text-muted">@{m}: {e}</p>
          ))}
        </div>
      )}

      {party.mode === "lista" && (
        <div className="card p-4 text-sm text-muted">
          📝 Cada persona crea en Letterboxd una lista <strong className="text-fg">pública</strong> llamada{" "}
          <strong className="text-fg">“{party.name}”</strong> (o cualquier nombre cuyo link termine en{" "}
          <span className="font-mono text-fg">/list/{party.listSlug}/</span>) y agrega ahí las películas que propone.
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <PartySync id={party.id} canSync={isOwner} />
        <CopyLink label="Compartir" />
      </div>

      <Explorer
        films={films}
        initial={initial}
        basePath={`/party/${party.id}`}
        party={{ members: active }}
        hasServices={(user.services as unknown[]).length > 0}
        serviceLogos={Object.fromEntries(((user.services as { name: string; logo: string }[]) ?? []).map((x) => [x.name, x.logo]))}
        empty={
          <div className="card p-8 text-center text-muted">
            {isOwner ? "Juntando las películas… si tarda, toca “Actualizar”." : "Esta party aún no tiene películas."}
          </div>
        }
      />

      {isOwner && (
        <details className="card p-5">
          <summary className="cursor-pointer font-semibold">⚙️ Editar party</summary>
          <div className="mt-5 max-w-2xl">
            <PartyForm myUsername={user.letterboxdUsername} initial={party} />
            <form action={deleteParty} className="mt-6 border-t border-line pt-4">
              <input type="hidden" name="id" value={party.id} />
              <button className="text-sm text-danger underline">Borrar esta party</button>
            </form>
          </div>
        </details>
      )}
    </div>
  );
}
