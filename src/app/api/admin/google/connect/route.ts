import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getGoogleOAuthClient, GOOGLE_SHEETS_SCOPE, GOOGLE_STATE_COOKIE } from "@/lib/google-oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getSession();
  if (session?.role !== "admin") return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  try {
    const state = randomBytes(32).toString("base64url");
    const oauth = getGoogleOAuthClient();
    const url = oauth.generateAuthUrl({
      access_type: "offline",
      include_granted_scopes: true,
      prompt: "consent",
      scope: [GOOGLE_SHEETS_SCOPE, "openid", "email"],
      state,
    });
    const response = NextResponse.redirect(url);
    response.cookies.set(GOOGLE_STATE_COOKIE, state, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
      path: "/api/admin/google/callback", maxAge: 600,
    });
    return response;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Google OAuth is not configured." }, { status: 503 });
  }
}
