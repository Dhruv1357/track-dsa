import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "user") return NextResponse.json({ user: null }, { status: 401 });
  try {
    const sql = getDatabase();
    const rows = await sql`select id, email, profile_complete from public.app_users where id = ${session.sub} limit 1`;
    const user = rows[0] as { id: string; email: string; profile_complete: boolean } | undefined;
    if (!user) return NextResponse.json({ user: null }, { status: 401 });
    return NextResponse.json({ user });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Database unavailable." }, { status: 503 });
  }
}
