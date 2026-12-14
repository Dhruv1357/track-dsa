import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import { getGoogleSheetAccessToken } from "@/lib/google-sheet-token";
import { fetchSheetQuestions } from "@/lib/sheet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function runSync() {
  const accessToken = await getGoogleSheetAccessToken();
  const questions = await fetchSheetQuestions({ accessToken: accessToken ?? undefined });
  const sql = getDatabase();
  for (let offset = 0; offset < questions.length; offset += 20) {
    await Promise.all(questions.slice(offset, offset + 20).map((question) => sql`
      insert into public.problems (problem_key, title, platform, difficulty, topic, url, sheet_gid, updated_at)
      values (${question.problem_key}, ${question.title}, ${question.platform}, ${question.difficulty}, ${question.topic}, ${question.url}, ${question.sheet_gid}, now())
      on conflict (problem_key) do update set title = excluded.title, platform = excluded.platform,
      difficulty = excluded.difficulty, topic = excluded.topic, url = excluded.url, sheet_gid = excluded.sheet_gid, updated_at = now()
    `));
  }
  return NextResponse.json({ synced: questions.length, at: new Date().toISOString() });
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try { return await runSync(); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Sheet sync failed." }, { status: 500 }); }
}

export async function POST() {
  const session = await getSession();
  if (session?.role !== "user" && session?.role !== "admin") {
    return NextResponse.json({ error: "Sign in to sync the question sheet." }, { status: 401 });
  }
  try { return await runSync(); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Sheet sync failed." }, { status: 500 }); }
}
