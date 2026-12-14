import { getDatabase } from "@/lib/db";
import { decryptSecret } from "@/lib/secret-storage";
import { getGoogleOAuthClient } from "@/lib/google-oauth";

export async function getGoogleSheetAccessToken() {
  const sql = getDatabase();
  const rows = await sql`select encrypted_refresh_token from public.google_sheet_connection where id = 1 limit 1`;
  if (!rows[0]) return null;
  const refreshToken = decryptSecret(String(rows[0].encrypted_refresh_token));
  const oauth = getGoogleOAuthClient();
  oauth.setCredentials({ refresh_token: refreshToken });
  const { token } = await oauth.getAccessToken();
  if (!token) throw new Error("Google could not refresh the Sheets access token. Reconnect Google from /admin.");
  return token;
}
