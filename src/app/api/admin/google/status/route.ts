import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (session?.role !== "admin") return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  try {
    const sql = getDatabase();
    const rows = await sql`select google_email, connected_at from public.google_sheet_connection where id = 1 limit 1`;
    return NextResponse.json({ connection: rows[0] ?? null });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not read Google connection." }, { status: 503 });
  }
}
