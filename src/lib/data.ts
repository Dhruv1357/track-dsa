export type Platform = "LeetCode" | "GeeksforGeeks";
export type Difficulty = "Easy" | "Medium" | "Hard";

export type Question = {
  problem_key: string;
  title: string;
  platform: Platform;
  difficulty: Difficulty;
  topic: string;
  url: string;
  solved: boolean;
  solved_at?: string | null;
};

export type UserProfile = {
  id?: string;
  email?: string;
  profile_complete?: boolean;
  display_name: string;
  leetcode_username: string;
  gfg_username: string;
  github_username: string;
  daily_goal: number;
  bio?: string;
};

export const demoProfile: UserProfile = {
  display_name: "Alex Morgan",
  leetcode_username: "alexmorgan",
  gfg_username: "alex_morgan",
  github_username: "alexmorgan-dev",
  daily_goal: 5,
  bio: "Building consistency, one problem at a time.",
};

export const demoQuestions: Question[] = [
  { problem_key: "lc:two-sum", title: "Two Sum", platform: "LeetCode", difficulty: "Easy", topic: "Arrays", url: "https://leetcode.com/problems/two-sum/", solved: true, solved_at: "2026-12-14" },
  { problem_key: "gfg:reverse-a-linked-list", title: "Reverse a Linked List", platform: "GeeksforGeeks", difficulty: "Easy", topic: "Linked List", url: "https://www.geeksforgeeks.org/problems/reverse-a-linked-list/1", solved: true, solved_at: "2026-12-14" },
  { problem_key: "lc:valid-parentheses", title: "Valid Parentheses", platform: "LeetCode", difficulty: "Easy", topic: "Stack", url: "https://leetcode.com/problems/valid-parentheses/", solved: true, solved_at: "2026-12-13" },
  { problem_key: "gfg:rotate-array", title: "Rotate Array", platform: "GeeksforGeeks", difficulty: "Medium", topic: "Arrays", url: "https://www.geeksforgeeks.org/problems/rotate-array-by-n-elements/0", solved: true, solved_at: "2026-12-13" },
  { problem_key: "lc:longest-substring-without-repeating-characters", title: "Longest Substring Without Repeating Characters", platform: "LeetCode", difficulty: "Medium", topic: "Sliding Window", url: "https://leetcode.com/problems/longest-substring-without-repeating-characters/", solved: true, solved_at: "2026-12-12" },
  { problem_key: "gfg:coin-change", title: "Coin Change", platform: "GeeksforGeeks", difficulty: "Medium", topic: "Dynamic Programming", url: "https://www.geeksforgeeks.org/problems/coin-change2448/1", solved: true, solved_at: "2026-12-11" },
  { problem_key: "lc:merge-intervals", title: "Merge Intervals", platform: "LeetCode", difficulty: "Medium", topic: "Arrays", url: "https://leetcode.com/problems/merge-intervals/", solved: true, solved_at: "2026-12-10" },
  { problem_key: "gfg:minimum-spanning-tree", title: "Minimum Spanning Tree", platform: "GeeksforGeeks", difficulty: "Medium", topic: "Graphs", url: "https://www.geeksforgeeks.org/problems/minimum-spanning-tree/1", solved: true, solved_at: "2026-12-09" },
  { problem_key: "lc:trapping-rain-water", title: "Trapping Rain Water", platform: "LeetCode", difficulty: "Hard", topic: "Two Pointers", url: "https://leetcode.com/problems/trapping-rain-water/", solved: true, solved_at: "2026-12-08" },
  { problem_key: "gfg:word-break", title: "Word Break", platform: "GeeksforGeeks", difficulty: "Hard", topic: "Dynamic Programming", url: "https://www.geeksforgeeks.org/problems/word-break/0", solved: true, solved_at: "2026-12-07" },
  { problem_key: "lc:course-schedule", title: "Course Schedule", platform: "LeetCode", difficulty: "Medium", topic: "Graphs", url: "https://leetcode.com/problems/course-schedule/", solved: false },
  { problem_key: "gfg:detect-cycle-in-a-directed-graph", title: "Detect Cycle in a Directed Graph", platform: "GeeksforGeeks", difficulty: "Medium", topic: "Graphs", url: "https://www.geeksforgeeks.org/problems/detect-cycle-in-a-directed-graph/1", solved: false },
  { problem_key: "lc:median-of-two-sorted-arrays", title: "Median of Two Sorted Arrays", platform: "LeetCode", difficulty: "Hard", topic: "Binary Search", url: "https://leetcode.com/problems/median-of-two-sorted-arrays/", solved: false },
  { problem_key: "gfg:edit-distance", title: "Edit Distance", platform: "GeeksforGeeks", difficulty: "Hard", topic: "Dynamic Programming", url: "https://www.geeksforgeeks.org/problems/edit-distance3702/1", solved: false },
  { problem_key: "lc:binary-tree-level-order-traversal", title: "Binary Tree Level Order Traversal", platform: "LeetCode", difficulty: "Medium", topic: "Trees", url: "https://leetcode.com/problems/binary-tree-level-order-traversal/", solved: false },
  { problem_key: "gfg:subarray-with-given-sum", title: "Subarray with Given Sum", platform: "GeeksforGeeks", difficulty: "Easy", topic: "Arrays", url: "https://www.geeksforgeeks.org/problems/subarray-with-given-sum-1587115621/1", solved: false },
  { problem_key: "lc:word-search", title: "Word Search", platform: "LeetCode", difficulty: "Medium", topic: "Backtracking", url: "https://leetcode.com/problems/word-search/", solved: false },
  { problem_key: "gfg:topological-sort", title: "Topological Sort", platform: "GeeksforGeeks", difficulty: "Medium", topic: "Graphs", url: "https://www.geeksforgeeks.org/problems/topological-sort/1", solved: false },
];

