import "server-only";
import { prisma } from "./db";

export const PARTY_STALE_MS = 30 * 60 * 1000;

/** Limpia una lista de usuarios escrita a mano: comas, espacios, @ y URLs de Letterboxd. */
export function parseMembers(raw: string): string[] {
  return [
    ...new Set(
      raw
        .split(/[\s,;]+/)
        .map((s) => s.trim().toLowerCase().replace(/^https?:\/\/(www\.)?letterboxd\.com\//, "").replace(/\/.*$/, "").replace(/^@/, ""))
        .filter((s) => /^[a-z0-9_]{2,30}$/.test(s)),
    ),
  ];
}

export async function getPartyForViewer(id: string, userId: string) {
  const party = await prisma.party.findUnique({ where: { id }, include: { owner: { select: { name: true, email: true } } } });
  if (!party) return null;
  return { party, isOwner: party.ownerId === userId };
}
