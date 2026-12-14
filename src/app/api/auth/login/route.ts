import { NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import { normalizeEmail, verifyPassword, validPassword } from "@/lib/passwords";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({})) as { email?: unknown; password?: unknown };
  const email = normalizeEmail(body.email);
  if (!email || !validPassword(body.password)) return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  try {
    const sql = getDatabase();
    const rows = await sql`select id, email, password_hash from public.app_users where email = ${email} limit 1`;
    const user = rows[0] as { id: string; email: string; password_hash: string | null } | undefined;
    if (!user || !user.password_hash || !await verifyPassword(body.password, user.password_hash)) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }
    const response = NextResponse.json({ ok: true });
    return setSessionCookie(response, { role: "user", sub: user.id, email: user.email });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not sign in." }, { status: 503 });
  }
}
