import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import { normalizeEmail } from "@/lib/passwords";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function adminAllowed() {
  const session = await getSession();
  return session?.role === "admin";
}

export async function GET() {
  if (!await adminAllowed()) return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  try {
    const sql = getDatabase();
    const users = await sql`
      select id, email, display_name, profile_complete, (password_hash is not null) as password_set, created_at
      from public.app_users order by created_at desc
    `;
    return NextResponse.json({ users });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load users." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!await adminAllowed()) return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  const body = await request.json().catch(() => ({})) as { email?: unknown };
  const email = normalizeEmail(body.email);
  if (!email) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  try {
    const sql = getDatabase();
    const rows = await sql`insert into public.app_users (email) values (${email}) on conflict (email) do nothing returning id, email, created_at`;
    if (!rows.length) return NextResponse.json({ error: "That email is already on the invite list." }, { status: 409 });
    return NextResponse.json({ user: rows[0] }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not add this user." }, { status: 503 });
  }
}
