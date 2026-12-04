"use server";

import { cookies } from "next/headers";
import { verifyAdminCredentials, createAdminSession } from "@/lib/auth";
import { SESSION_COOKIE, SESSION_TTL_DAYS } from "@/lib/constants";

export async function login(
  fd: FormData
): Promise<{ ok: true } | { ok: false; error: string }> {
  const username = String(fd.get("username") ?? "").trim();
  const password = String(fd.get("password") ?? "");

  if (!username || !password) return { ok: false, error: "Username and password required." };

  const admin = await verifyAdminCredentials(username, password);
  if (!admin) return { ok: false, error: "Invalid username or password." };

  const sessionId = await createAdminSession(admin.id);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_TTL_DAYS * 24 * 60 * 60,
    path: "/",
  });

  return { ok: true };
}
