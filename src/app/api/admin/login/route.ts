import { NextResponse } from "next/server";
import { constantTimeStringCheck, setSessionCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password) return NextResponse.json({ error: "Set ADMIN_USERNAME and ADMIN_PASSWORD in .env." }, { status: 503 });
  const body = await request.json().catch(() => ({})) as { username?: unknown; password?: unknown };
  const matches = typeof body.username === "string" && typeof body.password === "string"
    && constantTimeStringCheck(body.username, username)
    && constantTimeStringCheck(body.password, password);
  if (!matches) return NextResponse.json({ error: "Admin username or password is incorrect." }, { status: 401 });
  const response = NextResponse.json({ ok: true });
  return setSessionCookie(response, { role: "admin", sub: "admin" });
}
