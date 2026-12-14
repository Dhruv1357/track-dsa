import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { constantTimeStringCheck, getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import { getGoogleOAuthClient, GOOGLE_STATE_COOKIE } from "@/lib/google-oauth";
import { encryptSecret } from "@/lib/secret-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function adminRedirect(request: Request, outcome: string) {
  const response = NextResponse.redirect(new URL(`/admin?google=${encodeURIComponent(outcome)}`, request.url));
  response.cookies.set(GOOGLE_STATE_COOKIE, "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/admin/google/callback", maxAge: 0 });
  return response;
}

export async function GET(request: Request) {
  const session = await getSession();
  if (session?.role !== "admin") return adminRedirect(request, "admin_session_expired");
  const url = new URL(request.url);
  if (url.searchParams.get("error")) return adminRedirect(request, "cancelled");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const store = await cookies();
  const savedState = store.get(GOOGLE_STATE_COOKIE)?.value;
  if (!code || !state || !savedState || !constantTimeStringCheck(state, savedState)) return adminRedirect(request, "invalid_state");
  try {
    const oauth = getGoogleOAuthClient();
    const { tokens } = await oauth.getToken(code);
    if (!tokens.refresh_token) return adminRedirect(request, "refresh_token_missing");
    oauth.setCredentials(tokens);
    const info = await oauth.request<{ email?: string; email_verified?: boolean }>({ url: "https://openidconnect.googleapis.com/v1/userinfo" });
    const email = info.data.email?.trim().toLowerCase();
    if (!email || info.data.email_verified === false) return adminRedirect(request, "google_email_unavailable");
    const encryptedToken = encryptSecret(tokens.refresh_token);
    const sql = getDatabase();
    await sql`
      insert into public.google_sheet_connection (id, google_email, encrypted_refresh_token, connected_at)
      values (1, ${email}, ${encryptedToken}, now())
      on conflict (id) do update set google_email = excluded.google_email,
        encrypted_refresh_token = excluded.encrypted_refresh_token, connected_at = now()
    `;
    return adminRedirect(request, "connected");
  } catch (error) {
    console.error("Google Sheets authorization callback failed:", error);
    return adminRedirect(request, "connection_failed");
  }
}
