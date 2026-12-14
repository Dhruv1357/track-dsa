import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (session?.role !== "user") return NextResponse.json({ error: "Sign in to open your dashboard." }, { status: 401 });
  try {
    const sql = getDatabase();
    const [profiles, questions, leaders] = await Promise.all([
      sql`select id, email, display_name, leetcode_username, gfg_username, github_username, daily_goal, bio, profile_complete from public.app_users where id = ${session.sub} limit 1`,
      sql`select p.problem_key, p.title, p.platform, p.difficulty, p.topic, p.url, s.solved_at, (s.problem_key is not null) as solved from public.problems p left join public.solved_problems s on s.problem_key = p.problem_key and s.user_id = ${session.sub} order by p.title`,
      sql`select u.id, u.display_name, u.leetcode_username, count(s.problem_key)::int as solved_count, count(s.problem_key) filter (where s.solved_at >= date_trunc('week', now()))::int as solved_this_week from public.app_users u left join public.solved_problems s on s.user_id = u.id where u.profile_complete = true group by u.id order by solved_count desc, u.display_name asc limit 10`,
    ]);
    if (!profiles[0]) return NextResponse.json({ error: "This account is no longer available." }, { status: 401 });
    return NextResponse.json({ profile: profiles[0], questions, leaderboard: leaders });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load the dashboard." }, { status: 503 });
  }
}
