import { GoogleAuth } from "google-auth-library";

export type SheetQuestion = {
  problem_key: string;
  title: string;
  platform: "LeetCode" | "GeeksforGeeks";
  difficulty: "Easy" | "Medium" | "Hard";
  topic: string;
  url: string;
  sheet_gid: string;
  updated_at: string;
};

function parseCsv(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (char === '"' && quoted && input[i + 1] === '"') {
      cell += '"';
      i += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && input[i + 1] === "\n") i += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function keyFromUrl(url: string, platform: string, title: string) {
  const normalizedUrl = url.toLowerCase();
  const problemPath = normalizedUrl.split("/problems/")[1]?.split(/[?#]/)[0];
  const rawSlug = problemPath?.split("/").filter(Boolean)[0] ?? normalizedUrl.split("/").filter(Boolean).at(-1);
  const slug = rawSlug?.replace(/[^a-z0-9-]/g, "").replace(/^(\d+)-/, "");
  const name = slug || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${platform === "LeetCode" ? "lc" : "gfg"}:${name}`;
}

function normalizePlatform(platformCell: string, url: string): SheetQuestion["platform"] | null {
  const value = `${platformCell} ${url}`.toLowerCase();
  if (value.includes("leetcode") || value.includes("leet code")) return "LeetCode";
  if (value.includes("geeksforgeeks") || value.includes("geeks for geeks") || value.includes("gfg")) return "GeeksforGeeks";
  return null;
}

function normalizeDifficulty(value: string): SheetQuestion["difficulty"] | null {
  const normalized = value.trim().toLowerCase();
  if (["easy", "school", "basic", "beginner"].includes(normalized)) return "Easy";
  if (["medium", "intermediate", "moderate"].includes(normalized)) return "Medium";
  if (["hard", "advanced", "expert"].includes(normalized)) return "Hard";
  return null;
}

function headerIndex(headers: string[], synonyms: string[]) {
  return headers.findIndex((header) => synonyms.includes(header.replace(/[^a-z]/g, "")));
}

function rowsToQuestions(rows: string[][], gid: string): SheetQuestion[] {
  if (rows.length < 2) return [];
  const headers = rows[0].map((value) => value.toLowerCase().trim());
  const titleIndex = headerIndex(headers, ["question", "title", "problem", "name", "questionname", "problemname"]);
  const platformIndex = headerIndex(headers, ["platform", "site", "website", "source", "judge"]);
  const difficultyIndex = headerIndex(headers, ["difficulty", "level", "problemlevel"]);
  const urlIndex = headerIndex(headers, ["url", "link", "questionurl", "problemurl"]);
  const topicIndex = headerIndex(headers, ["topic", "tag", "category", "topictag"]);
  const out = new Map<string, SheetQuestion>();
  for (const values of rows.slice(1)) {
    const title = (titleIndex >= 0 ? values[titleIndex] : "")?.trim();
    const url = (urlIndex >= 0 ? values[urlIndex] : "")?.trim();
    const platform = normalizePlatform(platformIndex >= 0 ? values[platformIndex] ?? "" : "", url);
    const difficulty = normalizeDifficulty(difficultyIndex >= 0 ? values[difficultyIndex] ?? "" : "");
    if (!title || !url || !platform || !difficulty) continue;
    let safeUrl: URL;
    try {
      safeUrl = new URL(url.startsWith("http") ? url : `https://${url}`);
    } catch {
      continue;
    }
    if (safeUrl.protocol !== "https:" || !safeUrl.hostname.includes(platform === "LeetCode" ? "leetcode.com" : "geeksforgeeks.org")) continue;
    const problem_key = keyFromUrl(safeUrl.toString(), platform, title);
    out.set(problem_key, {
      problem_key,
      title,
      platform,
      difficulty,
      topic: (topicIndex >= 0 ? values[topicIndex] : "")?.trim() || "General",
      url: safeUrl.toString(),
      sheet_gid: gid,
      updated_at: new Date().toISOString(),
    });
  }
  return [...out.values()];
}

export async function fetchSheetQuestions(options: { accessToken?: string } = {}): Promise<SheetQuestion[]> {
  const gid = process.env.GOOGLE_SHEET_GID || "0";
  let rows: string[][];
  if (options.accessToken) {
    const sheetId = process.env.GOOGLE_SHEET_ID;
    if (!sheetId) throw new Error("Set GOOGLE_SHEET_ID to the ID from your Google Sheets link.");
    const base = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}`;
    const headers = { authorization: `Bearer ${options.accessToken}` };
    const metaResponse = await fetch(`${base}?fields=sheets.properties(sheetId,title)`, { headers, cache: "no-store" });
    const meta = await metaResponse.json().catch(() => ({}));
    if (!metaResponse.ok) throw new Error(meta.error?.message ?? `Google Sheets API returned ${metaResponse.status}.`);
    const title = meta.sheets?.find((sheet: { properties?: { sheetId?: number } }) => String(sheet.properties?.sheetId) === gid)?.properties?.title;
    if (!title) throw new Error(`Could not find spreadsheet tab ${gid}. Check GOOGLE_SHEET_GID.`);
    const range = process.env.GOOGLE_SHEET_RANGE || "A:Z";
    const quotedRange = `'${title.replace(/'/g, "''")}'!${range}`;
    const valuesResponse = await fetch(`${base}/values/${encodeURIComponent(quotedRange)}`, { headers, cache: "no-store" });
    const values = await valuesResponse.json().catch(() => ({}));
    if (!valuesResponse.ok) throw new Error(values.error?.message ?? `Google Sheets API returned ${valuesResponse.status}.`);
    rows = values.values ?? [];
  } else if (process.env.GOOGLE_SHEET_CSV_URL) {
    const response = await fetch(process.env.GOOGLE_SHEET_CSV_URL, { cache: "no-store" });
    if (!response.ok) throw new Error(`Google Sheets CSV returned ${response.status}`);
    rows = parseCsv(await response.text());
  } else {
    const serialized = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    const sheetId = process.env.GOOGLE_SHEET_ID;
    if (!sheetId) throw new Error("Set GOOGLE_SHEET_ID to the ID from your Google Sheets link.");
    if (serialized) {
      const credentials = JSON.parse(serialized) as Record<string, string>;
      const auth = new GoogleAuth({ credentials, scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"] });
      const client = await auth.getClient();
      const base = "https://sheets.googleapis.com/v4/spreadsheets/" + encodeURIComponent(sheetId);
      const meta = await client.request<{ sheets?: { properties?: { sheetId?: number; title?: string } }[] }>({ url: `${base}?fields=sheets.properties(sheetId,title)` });
      const title = meta.data.sheets?.find((sheet) => String(sheet.properties?.sheetId) === gid)?.properties?.title;
      if (!title) throw new Error(`Could not find spreadsheet tab ${gid}. Check GOOGLE_SHEET_GID.`);
      const range = process.env.GOOGLE_SHEET_RANGE || "A:Z";
      const quotedRange = `'${title.replace(/'/g, "''")}'!${range}`;
      const values = await client.request<{ values?: string[][] }>({ url: `${base}/values/${encodeURIComponent(quotedRange)}` });
      rows = values.data.values ?? [];
    } else {
      const exportUrl = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}/export?format=csv&gid=${encodeURIComponent(gid)}`;
      const response = await fetch(exportUrl, { cache: "no-store" });
      if (!response.ok) throw new Error(`Google Sheets export returned ${response.status}. Set link access to Viewer or configure GOOGLE_SERVICE_ACCOUNT_JSON.`);
      const content = await response.text();
      if (content.trimStart().startsWith("<!DOCTYPE html") || content.includes("ServiceLogin")) {
        throw new Error("Google returned a sign-in page. Set the sheet to Anyone with the link · Viewer, or configure GOOGLE_SERVICE_ACCOUNT_JSON.");
      }
      rows = parseCsv(content);
    }
  }
  const questions = rowsToQuestions(rows, gid);
  if (!questions.length) throw new Error("No questions matched. Check the sheet headers: title, platform, difficulty, topic, and url.");
  return questions;
}