export const demoLeaderboard = [
  {
    name: "Priya Sharma",
    handle: "priyasharma",
    solved: 246,
    easy: 92,
    medium: 118,
    hard: 36,
    weekly: 19,
    weeklyEasy: 6,
    weeklyMedium: 9,
    weeklyHard: 4,
    streak: 18,
    initials: "PS",
    accent: "violet",
  },
  {
    name: "Alex Morgan",
    handle: "alexmorgan",
    solved: 128,
    easy: 58,
    medium: 54,
    hard: 16,
    weekly: 14,
    weeklyEasy: 5,
    weeklyMedium: 7,
    weeklyHard: 2,
    streak: 7,
    initials: "AM",
    accent: "mint",
  },
  {
    name: "Rahul Verma",
    handle: "rahulv",
    solved: 116,
    easy: 52,
    medium: 50,
    hard: 14,
    weekly: 15,
    weeklyEasy: 4,
    weeklyMedium: 8,
    weeklyHard: 3,
    streak: 12,
    initials: "RV",
    accent: "blue",
  },
  {
    name: "Sam Chen",
    handle: "samcodes",
    solved: 98,
    easy: 48,
    medium: 40,
    hard: 10,
    weekly: 9,
    weeklyEasy: 4,
    weeklyMedium: 4,
    weeklyHard: 1,
    streak: 4,
    initials: "SC",
    accent: "orange",
  },
  {
    name: "Maya Patel",
    handle: "mayapatel",
    solved: 84,
    easy: 42,
    medium: 34,
    hard: 8,
    weekly: 11,
    weeklyEasy: 3,
    weeklyMedium: 6,
    weeklyHard: 2,
    streak: 9,
    initials: "MP",
    accent: "pink",
  },
];

export function slugFromUrl(url: string) {
  const normalized = url.toLowerCase();
  const problemPath = normalized.split("/problems/")[1]?.split(/[?#]/)[0];
  const slug = problemPath?.split("/").filter(Boolean)[0] ?? normalized.split("/").filter(Boolean).at(-1);
  return slug?.replace(/[^a-z0-9-]/g, "") ?? "";
}

export function todayKey() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}
