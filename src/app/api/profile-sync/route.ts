import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function leetcodeSolved(username: string) {
  const response = await fetch("https://leetcode.com/graphql", {
    method: "POST",
    headers: { "content-type": "application/json", referer: "https://leetcode.com/" },
    body: JSON.stringify({
      query: "query recentAcSubmissionList($username: String!, $limit: Int!) { recentAcSubmissionList(username: $username, limit: $limit) { title titleSlug timestamp } }",
      variables: { username, limit: 20 },
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`LeetCode returned ${response.status}`);
  const json = await response.json();
  const list = json?.data?.recentAcSubmissionList;
  if (!Array.isArray(list)) throw new Error("LeetCode could not find that public profile.");
  return list.map((item: { title?: string; titleSlug?: string; timestamp?: string }) => ({
    title: item.title ?? "",
    slug: item.titleSlug ?? "",
    url: item.titleSlug ? `https://leetcode.com/problems/${item.titleSlug}/` : "",
    solved_at: item.timestamp ? new Date(Number(item.timestamp) * 1000).toISOString() : new Date().toISOString(),
  }));
}

async function gfgSolved(username: string) {
  const response = await fetch(`https://gfg-stats.tashif.codes/${encodeURIComponent(username)}/solved-problems`, {
    headers: { accept: "application/json" },
    next: { revalidate: 900 },
  });
  if (!response.ok) throw new Error(`GeeksforGeeks sync service returned ${response.status}`);
  const json = await response.json();
  const data = json?.data ?? json;
  const list = data?.problems ?? data?.solvedProblems ?? data?.solved_problems ?? [];
  if (!Array.isArray(list)) throw new Error("The GeeksforGeeks profile did not return a solved question list.");
  return list.map((item: { question?: string; title?: string; questionUrl?: string; url?: string; solvedAt?: string; user_subtime?: number | string; created_date?: string; timestamp?: string | number }) => {
    const rawDate = item.solvedAt ?? item.user_subtime ?? item.created_date ?? item.timestamp;
    const problemUrl = item.questionUrl ?? item.url ?? "";
    let dateValue: string | null = null;
    if (rawDate !== undefined && rawDate !== null && String(rawDate)) {
      const rawNumber = Number(rawDate);
      const parsed = typeof rawDate === "number" || /^\d+$/.test(String(rawDate))
        ? new Date(rawNumber * (rawNumber < 10_000_000_000 ? 1000 : 1))
        : new Date(String(rawDate));
      if (!Number.isNaN(parsed.getTime())) dateValue = parsed.toISOString();
    }
    return {
      title: item.question ?? item.title ?? "",
      slug: problemUrl.toLowerCase().split("/problems/")[1]?.split(/[/?#]/)[0] ?? problemUrl.toLowerCase().split("/").filter(Boolean).at(-1) ?? "",
      url: problemUrl,
      solved_at: dateValue,
    };
  }).filter((item: { title: string; url: string }) => item.title && item.url);
}

export async function POST(request: Request) {
  try {
    const { platform, username } = await request.json() as { platform?: string; username?: string };
    const safeUsername = username?.trim();
    if (!safeUsername || safeUsername.length > 80 || !/^[a-zA-Z0-9_.-]+$/.test(safeUsername)) {
      return NextResponse.json({ error: "Enter a valid public profile username." }, { status: 400 });
    }
    if (platform === "LeetCode") {
      return NextResponse.json({ platform, username: safeUsername, solved: await leetcodeSolved(safeUsername), coverage: "recent-20" });
    }
    if (platform === "GeeksforGeeks") {
      return NextResponse.json({ platform, username: safeUsername, solved: await gfgSolved(safeUsername) });
    }
    return NextResponse.json({ error: "Choose LeetCode or GeeksforGeeks." }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not sync this profile." }, { status: 502 });
  }
}
