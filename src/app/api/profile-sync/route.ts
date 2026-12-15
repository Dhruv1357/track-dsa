import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import { slugFromUrl } from "@/lib/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SolvedItem = { title: string; slug: string; url: string; solved_at: string | null };

async function leetcodeSolved(username: string): Promise<SolvedItem[]> {
  const response = await fetch("https://leetcode.com/graphql", {
    method: "POST",
    headers: { "content-type": "application/json", referer: "https://leetcode.com/" },
    body: JSON.stringify({
      query: "query recentAcSubmissionList($username: String!, $limit: Int!) { recentAcSubmissionList(username: $username, limit: $limit) { title titleSlug timestamp } }",
      variables: { username, limit: 20 },
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`LeetCode returned ${response.status}.`);
  const json = await response.json();
  const list = json?.data?.recentAcSubmissionList;
  if (!Array.isArray(list)) throw new Error("LeetCode could not find that public profile.");
  return list.map((item: { title?: string; titleSlug?: string; timestamp?: string }) => ({
    title: item.title ?? "", slug: item.titleSlug ?? "",
    url: item.titleSlug ? `https://leetcode.com/problems/${item.titleSlug}/` : "",
    solved_at: item.timestamp ? new Date(Number(item.timestamp) * 1000).toISOString() : null,
  })).filter((item: SolvedItem) => item.title || item.slug);
}

async function gfgSolved(username: string): Promise<SolvedItem[]> {
  const response = await fetch("https://practiceapi.geeksforgeeks.org/api/v1/user/problems/submissions/", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/plain, */*",
      origin: "https://www.geeksforgeeks.org",
      referer: "https://www.geeksforgeeks.org/",
      "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    },
    body: JSON.stringify({ handle: username, requestType: "", year: "", month: "" }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`GeeksforGeeks returned ${response.status} while reading solved problems.`);
  const json = await response.json();
  const grouped = json?.result ?? json?.data?.result ?? json?.solvedStats ?? {};
  const list = Object.values(grouped).flatMap((group) => {
    if (Array.isArray(group)) return group;
    return group && typeof group === "object" ? Object.values(group) : [];
  }) as { question?: string; title?: string; pname?: string; slug?: string; questionUrl?: string; url?: string; solvedAt?: string; user_subtime?: number | string; created_date?: string; timestamp?: string | number }[];
  if (json?.status && json.status !== "success") throw new Error(json.message || "GeeksforGeeks could not find that profile.");
  if (!list.length && Number(json?.count ?? 0) > 0) throw new Error("GeeksforGeeks returned a total count but no detailed solved problems.");
  return list.map((item) => {
    const rawDate = item.solvedAt ?? item.user_subtime ?? item.created_date ?? item.timestamp;
    const slug = item.slug ?? "";
    const url = item.questionUrl ?? item.url ?? (slug ? `https://www.geeksforgeeks.org/problems/${encodeURIComponent(slug)}/1` : "");
    let solvedAt: string | null = null;
    if (rawDate !== undefined && rawDate !== null && String(rawDate)) {
      const numeric = Number(rawDate);
      const parsed = typeof rawDate === "number" || /^\d+$/.test(String(rawDate))
        ? new Date(numeric * (numeric < 10_000_000_000 ? 1000 : 1))
        : new Date(String(rawDate));
      if (!Number.isNaN(parsed.getTime())) solvedAt = parsed.toISOString();
    }
    return { title: item.pname ?? item.question ?? item.title ?? slug, slug: slug || slugFromUrl(url), url, solved_at: solvedAt };
  }).filter((item: SolvedItem) => item.title && item.url);
}

function normalizeTitle(value: string) { return value.toLowerCase().replace(/[^a-z0-9]/g, ""); }
function normalizeSlug(value: string, platform: string) {
  const slug = value.toLowerCase();
  return platform === "LeetCode" ? slug.replace(/^\d+-/, "") : slug;
}

export async function POST(request: Request) {
  const session = await getSession();
  if (session?.role !== "user") return NextResponse.json({ error: "Sign in to sync a coding profile." }, { status: 401 });
  const body = await request.json().catch(() => ({})) as { platform?: unknown };
  if (body.platform !== "LeetCode" && body.platform !== "GeeksforGeeks") {
    return NextResponse.json({ error: "Choose LeetCode or GeeksforGeeks." }, { status: 400 });
  }
  const platform = body.platform;
  try {
    const sql = getDatabase();
    const users = await sql`select leetcode_username, gfg_username from public.app_users where id = ${session.sub} limit 1`;
    const username = platform === "LeetCode" ? users[0]?.leetcode_username : users[0]?.gfg_username;
    if (!username) return NextResponse.json({ error: `Add your ${platform} username to your profile first.` }, { status: 400 });
    const [submitted, questions] = await Promise.all([
      platform === "LeetCode" ? leetcodeSolved(String(username)) : gfgSolved(String(username)),
      sql`select problem_key, title, url from public.problems where platform = ${platform}`,
    ]);
    const answersBySlug = new Map<string, SolvedItem>();
    const answersByTitle = new Map<string, SolvedItem>();
    for (const item of submitted) {
      if (item.slug) answersBySlug.set(normalizeSlug(item.slug, platform), item);
      if (item.title) answersByTitle.set(normalizeTitle(item.title), item);
    }
    const matched: { problem_key: string; solved_at: string | null }[] = [];
    for (const question of questions as { problem_key: string; title: string; url: string }[]) {
      const item = answersBySlug.get(normalizeSlug(slugFromUrl(question.url), platform)) ?? answersByTitle.get(normalizeTitle(question.title));
      if (item) matched.push({ problem_key: question.problem_key, solved_at: item.solved_at });
    }
    for (let offset = 0; offset < matched.length; offset += 20) {
      await Promise.all(matched.slice(offset, offset + 20).map((item) => sql`
        insert into public.solved_problems (user_id, problem_key, solved_at, source)
        values (${session.sub}, ${item.problem_key}, ${item.solved_at}, ${platform === "LeetCode" ? "leetcode" : "geeksforgeeks"})
        on conflict (user_id, problem_key) do update set solved_at = excluded.solved_at, source = excluded.source
      `));
    }
    return NextResponse.json({
      platform,
      matched: matched.length,
      scanned: submitted.length,
      untracked: platform === "GeeksforGeeks" ? Math.max(0, submitted.length - matched.length) : undefined,
      coverage: platform === "LeetCode" ? "recent-20" : "all-public-solved",
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : `Could not sync ${platform}.` }, { status: 502 });
  }
}
