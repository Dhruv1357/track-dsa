import { OAuth2Client } from "google-auth-library";

export const GOOGLE_SHEETS_SCOPE = "https://www.googleapis.com/auth/spreadsheets.readonly";
export const GOOGLE_STATE_COOKIE = "trackdsa_google_state";

export function getGoogleOAuthClient(redirectUri = process.env.GOOGLE_REDIRECT_URI) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error("Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI in .env.");
  }
  return new OAuth2Client(clientId, clientSecret, redirectUri);
}
