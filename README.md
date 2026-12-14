# Track DSA

A dark-first DSA practice tracker for LeetCode and GeeksforGeeks. It includes email OTP sign-in, public profiles, a shared leaderboard, question imports from Google Sheets, platform sync, a daily goal, difficulty breakdowns, and activity heatmaps.

## Run locally

1. Install Node.js 20.9 or newer.
2. Copy the values you need from `.env.example` into `.env`.
3. Run `npm install`, then `npm run dev` and open <http://localhost:3000>.
4. Set up the database with [`supabase/schema.sql`](./supabase/schema.sql).

The interface has a demo mode when Supabase is not configured, so you can explore the dashboard before connecting credentials.

## Connect the services

- **Supabase:** create a project, enable email OTP under Authentication, set the email template to include `{{ .Token }}`, and add the project URL, anon key, and service role key. The service role key stays on the server. Run the SQL schema in the Supabase SQL editor.
- **Google Sheets:** the source sheet is private to its current account. Create a Google service account, share the sheet with its email as a Viewer, and paste the service account JSON into `GOOGLE_SERVICE_ACCOUNT_JSON`. Or publish the sheet as CSV and set `GOOGLE_SHEET_CSV_URL`. New rows sync on a schedule after deployment and when a signed-in user selects **Sync now**.
- **LeetCode:** add the public username in Profile. The public endpoint exposes recent accepted submissions (up to 20), which are matched against imported LeetCode questions.
- **GeeksforGeeks:** add the public profile username in Profile. Sync currently uses the community [GFG Stats API](https://gfg-stats.tashif.codes/) to match solved questions; it can change independently of this app.
- **GitHub:** add the public username in Profile to show a heatmap of recent public events. GitHub’s public events endpoint has a limited history window. `GITHUB_TOKEN` is optional and remains server-only.

`.env` is ignored by git. Use `.env.example` as the credential checklist; never commit real keys.
