export type ScoreBreakdownInput = {
  solved_count?: number;
  solved_this_week?: number;
  easy_count?: number;
  medium_count?: number;
  hard_count?: number;
  weekly_easy?: number;
  weekly_medium?: number;
  weekly_hard?: number;
  streak?: number;
  score?: number;
  weekly_score?: number;
};

export const SCORE_WEIGHTS = {
  easy: 10,
  medium: 20,
  hard: 40,
  weeklySolveBonus: 6,
  streakAllTimeBonus: 5,
  streakWeeklyBonus: 4,
  fallbackAvgDifficultyPts: 18,
} as const;

export function todayDateKeyIST(reference = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(reference);
}

/**
 * Counts consecutive active solving days ending today (or yesterday in Asia/Kolkata).
 */
export function computeStreakFromDates(dateKeys: Iterable<string>): number {
  const active = new Set(dateKeys);
  if (active.size === 0) return 0;

  const cursor = new Date(`${todayDateKeyIST()}T12:00:00Z`);
  let key = cursor.toISOString().slice(0, 10);

  if (!active.has(key)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    key = cursor.toISOString().slice(0, 10);
    if (!active.has(key)) return 0;
  }

  let streak = 0;
  while (active.has(key)) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    key = cursor.toISOString().slice(0, 10);
  }
  return streak;
}

export function computeAllTimeScore(member: ScoreBreakdownInput): number {
  const hasDifficultyBreakdown =
    typeof member.easy_count === "number" ||
    typeof member.medium_count === "number" ||
    typeof member.hard_count === "number";

  const difficultyPts = hasDifficultyBreakdown
    ? (member.easy_count ?? 0) * SCORE_WEIGHTS.easy +
      (member.medium_count ?? 0) * SCORE_WEIGHTS.medium +
      (member.hard_count ?? 0) * SCORE_WEIGHTS.hard
    : (member.solved_count ?? 0) * SCORE_WEIGHTS.fallbackAvgDifficultyPts;

  const total =
    difficultyPts +
    (member.solved_this_week ?? 0) * SCORE_WEIGHTS.weeklySolveBonus +
    (member.streak ?? 0) * SCORE_WEIGHTS.streakAllTimeBonus;

  return Number(total.toFixed(2));
}

export function computeWeeklyScore(member: ScoreBreakdownInput): number {
  const hasWeeklyBreakdown =
    typeof member.weekly_easy === "number" ||
    typeof member.weekly_medium === "number" ||
    typeof member.weekly_hard === "number";

  const weeklyDifficultyPts = hasWeeklyBreakdown
    ? (member.weekly_easy ?? 0) * SCORE_WEIGHTS.easy +
      (member.weekly_medium ?? 0) * SCORE_WEIGHTS.medium +
      (member.weekly_hard ?? 0) * SCORE_WEIGHTS.hard
    : (member.solved_this_week ?? 0) * SCORE_WEIGHTS.fallbackAvgDifficultyPts;

  const total = weeklyDifficultyPts + (member.streak ?? 0) * SCORE_WEIGHTS.streakWeeklyBonus;
  return Number(total.toFixed(2));
}
