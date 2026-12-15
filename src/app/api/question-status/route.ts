import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST() {
  return NextResponse.json(
    { error: "Solve status is read-only and syncs from your linked LeetCode or GeeksforGeeks profile." },
    { status: 403 },
  );
}
