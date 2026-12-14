import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PUT(request: Request) {
  const session = await getSession();
  if (session?.role !== "user") return NextResponse.json({ error: "Sign in to save your profile." }, { status: 401 });
  const body = await request.json().catch(() => ({})) as Record<string, unknown>;
  const displayName = typeof body.display_name === "string" ? body.display_name.trim().slice(0, 80) : "";
  if (!displayName) return NextResponse.json({ error: "Add a display name to finish your profile." }, { status: 400 });
  const cleanText = (key: string, limit: number) => typeof body[key] === "string" ? (body[key] as string).trim().slice(0, limit) : "";
  const dailyGoal = Number.isInteger(body.daily_goal) ? Math.min(50, Math.max(1, Number(body.daily_goal))) : 5;
  try {
    const sql = getDatabase();
    const rows = await sql`
      update public.app_users set
        display_name = ${displayName},
        leetcode_username = ${cleanText("leetcode_username", 80)},
        gfg_username = ${cleanText("gfg_username", 80)},
        github_username = ${cleanText("github_username", 80)},
        daily_goal = ${dailyGoal},
        bio = ${cleanText("bio", 240)},
        profile_complete = true,
        updated_at = now()
      where id = ${session.sub}
      returning id, email, display_name, leetcode_username, gfg_username, github_username, daily_goal, bio, profile_complete
    `;
    if (!rows[0]) return NextResponse.json({ error: "This account is no longer available." }, { status: 404 });
    return NextResponse.json({ profile: rows[0] });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not save your profile." }, { status: 503 });
  }
}
