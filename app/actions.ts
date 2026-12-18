"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, destroySession, requireUser } from "@/lib/auth";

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
