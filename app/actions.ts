"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, destroySession, requireUser } from "@/lib/auth";
import { parseMembers } from "@/lib/party";
import { listSlug } from "@/lib/letterboxd";
import { AVATAR_ICONS, isTheme } from "@/lib/themes";

export type FormState = { error?: string; ok?: string } | undefined;

const credentials = z.object({
  email: z.string().trim().toLowerCase().email("Correo inválido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
});

const lbUser = z
  .string()
  .trim()
  .toLowerCase()
  .transform((s) => s.replace(/^https?:\/\/(www\.)?letterboxd\.com\//, "").replace(/\/.*$/, "").replace(/^@/, ""))
  .refine((s) => s === "" || /^[a-z0-9_]{2,30}$/.test(s), "Usuario de Letterboxd inválido");

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const parsed = credentials.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const lb = lbUser.safeParse(form.get("letterboxd") ?? "");
  if (!lb.success) return { error: lb.error.issues[0].message };
  const { email, password } = parsed.data;
  if (await prisma.user.findUnique({ where: { email } })) return { error: "Ya existe una cuenta con ese correo" };
  const user = await prisma.user.create({
    data: {
      email,
      name: String(form.get("name") ?? "").trim() || null,
      passwordHash: await bcrypt.hash(password, 11),
      letterboxdUsername: lb.data || null,
    },
  });
  await createSession(user.id);
  redirect("/");
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return { error: "Correo o contraseña incorrectos" };
  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const lb = lbUser.safeParse(form.get("letterboxd") ?? "");
  if (!lb.success) return { error: lb.error.issues[0].message };
  const region = String(form.get("region") ?? "EC").toUpperCase().slice(0, 2);
  const changedLb = (lb.data || null) !== user.letterboxdUsername;
  await prisma.user.update({
    where: { id: user.id },
    data: {
      name: String(form.get("name") ?? "").trim() || null,
      letterboxdUsername: lb.data || null,
      region,
      // al cambiar de usuario, fuerza una sincronización inmediata
      ...(changedLb ? { lastSyncedAt: null, lastSyncError: null } : {}),
    },
  });
  revalidatePath("/", "layout");
  return { ok: changedLb && lb.data ? "Guardado. Sincronizando tu watchlist…" : "Guardado" };
}

export async function retryFailed() {
  const user = await requireUser();
  await prisma.film.updateMany({
    where: { enrichError: { not: null }, watchlistItems: { some: { userId: user.id } } },
    data: { enrichError: null, enrichedAt: null },
  });
  revalidatePath("/", "layout");
}

const serviceSchema = z
  .array(z.object({ id: z.number().int().positive(), name: z.string().max(80), logo: z.string().max(200) }))
  .max(60);

export async function saveServices(services: unknown): Promise<FormState> {
  const user = await requireUser();
  const parsed = serviceSchema.safeParse(services);
  if (!parsed.success) return { error: "Selección inválida" };
  await prisma.user.update({ where: { id: user.id }, data: { services: parsed.data } });
  revalidatePath("/", "layout");
  return { ok: "Plataformas guardadas" };
}

/** Guarda el tema para que te siga en todos tus dispositivos. */
export async function saveTheme(theme: string) {
  const user = await requireUser();
  if (!isTheme(theme)) return;
  await prisma.user.update({ where: { id: user.id }, data: { theme } });
}

/** "letterboxd" usa tu foto de Letterboxd; si no, uno de los íconos. */
export async function saveAvatar(choice: string): Promise<FormState> {
  const user = await requireUser();
  const ok = choice === "letterboxd" || (AVATAR_ICONS as readonly string[]).includes(choice);
  if (!ok) return { error: "Opción inválida" };
  await prisma.user.update({ where: { id: user.id }, data: { avatarIcon: choice } });
  revalidatePath("/", "layout");
  return { ok: "Listo" };
}

// ---------- Party ----------

function readPartyForm(form: FormData, ownUsername: string | null) {
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const mode = form.get("mode") === "lista" ? "lista" : "watchlists";
  const members = parseMembers(String(form.get("members") ?? ""));
  if (form.get("includeMe") === "on" && ownUsername && !members.includes(ownUsername)) members.unshift(ownUsername);
  const listName = String(form.get("listName") ?? "").trim();
  const slug = mode === "lista" ? listSlug(listName || name) : null;
  if (!name) return { error: "Ponle un nombre a la party" };
  if (members.length < 2) return { error: "Agrega al menos dos usuarios de Letterboxd (contándote)" };
  if (members.length > 12) return { error: "Máximo 12 personas por party" };
  if (mode === "lista" && !slug) return { error: "Escribe el nombre de la lista compartida" };
  return { data: { name, mode, members, listSlug: slug } };
}

export async function createParty(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const r = readPartyForm(form, user.letterboxdUsername);
  if (r.error) return { error: r.error };
  const party = await prisma.party.create({ data: { ...r.data!, ownerId: user.id } });
  redirect(`/party/${party.id}`);
}

export async function updateParty(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = String(form.get("id"));
  const party = await prisma.party.findUnique({ where: { id } });
  if (!party || party.ownerId !== user.id) return { error: "No puedes editar esta party" };
  const r = readPartyForm(form, user.letterboxdUsername);
  if (r.error) return { error: r.error };
  await prisma.party.update({ where: { id }, data: { ...r.data!, lastSyncedAt: null } });
  revalidatePath(`/party/${id}`);
  return { ok: "Guardado. Actualizando…" };
}

export async function deleteParty(form: FormData) {
  const user = await requireUser();
  await prisma.party.deleteMany({ where: { id: String(form.get("id")), ownerId: user.id } });
  redirect("/party");
}
