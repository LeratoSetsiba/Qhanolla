import { type NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";
import { destroyAdminSession } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";

export async function POST(_req: NextRequest) {
  const jar = await cookies();
  const sessionId = jar.get(SESSION_COOKIE)?.value;
  if (sessionId) {
    await destroyAdminSession(sessionId);
    jar.delete(SESSION_COOKIE);
  }
  return NextResponse.redirect(new URL("/admin/login", _req.url));
}
