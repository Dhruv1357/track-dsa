import { getDatabase } from "@/lib/db";
import { getGoogleSheetAccessToken } from "@/lib/google-sheet-token";
import { fetchSheetQuestions } from "@/lib/sheet";

export async function syncSheetQuestions() {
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
  return { synced: questions.length };
}
