import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/db";
import { normalizeEmail } from "@/lib/passwords";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({})) as { email?: unknown };
  const email = normalizeEmail(body.email);
  if (!email) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  try {
    const sql = getDatabase();
    const rows = await sql`select id, password_hash from public.app_users where email = ${email} limit 1`;
    const user = rows[0] as { id: string; password_hash: string | null } | undefined;
    if (!user) return NextResponse.json({ error: "This email has not been added by the admin yet." }, { status: 404 });
    return NextResponse.json({ mode: user.password_hash ? "password" : "setup" });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not check this account." }, { status: 503 });
  }
}
