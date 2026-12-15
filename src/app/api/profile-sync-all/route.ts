import { NextResponse } from "next/server";
import { syncAllPlatformProfiles } from "@/lib/platform-batch-sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await syncAllPlatformProfiles();
    const failed = Object.values(result.platforms).reduce((total, platform) => total + platform.failed, 0);
    return NextResponse.json({ ...result, completedAt: new Date().toISOString() }, { status: failed ? 500 : 200 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Scheduled profile sync failed." }, { status: 500 });
  }
}
