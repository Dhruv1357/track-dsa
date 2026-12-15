# Track DSA

A dark-first DSA practice tracker for LeetCode and GeeksforGeeks. It includes admin-managed accounts, public member profiles, a leaderboard, Google Sheets imports, platform solve syncing, a daily target, difficulty charts, and activity heatmaps.

## Run locally

1. Install Node.js 20.9 or newer.
2. Add credentials to `.env` using `.env.example` as a guide.
3. Create a Neon project and run [`neon/schema.sql`](./neon/schema.sql) in its SQL editor.
4. Run `npm install`, then `npm run dev` and open <http://localhost:3000>.
5. Open <http://localhost:3000/admin> and sign in with `ADMIN_USERNAME` and `ADMIN_PASSWORD` to invite members by email.

The requested admin credentials are set in the local ignored `.env`. For a deployed site, configure separate admin credentials and secrets in the hosting provider’s environment settings.

## Accounts and profiles

There is no OTP or email delivery in this version. An admin adds an email in `/admin`; share the app URL and that email with the member. On first sign-in, they set a password and complete their profile. Since email ownership is not verified, only invite people using an email address you have already confirmed with them.

## Services and solve detection

- **Neon:** holds users, imported questions, and each member’s solve history. Browser requests go through server routes; `DATABASE_URL` stays server-side.
- **Google Sheets:** `GOOGLE_SHEET_ID` and `GOOGLE_SHEET_GID` are already set from the provided link. Enable the Sheets API in Google Cloud, create a Web application OAuth client, and register the callback URL as an authorized redirect URI. Put its client ID, client secret, and exact callback URL in `.env`. If the OAuth consent screen is in Testing mode, add the authorizing Google account as a test user. Then sign into `/admin` and connect the Google account that has viewer access to the shared sheet. This is a single shared connection for the whole app; invited members do not connect Google. The app requests read-only Sheets permission; its refresh token is encrypted in Neon so Vercel can refresh access while the admin is away. For a production domain, register that domain’s callback URL and update `GOOGLE_REDIRECT_URI`. Alternatively, `GOOGLE_SERVICE_ACCOUNT_JSON` works if the sheet is shared with the service account, or `GOOGLE_SHEET_CSV_URL` can point to a custom published CSV. Public link access is tried automatically if none of those is configured. The importer supports standard `question`/`title`, `platform`/`site`, `difficulty`/`level`, `topic`/`tag`, and `url`/`link` columns, as well as the shared sheet’s `Problem Name`, linked `Problem Links`, `Category` (difficulty), and `Class Name` (topic grouping) fields. Set `CRON_SECRET` for scheduled sync. Admins can also refresh the sheet from `/admin`.
- **LeetCode:** the server requests the public recent accepted submission list for the saved username, then matches problem slugs (and titles as fallback) against the sheet. The public feed provides up to 20 recent accepted solves, so old solves outside that window are not discoverable through this method.
- **GeeksforGeeks:** the server reads the public solved-problem list from GFG’s practice submissions endpoint, then matches problem slugs or titles against the sheet. GFG does not document this as a public API, so its response may change independently.
- **GitHub:** the profile page reads the linked username’s public contribution calendar for the past year. If GitHub changes or blocks that page, it falls back to public events, which cover only the most recent 30 days. `GITHUB_TOKEN` is optional and used by that fallback for higher API limits.

Solve status is read-only in the app and comes from linked LeetCode and GeeksforGeeks profiles. Vercel imports the question sheet twice daily, at 03:00 UTC (8:30 a.m. IST) and 13:30 UTC (7:00 p.m. IST); Hobby cron timing can vary by up to 59 minutes. Members cannot manually refresh the shared sheet, but admins can do so from `/admin`. GitHub Actions refreshes every linked LeetCode and GFG profile every 30 minutes; members can also run a profile sync manually. For the scheduled workflow, add `TRACKER_URL` (the production app URL) and `CRON_SECRET` under the GitHub repository’s **Settings → Secrets and variables → Actions**. Use the same `CRON_SECRET` value configured in Vercel. GitHub-hosted standard runners are free for this public repository, though scheduled runs can be delayed and GitHub may disable schedules after 60 days without repository activity. Matching marks only questions present in the shared tracker; it does not import every problem from a platform account. LeetCode exposes only the 20 most recent accepted submissions through the endpoint used here, while GFG returns its public solved list.

The Google authorization uses the `spreadsheets.readonly` scope. Google describes this scope as read access to all of the authorizing account's spreadsheets, so connect an account you trust for this purpose. Apps left in OAuth testing mode need the admin to reconnect when the test-user authorization expires after seven days. The admin page has a reconnect action for that case.

`.env` is ignored by git. Never commit real keys or credentials.
