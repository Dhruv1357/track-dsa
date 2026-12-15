import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { syncSheetQuestions } from "@/lib/sheet-sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try { return NextResponse.json({ ...(await syncSheetQuestions()), at: new Date().toISOString() }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Sheet sync failed." }, { status: 500 }); }
}

export async function POST() {
  const session = await getSession();
  if (session?.role !== "user" && session?.role !== "admin") {
    return NextResponse.json({ error: "Sign in to sync the question sheet." }, { status: 401 });
  }
  try {
    return NextResponse.json({ ...(await syncSheetQuestions()), at: new Date().toISOString() });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Sheet sync failed." }, { status: 500 });
  }
}
