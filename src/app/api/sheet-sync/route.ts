import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { fetchSheetQuestions } from "@/lib/sheet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Add SUPABASE_SERVICE_ROLE_KEY to .env before syncing questions.");
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

async function runSync() {
  const questions = await fetchSheetQuestions();
  const { error } = await adminClient().from("problems").upsert(questions, { onConflict: "problem_key" });
  if (error) throw new Error(error.message);
  return NextResponse.json({ synced: questions.length, at: new Date().toISOString() });
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return await runSync();
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Sheet sync failed" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authorization = request.headers.get("authorization") ?? "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!token || !url || !anonKey) return NextResponse.json({ error: "Sign in to sync the question sheet." }, { status: 401 });
    const authClient = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data, error } = await authClient.auth.getUser(token);
    if (error || !data.user) return NextResponse.json({ error: "Your session expired. Sign in again." }, { status: 401 });
    return await runSync();
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Sheet sync failed" }, { status: 500 });
  }
}
