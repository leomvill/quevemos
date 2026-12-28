import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "crypto";
import { prisma } from "./db";

const COOKIE = "qv_session";
const SESSION_DAYS = 180; // la sesión queda abierta ~6 meses
const RENEW_WHEN_DAYS_LEFT = 150; // y se renueva sola cada vez que entras

const hash = (t: string) => createHash("sha256").update(t).digest("hex");
const days = (n: number) => n * 24 * 60 * 60 * 1000;

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + days(SESSION_DAYS));
  await prisma.session.create({ data: { tokenHash: hash(token), userId, expiresAt } });
  await setCookie(token, expiresAt);
}

async function setCookie(token: string, expiresAt: Date) {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/** Una sola lectura por petición, aunque la pidan el layout, la barra superior y la página. */
export const getCurrentUser = cache(async function getCurrentUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: hash(token) },
    include: { user: true },
  });
  if (!session) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }
  // Renovación deslizante: mientras sigas entrando, nunca caduca.
  if (session.expiresAt.getTime() - Date.now() < days(RENEW_WHEN_DAYS_LEFT)) {
    const expiresAt = new Date(Date.now() + days(SESSION_DAYS));
    await prisma.session.update({ where: { id: session.id }, data: { expiresAt } });
    try {
      await setCookie(token, expiresAt);
    } catch {
      // En Server Components no se pueden escribir cookies; se renovará en la próxima acción.
    }
  }
  return session.user;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { tokenHash: hash(token) } });
  store.delete(COOKIE);
}
