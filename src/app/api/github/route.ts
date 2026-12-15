import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseContributionCalendar(html: string) {
  const activity: Record<string, number> = {};
  const tooltips = new Map<string, string>();
  for (const [, attributes, content] of html.matchAll(/<tool-tip\b([^>]*)>([\s\S]*?)<\/tool-tip>/gi)) {
    const id = attributes.match(/\bfor="([^"]+)"/)?.[1];
    if (id) tooltips.set(id, content);
  }
  const dayCells = html.matchAll(/<td\b[^>]*class="ContributionCalendar-day"[^>]*>/g);
  for (const [tag] of dayCells) {
    const date = tag.match(/\bdata-date="(\d{4}-\d{2}-\d{2})"/)?.[1];
    const id = tag.match(/\bid="([^"]+)"/)?.[1];
    if (!date || !id) continue;
    const label = (tooltips.get(id) ?? "")
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;|&#160;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/\s+/g, " ")
      .trim();
    const count = label.match(/([\d,]+)\s+contributions?/i)?.[1];
    const level = tag.match(/\bdata-level="([0-4])"/)?.[1];
    activity[date] = count ? Number(count.replace(/,/g, "")) : Number(level ?? 0);
  }
  return activity;
}

async function contributionCalendar(username: string) {
  const response = await fetch(`https://github.com/users/${encodeURIComponent(username)}/contributions`, {
    headers: { accept: "text/html", "user-agent": "Mozilla/5.0 (compatible; TrackDSA/1.0)" },
    next: { revalidate: 1800 },
  });
  if (!response.ok) throw new Error(`GitHub profile returned ${response.status}.`);
  const html = await response.text();
  const activity = parseContributionCalendar(html);
  if (Object.keys(activity).length < 300) throw new Error("GitHub did not return a readable contribution calendar.");
  const totalContributions = Object.values(activity).reduce((total, count) => total + count, 0);
  return { activity, totalContributions, windowDays: Object.keys(activity).length, source: "contribution-calendar" as const };
}

async function recentPublicEvents(username: string) {
  const headers: HeadersInit = { accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28" };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const response = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=100`, {
    headers,
    next: { revalidate: 1800 },
  });
  if (!response.ok) throw new Error(response.status === 404 ? "GitHub profile not found." : `GitHub returned ${response.status}.`);
  const events = await response.json() as { type?: string; created_at?: string }[];
  const activity: Record<string, number> = {};
  for (const event of events) {
    if (!event.created_at || !["PushEvent", "PullRequestEvent", "IssuesEvent", "IssueCommentEvent", "CreateEvent", "CommitCommentEvent"].includes(event.type ?? "")) continue;
    const day = event.created_at.slice(0, 10);
    activity[day] = (activity[day] ?? 0) + 1;
  }
  return { activity, totalContributions: null, windowDays: 30, source: "recent-events" as const };
}

export async function GET(request: Request) {
  const username = new URL(request.url).searchParams.get("username")?.trim();
  if (!username || username.length > 39 || !/^[a-zA-Z0-9-]+$/.test(username)) {
    return NextResponse.json({ error: "Enter a valid GitHub username." }, { status: 400 });
  }
  try {
    const history = await contributionCalendar(username);
    return NextResponse.json({ username, ...history });
  } catch {
    try {
      const history = await recentPublicEvents(username);
      return NextResponse.json({ username, ...history });
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : "GitHub history is unavailable." }, { status: 502 });
    }
  }
}
