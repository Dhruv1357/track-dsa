import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/db";
import { issueSession, setSessionCookie } from "@/lib/auth";
import { hashPassword, normalizeEmail, validPassword } from "@/lib/passwords";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({})) as { email?: unknown; password?: unknown };
  const email = normalizeEmail(body.email);
  if (!email || !validPassword(body.password)) return NextResponse.json({ error: "Use a valid email and a password with at least 10 characters." }, { status: 400 });
  try {
    const sql = getDatabase();
    const passwordHash = await hashPassword(body.password);
    const rows = await sql`
      update public.app_users
      set password_hash = ${passwordHash}, updated_at = now()
      where email = ${email} and password_hash is null
      returning id, email
    `;
    const user = rows[0] as { id: string; email: string } | undefined;
    if (!user) return NextResponse.json({ error: "This account is unavailable or its password was already set. Try signing in." }, { status: 409 });
    const response = NextResponse.json({ ok: true });
    return setSessionCookie(response, { role: "user", sub: user.id, email: user.email });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not set the password." }, { status: 503 });
  }
}
