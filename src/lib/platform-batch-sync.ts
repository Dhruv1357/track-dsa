import { getDatabase } from "@/lib/db";
import { syncPlatformForUser } from "@/lib/platform-sync";

type ProfileSyncStats = {
  accounts: number;
  scanned: number;
  matched: number;
  failed: number;
};

export async function syncAllPlatformProfiles() {
  const sql = getDatabase();
  const users = await sql`
    select id, leetcode_username, gfg_username
    from public.app_users
    where leetcode_username <> '' or gfg_username <> ''
    order by created_at asc
  ` as { id: string; leetcode_username: string; gfg_username: string }[];

  const summary: Record<"LeetCode" | "GeeksforGeeks", ProfileSyncStats> = {
    LeetCode: { accounts: 0, scanned: 0, matched: 0, failed: 0 },
    GeeksforGeeks: { accounts: 0, scanned: 0, matched: 0, failed: 0 },
  };

  // Keep requests sequential to avoid flooding the public platform endpoints.
  for (const user of users) {
    for (const [platform, username] of [
      ["LeetCode", user.leetcode_username],
      ["GeeksforGeeks", user.gfg_username],
    ] as const) {
      if (!username?.trim()) continue;
      const stats = summary[platform];
      stats.accounts += 1;
      try {
        const result = await syncPlatformForUser(user.id, platform, username.trim());
        stats.scanned += result.scanned;
        stats.matched += result.matched;
      } catch (error) {
        stats.failed += 1;
        console.error(`Scheduled ${platform} sync failed for user ${user.id}:`, error);
      }
    }
  }

  return { users: users.length, platforms: summary };
}
