import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import { getGoogleOAuthClient } from "@/lib/google-oauth";
import { decryptSecret } from "@/lib/secret-storage";

export const runtime = "nodejs";

export async function POST() {
  const session = await getSession();
  if (session?.role !== "admin") return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  try {
    const sql = getDatabase();
    const rows = await sql`select encrypted_refresh_token from public.google_sheet_connection where id = 1 limit 1`;
    if (rows[0]) {
      try { await getGoogleOAuthClient().revokeToken(decryptSecret(String(rows[0].encrypted_refresh_token))); }
      catch { /* Remove the local credential even if Google has already revoked it. */ }
    }
    await sql`delete from public.google_sheet_connection where id = 1`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not disconnect Google." }, { status: 503 });
  }
}
