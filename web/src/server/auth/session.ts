import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/server/db";
import type { SessionUser } from "@/components/layout/session-user";

export const SESSION_COOKIE = "ac_session";
// Durasi sesi (PROVISIONAL): "Ingat saya" 30 hari, selain itu 12 jam & cookie hilang saat browser ditutup.
const REMEMBER_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const SHORT_TTL_MS = 12 * 60 * 60 * 1000;

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string, remember = false) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + (remember ? REMEMBER_TTL_MS : SHORT_TTL_MS));
  const userAgent = (await headers()).get("user-agent")?.slice(0, 255);

  await db.userSession.create({
    data: { id: hashToken(token), userId, expiresAt, userAgent },
  });

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    ...(remember ? { expires: expiresAt } : {}),
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.userSession.updateMany({
      where: { id: hashToken(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  store.delete(SESSION_COOKIE);
}

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "?"
  );
}

/**
 * Data Access Layer: membaca sesi dari cookie lalu memvalidasinya di database.
 * Di-cache per request supaya layout & halaman tidak query dua kali.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await db.userSession.findUnique({
    where: { id: hashToken(token) },
    include: { user: true },
  });
  if (
    !session ||
    session.revokedAt ||
    session.expiresAt < new Date() ||
    session.user.status !== "ACTIVE"
  ) {
    return null;
  }

  const { user } = session;
  return {
    name: user.name,
    email: user.email,
    role: user.role,
    initials: initials(user.name),
  };
});

/** Wajib login; jika tidak, arahkan ke halaman masuk. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/* ---------- Pemisahan area per peran ---------- */

type Role = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>["role"];

export const isAdminRole = (role: Role) => role === "SUPER_ADMIN" || role === "ADMIN";

/** Halaman awal tiap peran: admin → Panel Admin, peserta → Beranda. */
export const homeFor = (role: Role) => (isAdminRole(role) ? "/admin" : "/beranda");

/** Khusus peserta. Akun admin dialihkan ke Panel Admin (area tidak digabung). */
export async function requireParticipant() {
  const user = await requireUser();
  if (isAdminRole(user.role)) redirect("/admin");
  return user;
}

/** Khusus admin. Akun peserta dialihkan ke Beranda. */
export async function requireAdmin() {
  const user = await requireUser();
  if (!isAdminRole(user.role)) redirect("/beranda");
  return user;
}

/** Khusus SUPER_ADMIN (UI-ADM-03, 20, 21). ADMIN dialihkan ke dashboard admin. */
export async function requireSuperAdmin() {
  const user = await requireAdmin();
  if (user.role !== "SUPER_ADMIN") redirect("/admin");
  return user;
}
