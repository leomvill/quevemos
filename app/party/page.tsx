import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import PartyForm from "@/components/PartyForm";

export default async function Page() {
  const user = await requireUser();
  const parties = await prisma.party.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { items: true } } },
  });
  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-3xl tracking-tight sm:text-4xl">Party</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Para ver algo en grupo: junta las watchlists de tus amigos (o una lista que armen juntos en Letterboxd) y
          encuentren lo que tienen en común.
        </p>
      </div>

      {parties.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {parties.map((p) => (
            <Link key={p.id} href={`/party/${p.id}`} className="card block p-5 transition hover:-translate-y-0.5">
              <p className="label">{p.mode === "lista" ? "📝 Lista compartida" : "🔀 Watchlists fusionadas"}</p>
              <h2 className="font-display text-2xl leading-tight">{p.name}</h2>
              <p className="mt-2 text-sm text-muted">
                {p.members.length} personas · {p._count.items} películas
              </p>
              <p className="mt-1 truncate text-xs text-muted/80">{p.members.map((m) => "@" + m).join(" · ")}</p>
            </Link>
          ))}
        </div>
      )}

      <section className="card max-w-2xl p-6">
        <h2 className="mb-5 font-display text-2xl">Nueva party</h2>
        <PartyForm myUsername={user.letterboxdUsername} />
      </section>
    </div>
  );
}
