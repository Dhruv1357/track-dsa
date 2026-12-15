import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (session?.role !== "user") return NextResponse.json({ error: "Sign in to view member profiles." }, { status: 401 });
  const { id } = await context.params;
  try {
    const sql = getDatabase();
    const [profiles, solved] = await Promise.all([
      sql`select id, display_name, leetcode_username, gfg_username, github_username, daily_goal, bio from public.app_users where id = ${id} and profile_complete = true limit 1`,
      sql`select problem_key, solved_at from public.solved_problems where user_id = ${id} and source in ('leetcode', 'geeksforgeeks')`,
    ]);
    if (!profiles[0]) return NextResponse.json({ error: "Member not found." }, { status: 404 });
    return NextResponse.json({ profile: profiles[0], solved });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load this profile." }, { status: 503 });
  }
}
