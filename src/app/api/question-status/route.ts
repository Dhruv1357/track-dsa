import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await getSession();
  if (session?.role !== "user") return NextResponse.json({ error: "Sign in to update solve history." }, { status: 401 });
  const body = await request.json().catch(() => ({})) as { problem_key?: unknown; solved?: unknown; solved_at?: unknown };
  if (typeof body.problem_key !== "string" || body.problem_key.length > 240 || typeof body.solved !== "boolean") {
    return NextResponse.json({ error: "Choose a valid question and solve status." }, { status: 400 });
  }
  try {
    const sql = getDatabase();
    if (body.solved) {
      const solvedAt = typeof body.solved_at === "string" && !Number.isNaN(Date.parse(body.solved_at)) ? new Date(body.solved_at).toISOString() : new Date().toISOString();
      const rows = await sql`insert into public.solved_problems (user_id, problem_key, solved_at, source) values (${session.sub}, ${body.problem_key}, ${solvedAt}, 'manual') on conflict (user_id, problem_key) do update set solved_at = excluded.solved_at, source = 'manual' returning problem_key`;
      if (!rows.length) return NextResponse.json({ error: "Question was not found." }, { status: 404 });
    } else {
      await sql`delete from public.solved_problems where user_id = ${session.sub} and problem_key = ${body.problem_key}`;
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not update solve history." }, { status: 503 });
  }
}
