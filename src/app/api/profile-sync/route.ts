import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import { syncPlatformForUser } from "@/lib/platform-sync";
import type { Platform } from "@/lib/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession();
  if (session?.role !== "user") return NextResponse.json({ error: "Sign in to sync a coding profile." }, { status: 401 });
  const body = await request.json().catch(() => ({})) as { platform?: unknown };
  if (body.platform !== "LeetCode" && body.platform !== "GeeksforGeeks") {
    return NextResponse.json({ error: "Choose LeetCode or GeeksforGeeks." }, { status: 400 });
  }
  const platform = body.platform as Platform;
  try {
    const sql = getDatabase();
    const users = await sql`select leetcode_username, gfg_username from public.app_users where id = ${session.sub} limit 1`;
    const username = platform === "LeetCode" ? users[0]?.leetcode_username : users[0]?.gfg_username;
    if (!username) return NextResponse.json({ error: `Add your ${platform} username to your profile first.` }, { status: 400 });
    const result = await syncPlatformForUser(session.sub, platform, String(username));
    return NextResponse.json({ platform, ...result });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : `Could not sync ${platform}.` }, { status: 502 });
  }
}
