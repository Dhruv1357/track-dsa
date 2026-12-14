import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const username = new URL(request.url).searchParams.get("username")?.trim();
  if (!username || username.length > 39 || !/^[a-zA-Z0-9-]+$/.test(username)) {
    return NextResponse.json({ error: "Enter a valid GitHub username." }, { status: 400 });
  }
  const headers: HeadersInit = { accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28" };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const response = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=100`, {
    headers,
    next: { revalidate: 1800 },
  });
  if (!response.ok) return NextResponse.json({ error: response.status === 404 ? "GitHub profile not found." : `GitHub returned ${response.status}.` }, { status: response.status });
  const events = await response.json() as { type?: string; created_at?: string }[];
  const activity: Record<string, number> = {};
  for (const event of events) {
    if (!event.created_at || !["PushEvent", "PullRequestEvent", "IssuesEvent", "IssueCommentEvent", "CreateEvent", "CommitCommentEvent"].includes(event.type ?? "")) continue;
    const day = event.created_at.slice(0, 10);
    activity[day] = (activity[day] ?? 0) + 1;
  }
  return NextResponse.json({ username, activity, windowDays: 90 });
}
