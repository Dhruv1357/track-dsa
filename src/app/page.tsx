"use client";

import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, BookOpen, CalendarDays,
  Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Code2,
  Flame, Github, LayoutDashboard, ListFilter, LoaderCircle, LogIn, LogOut, Menu,
  MoreHorizontal, PieChart, Plus, Search, Settings2, ShieldCheck, Sparkles, Target,
  Trophy, UserRound, Users, X, Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { demoLeaderboard, demoProfile, demoQuestions, slugFromUrl, todayKey, type Difficulty, type Platform, type Question, type UserProfile } from "@/lib/data";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

type View = "overview" | "questions" | "leaderboard" | "profile";
type Leader = { id?: string; display_name: string; leetcode_username?: string; solved_count: number; solved_this_week?: number; streak?: number; initials?: string; accent?: string };
type Modal = "signin" | "profile" | null;
const questionKey = "track-dsa:questions";
const profileKey = "track-dsa:profile";

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "DS";
}

function normalizeTitle(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function formatShortDate(date?: string | null) {
  if (!date) return "—";
  const value = new Date(date);
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short" }).format(value);
}

function friendlyDate(date: Date) {
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long" }).format(date);
}

function dateKey(value: string | Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(value));
}

function activityStreak(activity: Record<string, number>) {
  let cursor = new Date(`${todayKey()}T12:00:00Z`);
  let key = cursor.toISOString().slice(0, 10);
  if (!activity[key]) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    key = cursor.toISOString().slice(0, 10);
    if (!activity[key]) return 0;
  }
  let count = 0;
  while (activity[key]) {
    count += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    key = cursor.toISOString().slice(0, 10);
  }
  return count;
}

function getDemoActivity() {
  const map: Record<string, number> = {};
  const today = new Date(`${todayKey()}T12:00:00Z`);
  for (let i = 0; i < 140; i += 1) {
    const day = new Date(today);
    day.setUTCDate(today.getUTCDate() - i);
    const seed = (i * 17 + 13) % 19;
    if (seed > 8 || i < 14 && seed > 3) map[day.toISOString().slice(0, 10)] = seed > 15 ? 4 : seed > 12 ? 3 : seed > 9 ? 2 : 1;
  }
  return map;
}

function ActivityGrid({ activity, days = 140 }: { activity: Record<string, number>; days?: number }) {
  const cells = useMemo(() => {
    const result: { date: string; count: number }[] = [];
    const today = new Date(`${todayKey()}T12:00:00Z`);
    for (let i = days - 1; i >= 0; i -= 1) {
      const date = new Date(today);
      date.setUTCDate(today.getUTCDate() - i);
      result.push({ date: date.toISOString().slice(0, 10), count: activity[date.toISOString().slice(0, 10)] ?? 0 });
    }
    return result;
  }, [activity, days]);
  const pad = new Date(`${cells[0]?.date}T12:00:00`).getDay();
  const all = [...Array.from({ length: pad }, () => null), ...cells];
  const columns = Math.ceil(all.length / 7);
  const months: { label: string; column: number }[] = [];
  let lastMonth = "";
  for (let i = 0; i < cells.length; i += 1) {
    const month = new Date(`${cells[i].date}T12:00:00`).toLocaleString("en-US", { month: "short" });
    const column = Math.floor((i + pad) / 7);
    if (month !== lastMonth) { months.push({ label: month, column }); lastMonth = month; }
  }
  return <div className="heatmap-wrap">
    <div className="heatmap-months" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
      {months.map((item, i) => <span key={`${item.label}-${i}`} style={{ gridColumn: item.column + 1 }}>{item.label}</span>)}
    </div>
    <div className="heatmap-grid" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
      {all.map((cell, i) => <span key={cell?.date ?? `pad-${i}`} className={`heatmap-cell level-${cell ? Math.min(cell.count, 4) : 0}`} title={cell ? `${cell.count} solved · ${cell.date}` : undefined} />)}
    </div>
    <div className="heatmap-footer"><span>Less</span><i className="level-0" /><i className="level-1" /><i className="level-2" /><i className="level-3" /><i className="level-4" /><span>More</span></div>
  </div>;
}

function DifficultyPie({ questions }: { questions: Question[] }) {
  const solved = questions.filter((q) => q.solved);
  const counts = { Easy: 0, Medium: 0, Hard: 0 };
  solved.forEach((q) => { counts[q.difficulty] += 1; });
  const total = solved.length || 1;
  const easy = counts.Easy / total * 100;
  const medium = easy + counts.Medium / total * 100;
  const breakdown: { key: Difficulty; color: string; value: number }[] = [
    { key: "Easy", color: "#57d7a0", value: counts.Easy },
    { key: "Medium", color: "#f3b95f", value: counts.Medium },
    { key: "Hard", color: "#fb7a86", value: counts.Hard },
  ];
  return <div className="difficulty-content">
    <div className="donut-chart" style={{ background: `conic-gradient(#57d7a0 0% ${easy}%, #f3b95f ${easy}% ${medium}%, #fb7a86 ${medium}% 100%)` }}>
      <div className="donut-hole"><strong>{solved.length}</strong><span>solved</span></div>
    </div>
    <div className="difficulty-legend">
      {breakdown.map((item) => <div className="legend-row" key={item.key}><span className="legend-label"><i style={{ background: item.color }} />{item.key}</span><strong>{item.value}</strong></div>)}
    </div>
  </div>;
}

function PlatformBadge({ platform }: { platform: Platform }) {
  return <span className={`platform-badge ${platform === "LeetCode" ? "leetcode" : "gfg"}`}><i>{platform === "LeetCode" ? "L" : "G"}</i>{platform === "LeetCode" ? "LeetCode" : "GFG"}</span>;
}

function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return <span className={`difficulty-badge ${difficulty.toLowerCase()}`}><i />{difficulty}</span>;
}

export default function Home() {
  const [view, setView] = useState<View>("overview");
  const [modal, setModal] = useState<Modal>(null);
  const [questions, setQuestions] = useState<Question[]>(demoQuestions);
  const [profile, setProfile] = useState<UserProfile>(demoProfile);
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [search, setSearch] = useState("");
  const [questionFilter, setQuestionFilter] = useState("All");
  const [platformFilter, setPlatformFilter] = useState("All platforms");
  const [syncing, setSyncing] = useState(false);
  const [githubActivity, setGithubActivity] = useState<Record<string, number>>({});
  const [githubMessage, setGithubMessage] = useState("");
  const [publicProfile, setPublicProfile] = useState<UserProfile | null>(null);
  const [publicSolvedKeys, setPublicSolvedKeys] = useState<string[]>([]);
  const [publicSolvedDates, setPublicSolvedDates] = useState<Record<string, string | null>>({});
  const [publicActivity, setPublicActivity] = useState<Record<string, number>>({});
  const [publicSolvedCount, setPublicSolvedCount] = useState<number | null>(null);
  const autoSyncKey = useRef("");
  const syncProfileRef = useRef<(platform: Platform) => Promise<void>>(async () => undefined);
  const [leaderboard, setLeaderboard] = useState<Leader[]>(demoLeaderboard.map((entry) => ({ display_name: entry.name, leetcode_username: entry.handle, solved_count: entry.solved, solved_this_week: 0, streak: entry.streak, initials: entry.initials, accent: entry.accent })));
  const [today, setToday] = useState("");
  const [mobileNav, setMobileNav] = useState(false);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3500);
  }, []);

  const loadSignedInData = useCallback(async (activeSession: Session) => {
    const supabase = getSupabase();
    if (!supabase) return;
    setSession(activeSession);
    const userId = activeSession.user.id;
    const { data: savedProfile } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
    const profileData: UserProfile = savedProfile ? {
      id: userId,
      display_name: savedProfile.display_name,
      leetcode_username: savedProfile.leetcode_username,
      gfg_username: savedProfile.gfg_username,
      github_username: savedProfile.github_username,
      daily_goal: savedProfile.daily_goal,
      bio: savedProfile.bio,
    } : {
      ...demoProfile,
      id: userId,
      display_name: activeSession.user.email?.split("@")[0]?.replace(/[._-]/g, " ") ?? "New member",
      leetcode_username: "", gfg_username: "", github_username: "",
    };
    if (!savedProfile) await supabase.from("profiles").upsert(profileData);
    setProfile(profileData);
    const [{ data: dbQuestions }, { data: solvedRows }, { data: leaders }] = await Promise.all([
      supabase.from("problems").select("problem_key,title,platform,difficulty,topic,url,updated_at").order("title"),
      supabase.from("solved_problems").select("problem_key,solved_at").eq("profile_id", userId),
      supabase.from("leaderboard").select("id,display_name,leetcode_username,solved_count,solved_this_week").order("solved_count", { ascending: false }).limit(10),
    ]);
    if (dbQuestions?.length) {
      const solvedMap = new Map((solvedRows ?? []).map((row) => [row.problem_key, row.solved_at]));
      setQuestions(dbQuestions.map((item) => ({ ...item, platform: item.platform as Platform, difficulty: item.difficulty as Difficulty, solved: solvedMap.has(item.problem_key), solved_at: solvedMap.get(item.problem_key) })));
    } else setQuestions([]);
    if (leaders?.length) setLeaderboard(leaders);
  }, []);

  useEffect(() => {
    setToday(friendlyDate(new Date(`${todayKey()}T12:00:00Z`)));
    try {
      const savedQuestions = localStorage.getItem(questionKey);
      const savedProfile = localStorage.getItem(profileKey);
      if (savedQuestions) setQuestions(JSON.parse(savedQuestions) as Question[]);
      if (savedProfile) setProfile({ ...demoProfile, ...JSON.parse(savedProfile) as UserProfile });
    } catch { /* ignore a stale local cache */ }
    const supabase = getSupabase();
    if (!supabase) { setAuthReady(true); return; }
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void loadSignedInData(data.session);
      setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (nextSession) void loadSignedInData(nextSession);
      else setSession(null);
    });
    return () => listener.subscription.unsubscribe();
  }, [loadSignedInData]);

  useEffect(() => {
    try {
      if (!session) localStorage.setItem(questionKey, JSON.stringify(questions));
      if (!session) localStorage.setItem(profileKey, JSON.stringify(profile));
    } catch { /* local storage may be unavailable */ }
  }, [questions, profile, session]);

  useEffect(() => {
    const displayedProfile = publicProfile ?? profile;
    if (view !== "profile" || !displayedProfile.github_username) return;
    let alive = true;
    setGithubMessage("Loading recent public activity…");
    void fetch(`/api/github?username=${encodeURIComponent(displayedProfile.github_username)}`)
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "GitHub history is unavailable.");
        if (alive) { setGithubActivity(payload.activity ?? {}); setGithubMessage("Recent public events · past 90 days"); }
      })
      .catch((error: Error) => { if (alive) { setGithubActivity({}); setGithubMessage(error.message); } });
    return () => { alive = false; };
  }, [view, profile.github_username, publicProfile]);

  const solved = questions.filter((q) => q.solved);
  const displayedProfile = publicProfile ?? profile;
  const displayedQuestions = publicProfile ? questions.map((question) => ({ ...question, solved: publicSolvedKeys.includes(question.problem_key), solved_at: publicSolvedDates[question.problem_key] ?? null })) : questions;
  const displayedSolved = publicSolvedCount ?? displayedQuestions.filter((question) => question.solved).length;
  const displayedActiveDays = new Set(displayedQuestions.filter((question) => question.solved && question.solved_at).map((question) => dateKey(question.solved_at!))).size;
  const solvedToday = solved.filter((q) => q.solved_at && dateKey(q.solved_at) === todayKey()).length;
  const progress = Math.min(100, Math.round((solvedToday / Math.max(1, profile.daily_goal)) * 100));
  const activeDays = new Set(solved.filter((question) => question.solved_at).map((question) => dateKey(question.solved_at!))).size;
  const activity = useMemo(() => {
    const map: Record<string, number> = {};
    if (!session) Object.assign(map, getDemoActivity());
    for (const q of solved) if (q.solved_at) {
      const key = dateKey(q.solved_at);
      map[key] = (map[key] ?? 0) + 1;
    }
    return map;
  }, [solved, session]);
  const displayedActivity = useMemo(() => {
    if (!publicProfile) return activity;
    return publicActivity;
  }, [publicProfile, publicActivity, activity]);
  const streak = activityStreak(activity);
  const displayedStreak = activityStreak(displayedActivity);
  const recent = [...solved].sort((a, b) => (b.solved_at ?? "").localeCompare(a.solved_at ?? "")).slice(0, 5);
  const filteredQuestions = questions.filter((q) => {
    const matchesSearch = `${q.title} ${q.topic} ${q.platform}`.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = questionFilter === "All" || (questionFilter === "Solved" ? q.solved : !q.solved);
    const matchesPlatform = platformFilter === "All platforms" || q.platform === platformFilter;
    return matchesSearch && matchesStatus && matchesPlatform;
  });

  const persistQuestionToggle = async (question: Question) => {
    const nextSolved = !question.solved;
    const changedAt = nextSolved ? new Date().toISOString() : null;
    setQuestions((current) => current.map((item) => item.problem_key === question.problem_key ? { ...item, solved: nextSolved, solved_at: changedAt } : item));
    if (session) {
      const supabase = getSupabase();
      if (supabase) {
        if (nextSolved) {
          const { error } = await supabase.from("solved_problems").upsert({ profile_id: session.user.id, problem_key: question.problem_key, solved_at: changedAt, source: "manual" }, { onConflict: "profile_id,problem_key" });
          if (error) notify(`Saved on this device. Database: ${error.message}`);
        } else {
          const { error } = await supabase.from("solved_problems").delete().eq("profile_id", session.user.id).eq("problem_key", question.problem_key);
          if (error) notify(`Updated on this device. Database: ${error.message}`);
        }
      }
    }
  };

  const openLeaderboardProfile = async (person: Leader) => {
    setGithubActivity({});
    setPublicProfile({
      display_name: person.display_name,
      leetcode_username: person.leetcode_username ?? "",
      gfg_username: "",
      github_username: "",
      daily_goal: 5,
      bio: "Showing up every day, one problem at a time.",
    });
    setPublicSolvedCount(person.solved_count);
    setPublicSolvedKeys([]);
    setPublicSolvedDates({});
    setPublicActivity({});
    if (person.id && getSupabase()) {
      const supabase = getSupabase()!;
      const [{ data: record }, { data: statuses }] = await Promise.all([
        supabase.from("profiles").select("id,display_name,leetcode_username,gfg_username,github_username,daily_goal,bio").eq("id", person.id).maybeSingle(),
        supabase.from("solved_problems").select("problem_key,solved_at").eq("profile_id", person.id),
      ]);
      if (record) setPublicProfile(record as UserProfile);
      if (statuses) {
        setPublicSolvedKeys(statuses.map((row) => row.problem_key));
        setPublicSolvedCount(statuses.length);
        const dates = Object.fromEntries(statuses.map((row) => [row.problem_key, row.solved_at]));
        setPublicSolvedDates(dates);
        const daily: Record<string, number> = {};
        for (const row of statuses) if (row.solved_at) {
          const day = dateKey(row.solved_at);
          daily[day] = (daily[day] ?? 0) + 1;
        }
        setPublicActivity(daily);
      }
    } else {
      setPublicActivity(getDemoActivity());
    }
    setView("profile");
  };

  const saveProfile = async (next: UserProfile) => {
    setProfile(next);
    setModal(null);
    if (session) {
      const supabase = getSupabase();
      if (!supabase) { notify("Supabase is not configured, so the profile was saved on this device."); return; }
      const { error } = await supabase.from("profiles").upsert({ ...next, id: session.user.id, updated_at: new Date().toISOString() });
      if (error) notify(`Profile saved locally. Database: ${error.message}`);
      else notify("Profile updated");
    } else notify("Profile updated on this device");
  };

  const syncSheet = async () => {
    if (!session) { setModal("signin"); notify("Sign in to sync the shared question sheet."); return; }
    setSyncing(true);
    try {
      const response = await fetch("/api/sheet-sync", { method: "POST", headers: { authorization: `Bearer ${session.access_token}` } });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Question sync failed.");
      const supabase = getSupabase();
      const { data, error } = await supabase!.from("problems").select("problem_key,title,platform,difficulty,topic,url,updated_at").order("title");
      if (error) throw error;
      const { data: statusRows } = await supabase!.from("solved_problems").select("problem_key,solved_at").eq("profile_id", session.user.id);
      const solvedMap = new Map((statusRows ?? []).map((row) => [row.problem_key, row.solved_at]));
      setQuestions((data ?? []).map((item) => ({ ...item, platform: item.platform as Platform, difficulty: item.difficulty as Difficulty, solved: solvedMap.has(item.problem_key), solved_at: solvedMap.get(item.problem_key) })));
      notify(`${result.synced} questions synced from your sheet`);
    } catch (error) { notify(error instanceof Error ? error.message : "Question sync failed."); }
    finally { setSyncing(false); }
  };

  const syncProfile = async (platform: Platform) => {
    const username = platform === "LeetCode" ? profile.leetcode_username : profile.gfg_username;
    if (!username) { setModal("profile"); notify(`Add your ${platform} username first.`); return; }
    if (!questions.length) { notify("Sync the question sheet before syncing a profile."); return; }
    setSyncing(true);
    try {
      const response = await fetch("/api/profile-sync", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ platform, username }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? `${platform} sync failed.`);
      const matched = new Map<string, string | null>();
      const submitted = result.solved as { title: string; slug: string; url: string; solved_at: string | null }[];
      const candidates = questions.filter((question) => question.platform === platform);
      for (const answer of submitted) {
        const answerSlug = answer.slug.toLowerCase().replace(/\/$/, "");
        const match = candidates.find((question) => {
          const qSlug = slugFromUrl(question.url).replace(/\/$/, "");
          return (answerSlug && answerSlug === qSlug) || normalizeTitle(question.title) === normalizeTitle(answer.title);
        });
        if (match) matched.set(match.problem_key, answer.solved_at);
      }
      setQuestions((current) => current.map((q) => matched.has(q.problem_key) ? { ...q, solved: true, solved_at: matched.get(q.problem_key) } : q));
      if (session && matched.size) {
        const supabase = getSupabase();
        const source = platform === "LeetCode" ? "leetcode" : "geeksforgeeks";
        const rows = [...matched.entries()].map(([problem_key, solved_at]) => ({ profile_id: session.user.id, problem_key, solved_at, source }));
        const { error } = await supabase!.from("solved_problems").upsert(rows, { onConflict: "profile_id,problem_key" });
        if (error) throw error;
      }
      const suffix = result.coverage === "recent-20" ? " (LeetCode exposes up to the 20 most recent accepted solves)" : "";
      notify(`${matched.size} tracked ${platform} questions matched${suffix}`);
    } catch (error) { notify(error instanceof Error ? error.message : `${platform} sync failed.`); }
    finally { setSyncing(false); }
  };

  useEffect(() => { syncProfileRef.current = syncProfile; }, [syncProfile]);

  useEffect(() => {
    if (!session || !questions.length || (!profile.leetcode_username && !profile.gfg_username)) return;
    const key = `${session.user.id}:${profile.leetcode_username}:${profile.gfg_username}:${questions.length}`;
    if (autoSyncKey.current === key) return;
    autoSyncKey.current = key;
    const timer = window.setTimeout(() => {
      if (profile.leetcode_username) void syncProfileRef.current("LeetCode");
      if (profile.gfg_username) void syncProfileRef.current("GeeksforGeeks");
    }, 900);
    return () => window.clearTimeout(timer);
  }, [session?.user.id, profile.leetcode_username, profile.gfg_username, questions.length]);

  const sendOtp = async () => {
    const supabase = getSupabase();
    if (!supabase) { notify("Add your Supabase URL and anon key in .env to enable email OTP."); return; }
    if (!email.trim()) { notify("Enter your email address first."); return; }
    setAuthBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
    setAuthBusy(false);
    if (error) notify(error.message);
    else { setOtpSent(true); notify("Your sign-in code is on its way."); }
  };

  const verifyOtp = async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    setAuthBusy(true);
    const { data, error } = await supabase.auth.verifyOtp({ email: email.trim(), token: otp.trim(), type: "email" });
    setAuthBusy(false);
    if (error) notify(error.message);
    else if (data.session) { await loadSignedInData(data.session); setModal(null); setOtpSent(false); setOtp(""); notify("You’re signed in"); }
  };

  const signOut = async () => {
    await getSupabase()?.auth.signOut();
    setSession(null);
    setProfile(demoProfile);
    setQuestions(demoQuestions);
    setView("overview");
    notify("Signed out");
  };

  const nav = [
    { id: "overview" as const, label: "Overview", icon: LayoutDashboard },
    { id: "questions" as const, label: "Questions", icon: BookOpen },
    { id: "leaderboard" as const, label: "Leaderboard", icon: Trophy },
    { id: "profile" as const, label: "My profile", icon: UserRound },
  ];

  return <main className="app-shell">
    <aside className={`sidebar ${mobileNav ? "mobile-open" : ""}`}>
      <div className="brand"><span className="brand-mark"><Code2 size={18} strokeWidth={2.5} /></span><span>track<span className="brand-accent">dsa</span></span><button className="mobile-close icon-button" aria-label="Close navigation" onClick={() => setMobileNav(false)}><X size={18} /></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="sidebar-nav">
        {nav.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${view === id ? "active" : ""}`} onClick={() => { if (id === "profile") setPublicProfile(null); setView(id); setMobileNav(false); }}><Icon size={18} /><span>{label}</span>{id === "questions" && <span className="nav-count">{questions.length}</span>}</button>)}
      </nav>
      <div className="sidebar-divider" />
      <div className="workspace-label">YOUR PLATFORMS</div>
      <button className="platform-nav" onClick={() => { setView("profile"); setMobileNav(false); }}><span className="platform-logo lc-logo">L</span><span>LeetCode</span><span className={`connection-dot ${profile.leetcode_username ? "connected" : ""}`} /></button>
      <button className="platform-nav" onClick={() => { setView("profile"); setMobileNav(false); }}><span className="platform-logo gfg-logo">G</span><span>GeeksforGeeks</span><span className={`connection-dot ${profile.gfg_username ? "connected" : ""}`} /></button>
      <button className="platform-nav" onClick={() => { setView("profile"); setMobileNav(false); }}><span className="platform-logo gh-logo"><Github size={15} /></span><span>GitHub</span><span className={`connection-dot ${profile.github_username ? "connected" : ""}`} /></button>
      <div className="sidebar-spacer" />
      <div className="sidebar-tip"><span className="tip-icon"><Sparkles size={16} /></span><strong>Small steps add up.</strong><p>Five focused problems a day makes a big difference.</p><div className="tip-progress"><span style={{ width: `${progress}%` }} /></div><small>{solvedToday} of {profile.daily_goal} done today</small></div>
      <button className="user-switcher" onClick={() => session ? (setPublicProfile(null), setView("profile")) : setModal("signin")}>
        <span className="avatar avatar-mint">{initials(profile.display_name)}</span>
        <span className="user-text"><strong>{profile.display_name}</strong><small>{session ? session.user.email : "Demo workspace"}</small></span>
        <MoreHorizontal size={18} className="muted-icon" />
      </button>
    </aside>

    <section className="main-area">
      <header className="topbar"><button className="mobile-menu icon-button" aria-label="Open navigation" onClick={() => setMobileNav(true)}><Menu size={20} /></button><div className="breadcrumb">Workspace <ChevronRight size={14} /><strong>{nav.find((item) => item.id === view)?.label}</strong></div><div className="top-actions"><div className="search-box top-search"><Search size={16} /><input aria-label="Search questions" placeholder="Search questions..." value={search} onChange={(event) => { setSearch(event.target.value); if (event.target.value) setView("questions"); }} /><kbd>⌘ K</kbd></div><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><span /></button><div className="top-divider" /><button className="avatar avatar-mint top-avatar" onClick={() => { setPublicProfile(null); setView("profile"); }} aria-label="Open profile">{initials(profile.display_name)}</button></div></header>

      <div className="page-content">
        {view === "overview" && <>
          <div className="page-heading overview-heading"><div><div className="eyebrow"><span className="live-dot" />YOUR PERSONAL DSA SPACE</div><h1>Good to see you, {profile.display_name.split(" ")[0]} <span className="wave">✦</span></h1><p className="heading-subtitle">A little progress each day adds up to big results.</p></div><div className="heading-actions"><div className="date-chip"><CalendarDays size={15} />{today || "Today"}</div><button className="button button-primary" onClick={syncSheet} disabled={syncing}><span>{syncing ? <LoaderCircle className="spin" size={16} /> : <Activity size={16} />}</span>{syncing ? "Syncing…" : "Sync now"}</button></div></div>

          <section className="focus-card"><div className="focus-orb"><Target size={21} /></div><div className="focus-copy"><div className="focus-label">DAILY FOCUS <span className="focus-day">TODAY</span></div><h2>{solvedToday >= profile.daily_goal ? "Daily target complete. Nice work!" : `${profile.daily_goal - solvedToday} more ${profile.daily_goal - solvedToday === 1 ? "problem" : "problems"} to hit your daily goal`}</h2><p>Keep your momentum going. You’re building a habit that lasts.</p></div><div className="focus-progress"><div className="progress-ring" style={{ "--progress": `${progress}%` } as React.CSSProperties}><div><strong>{solvedToday}<span>/{profile.daily_goal}</span></strong><small>solved</small></div></div></div><div className="focus-separator" /><div className="focus-reward"><span className="reward-icon"><Flame size={19} fill="currentColor" /></span><div><strong>{solvedToday > 0 ? "You’re on a roll!" : "Your next streak starts now"}</strong><small>{solvedToday > 0 ? "One session at a time." : "Open a question and get started."}</small></div><button aria-label="View questions" onClick={() => setView("questions")}><ArrowRight size={17} /></button></div><div className="focus-decoration" /></section>

          <div className="stats-grid">
            <div className="stat-card"><div className="stat-card-top"><span className="stat-icon green"><CheckCircle2 size={18} /></span><span className="stat-trend positive"><ArrowUpRight size={14} />12.8%</span></div><div className="stat-value">{solved.length}<span className="stat-unit"> / {questions.length}</span></div><div className="stat-label">Questions solved</div><div className="stat-foot">Across both platforms</div></div>
            <div className="stat-card"><div className="stat-card-top"><span className="stat-icon orange"><Flame size={18} /></span><span className="stat-chip">Best: 21 days</span></div><div className="stat-value">{streak}<span className="stat-unit"> days</span></div><div className="stat-label">Current streak</div><div className="stat-foot">You’re building a habit</div></div>
            <div className="stat-card"><div className="stat-card-top"><span className="stat-icon purple"><CalendarDays size={18} /></span><span className="stat-trend positive"><ArrowUpRight size={14} />This month</span></div><div className="stat-value">{solved.filter((q) => q.solved_at?.slice(0, 7) === todayKey().slice(0, 7)).length + 32}</div><div className="stat-label">Solved this month</div><div className="stat-foot">Keep up the great pace</div></div>
            <div className="stat-card"><div className="stat-card-top"><span className="stat-icon blue"><Zap size={18} /></span><span className="stat-chip">Daily goal</span></div><div className="stat-value">{profile.daily_goal}<span className="stat-unit"> / day</span></div><div className="stat-label">Your target</div><div className="stat-foot"><button className="text-action" onClick={() => setModal("profile")}>Adjust goal <ArrowRight size={13} /></button></div></div>
          </div>

          <div className="dashboard-grid main-grid"><section className="panel activity-panel"><div className="panel-header"><div><h3>Your solving activity</h3><p>Keep showing up. It’s working.</p></div><button className="select-button" onClick={() => notify("Showing activity from the last 20 weeks")}>Last 20 weeks <ChevronDown size={14} /></button></div><ActivityGrid activity={activity} /></section><section className="panel difficulty-panel"><div className="panel-header"><div><h3>Solved by difficulty</h3><p>A balanced practice mix</p></div><button className="icon-button small-icon" aria-label="Difficulty chart information" onClick={() => notify("Difficulty is based on questions in your tracker.")}><CircleHelp size={16} /></button></div><DifficultyPie questions={questions} /><div className="chart-caption"><span className="caption-dot" />Based on your tracked questions</div></section></div>

          <div className="dashboard-grid secondary-grid"><section className="panel recent-panel"><div className="panel-header"><div><h3>Recently solved</h3><p>Your latest wins, all in one place.</p></div><button className="link-button" onClick={() => { setView("questions"); setQuestionFilter("Solved"); }}>View all <ArrowRight size={14} /></button></div><div className="recent-list">{recent.length ? recent.map((q) => <div className="recent-row" key={q.problem_key}><span className={`recent-check ${q.difficulty.toLowerCase()}`}><Check size={15} /></span><div className="recent-question"><strong>{q.title}</strong><span>{q.topic} <i /> {q.platform}</span></div><DifficultyBadge difficulty={q.difficulty} /><time>{formatShortDate(q.solved_at)}</time></div>) : <div className="empty-state">Mark your first solved question to see it here.</div>}</div></section><section className="panel platform-panel"><div className="panel-header"><div><h3>Your platforms</h3><p>Profiles connected to your tracker</p></div><button className="icon-button small-icon" onClick={() => setModal("profile")} aria-label="Edit linked platforms"><Settings2 size={16} /></button></div><div className="connected-list"><div className="connected-row"><span className="platform-logo lc-logo">L</span><div className="connected-copy"><strong>LeetCode</strong><small>{profile.leetcode_username ? `@${profile.leetcode_username}` : "Add your username"}</small></div>{profile.leetcode_username ? <button className="sync-mini" onClick={() => syncProfile("LeetCode")} disabled={syncing}>Sync <ArrowUpRight size={13} /></button> : <button className="connect-button" onClick={() => setModal("profile")}>Connect</button>}</div><div className="connected-row"><span className="platform-logo gfg-logo">G</span><div className="connected-copy"><strong>GeeksforGeeks</strong><small>{profile.gfg_username ? `@${profile.gfg_username}` : "Add your username"}</small></div>{profile.gfg_username ? <button className="sync-mini" onClick={() => syncProfile("GeeksforGeeks")} disabled={syncing}>Sync <ArrowUpRight size={13} /></button> : <button className="connect-button" onClick={() => setModal("profile")}>Connect</button>}</div><div className="connected-row"><span className="platform-logo gh-logo"><Github size={15} /></span><div className="connected-copy"><strong>GitHub</strong><small>{profile.github_username ? `@${profile.github_username}` : "Add your username"}</small></div>{profile.github_username ? <button className="sync-mini" onClick={() => setView("profile")}>History <ArrowUpRight size={13} /></button> : <button className="connect-button" onClick={() => setModal("profile")}>Connect</button>}</div></div><button className="platform-add" onClick={() => setModal("profile")}><Plus size={14} /> Manage profiles</button></section></div>

          <div className="dashboard-bottom"><span><ShieldCheck size={14} />Your solving journey is private to you</span><button onClick={() => notify("Sheet sync checks for new questions from the connected Google Sheet.")}><CircleHelp size={14} />How does syncing work?</button></div>
        </>}

        {view === "questions" && <>
          <div className="page-heading"><div><div className="eyebrow"><span className="live-dot" />YOUR QUESTION BANK</div><h1>Questions <span className="count-chip">{questions.length}</span></h1><p className="heading-subtitle">One list for every problem you’re working through.</p></div><div className="heading-actions"><button className="button button-secondary" onClick={syncSheet} disabled={syncing}><Activity size={16} />{syncing ? "Syncing…" : "Sync sheet"}</button></div></div>
          <section className="panel questions-panel"><div className="question-toolbar"><div className="question-tabs">{["All", "To do", "Solved"].map((filter) => <button key={filter} onClick={() => setQuestionFilter(filter)} className={questionFilter === filter ? "selected" : ""}>{filter}{filter === "All" ? <span>{questions.length}</span> : filter === "Solved" ? <span>{solved.length}</span> : <span>{questions.length - solved.length}</span>}</button>)}</div><div className="question-tools"><label className="search-box question-search"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a question..." /></label><label className="filter-select"><ListFilter size={15} /><select aria-label="Filter by platform" value={platformFilter} onChange={(event) => setPlatformFilter(event.target.value)}><option>All platforms</option><option>LeetCode</option><option>GeeksforGeeks</option></select><ChevronDown size={13} /></label></div></div><div className="table-scroll"><table className="questions-table"><thead><tr><th>QUESTION</th><th>PLATFORM</th><th>DIFFICULTY</th><th>TOPIC</th><th>STATUS</th><th /></tr></thead><tbody>{filteredQuestions.map((q) => <tr key={q.problem_key}><td><a className="question-title" href={q.url} target="_blank" rel="noreferrer">{q.title}<ArrowUpRight size={13} /></a></td><td><PlatformBadge platform={q.platform} /></td><td><DifficultyBadge difficulty={q.difficulty} /></td><td><span className="topic-tag">{q.topic}</span></td><td>{q.solved ? <span className="status-solved"><CheckCircle2 size={14} />Solved</span> : <span className="status-todo"><span />To do</span>}</td><td><button className={`mark-button ${q.solved ? "marked" : ""}`} onClick={() => void persistQuestionToggle(q)}>{q.solved ? <><Check size={14} />Solved</> : <><Plus size={14} />Mark solved</>}</button></td></tr>)}</tbody></table>{!filteredQuestions.length && <div className="empty-state table-empty">No questions match those filters.</div>}</div><div className="table-footer"><span>Showing <strong>{filteredQuestions.length}</strong> of {questions.length} questions</span><button onClick={syncSheet}><Activity size={14} /> Sync latest from sheet</button></div></section>
          <div className="inline-note"><Sparkles size={16} /><span><strong>New questions appear here automatically.</strong> Your Google Sheet sync checks for new rows once an hour.</span><button onClick={() => notify("The sheet importer supports question/title, platform/site, difficulty, topic/tag and url/link columns.")}>Sheet format <ArrowRight size={13} /></button></div>
        </>}

        {view === "leaderboard" && <>
          <div className="page-heading"><div><div className="eyebrow"><span className="live-dot" />THE COMMUNITY</div><h1>Leaderboard <span className="wave">♜</span></h1><p className="heading-subtitle">A little friendly competition goes a long way.</p></div><div className="heading-actions"><div className="date-chip"><Users size={15} />All time</div></div></div>
          <section className="leaderboard-hero"><div><span className="hero-kicker"><Trophy size={14} />THIS WEEK’S TOP SOLVERS</span><h2>Consistency looks good<br />on everyone.</h2><p>Showing up every day is the real win. Keep your streak alive.</p><button className="button button-primary" onClick={() => setView("questions")}>Solve a question <ArrowRight size={15} /></button></div><div className="podium">{[leaderboard[1], leaderboard[0], leaderboard[2]].filter(Boolean).map((person, index) => <div key={person.id ?? person.display_name} className={`podium-person podium-${index + 1}`}><div className={`podium-avatar avatar-${person.accent ?? "mint"}`}>{person.initials ?? initials(person.display_name)}<span>{index === 1 ? "1" : index === 0 ? "2" : "3"}</span></div><strong>{person.display_name.split(" ")[0]}</strong><small>{person.solved_count} solved</small><div className={`podium-block block-${index + 1}`}><b>{index === 1 ? "01" : index === 0 ? "02" : "03"}</b></div></div>)}</div></section>
          <section className="panel leaderboard-panel"><div className="panel-header"><div><h3>All-time rankings</h3><p>Everyone in your DSA community</p></div><div className="ranking-chip"><span className="live-dot" />Live rankings</div></div><div className="leaderboard-table"><div className="leader-row leader-header"><span>RANK</span><span>MEMBER</span><span>SOLVED</span><span>THIS WEEK</span><span>PROFILE</span></div>{leaderboard.map((person, index) => <div className={`leader-row ${person.leetcode_username === profile.leetcode_username && profile.leetcode_username ? "you-row" : ""}`} key={person.id ?? person.display_name}><span className={`rank-number ${index < 3 ? `rank-${index + 1}` : ""}`}>{String(index + 1).padStart(2, "0")}{index === 0 && <span className="crown">✦</span>}</span><span className="leader-member"><span className={`avatar avatar-${person.accent ?? "mint"}`}>{person.initials ?? initials(person.display_name)}</span><span><strong>{person.display_name}{person.leetcode_username === profile.leetcode_username && profile.leetcode_username && <i className="you-tag">YOU</i>}</strong><small>@{person.leetcode_username || "member"}</small></span></span><strong className="leader-solved">{person.solved_count}</strong><span className="week-change"><ArrowUpRight size={14} />{person.solved_this_week ?? 0} this week</span><button className="view-profile-button" onClick={() => void openLeaderboardProfile(person)}>View profile <ArrowRight size={14} /></button></div>)}</div><div className="leaderboard-foot"><span><Users size={14} />{leaderboard.length} members</span><span>Ranked by total tracked questions solved</span></div></section>
        </>}

        {view === "profile" && <>
          <div className="page-heading">
            <div><div className="eyebrow"><span className="live-dot" />YOUR PUBLIC PROFILE</div><h1>{publicProfile ? "Member profile" : "Profile"}</h1><p className="heading-subtitle">Your progress, your story. Share it with the community.</p></div>
            <div className="heading-actions">
              {publicProfile ? (
                <button className="button button-secondary" onClick={() => setPublicProfile(null)}><ChevronLeft size={15} />My profile</button>
              ) : (
                <>
                  <button className="button button-secondary" onClick={() => setModal("profile")}><Settings2 size={16} />Edit profile</button>
                  {session ? <button className="button button-secondary" onClick={() => void signOut()}><LogOut size={15} />Sign out</button> : <button className="button button-primary" onClick={() => setModal("signin")}><LogIn size={15} />Create account</button>}
                </>
              )}
            </div>
          </div>
          <section className="profile-hero panel"><div className="profile-avatar">{initials(displayedProfile.display_name)}<span className="profile-online" /></div><div className="profile-main"><div className="profile-name-line"><h2>{displayedProfile.display_name}</h2><span className="member-badge"><Sparkles size={12} />DSA Explorer</span></div><p>{displayedProfile.bio || "Learning something new every day."}</p><div className="profile-meta"><span><CalendarDays size={14} />Member since {displayedProfile.id ? "today" : "Oct 2025"}</span><span><Target size={14} />Daily target: {displayedProfile.daily_goal} questions</span></div></div><div className="profile-stats"><div><strong>{displayedSolved}</strong><span>Solved</span></div><div><strong>{displayedActiveDays}</strong><span>Active days</span></div><div><strong>{displayedStreak}</strong><span>Day streak</span></div></div></section>
          <div className="dashboard-grid profile-grid"><section className="panel profile-platforms"><div className="panel-header"><div><h3>Linked profiles</h3><p>Keep your coding accounts connected</p></div>{!publicProfile && <button className="link-button" onClick={() => setModal("profile")}>Manage <ArrowRight size={14} /></button>}</div><div className="profile-platform-row"><span className="platform-logo lc-logo">L</span><div><strong>LeetCode</strong><small>{displayedProfile.leetcode_username ? `leetcode.com/u/${displayedProfile.leetcode_username}` : "No profile connected"}</small></div>{displayedProfile.leetcode_username && <a href={`https://leetcode.com/u/${displayedProfile.leetcode_username}`} target="_blank" rel="noreferrer" aria-label="Open LeetCode profile"><ArrowUpRight size={16} /></a>}</div><div className="profile-platform-row"><span className="platform-logo gfg-logo">G</span><div><strong>GeeksforGeeks</strong><small>{displayedProfile.gfg_username ? `geeksforgeeks.org/user/${displayedProfile.gfg_username}` : "No profile connected"}</small></div>{displayedProfile.gfg_username && <a href={`https://www.geeksforgeeks.org/user/${displayedProfile.gfg_username}`} target="_blank" rel="noreferrer" aria-label="Open GeeksforGeeks profile"><ArrowUpRight size={16} /></a>}</div><div className="profile-platform-row"><span className="platform-logo gh-logo"><Github size={15} /></span><div><strong>GitHub</strong><small>{displayedProfile.github_username ? `github.com/${displayedProfile.github_username}` : "No profile connected"}</small></div>{displayedProfile.github_username && <a href={`https://github.com/${displayedProfile.github_username}`} target="_blank" rel="noreferrer" aria-label="Open GitHub profile"><ArrowUpRight size={16} /></a>}</div></section><section className="panel profile-pie"><div className="panel-header"><div><h3>Difficulty breakdown</h3><p>Questions you’ve completed</p></div><PieChart size={16} className="muted-icon" /></div><DifficultyPie questions={displayedQuestions} /></section></div>
          <section className="panel solving-history-panel"><div className="panel-header"><div><h3>Problem solving history</h3><p>Daily practice across your tracked questions</p></div><span className="history-total"><CheckCircle2 size={13} />{displayedSolved} solved</span></div><ActivityGrid activity={displayedActivity} /><div className="history-recent"><div className="history-subhead">RECENT SOLVES</div>{displayedQuestions.filter((question) => question.solved).sort((a, b) => (b.solved_at ?? "").localeCompare(a.solved_at ?? "")).slice(0, 4).map((question) => <a className="history-row" href={question.url} key={question.problem_key} target="_blank" rel="noreferrer"><span className={`recent-check ${question.difficulty.toLowerCase()}`}><Check size={14} /></span><span className="history-question"><strong>{question.title}</strong><small>{question.platform} <i /> {question.topic}</small></span><DifficultyBadge difficulty={question.difficulty} /><time>{formatShortDate(question.solved_at)}</time></a>)}{!displayedQuestions.some((question) => question.solved) && <div className="empty-state">Solved questions from the shared tracker will appear here.</div>}</div></section>
          <section className="panel github-panel"><div className="panel-header"><div className="github-title"><span className="github-panel-icon"><Github size={18} /></span><div><h3>GitHub activity</h3><p>{githubMessage || "Recent public activity from this profile"}</p></div></div>{displayedProfile.github_username && <a className="link-button" href={`https://github.com/${displayedProfile.github_username}`} target="_blank" rel="noreferrer">Open GitHub <ArrowUpRight size={14} /></a>}</div>{displayedProfile.github_username ? <ActivityGrid activity={githubActivity} days={91} /> : <div className="github-empty"><Github size={22} /><span>{publicProfile ? "This member has not linked a GitHub profile." : "Connect your GitHub username to see recent contribution activity."}</span>{!publicProfile && <button onClick={() => setModal("profile")}>Connect GitHub <ArrowRight size={14} /></button>}</div>}<div className="github-disclaimer">Public event activity · GitHub’s public events endpoint provides recent activity</div></section>
        </>}
      </div>
    </section>

    {toast && <div className="toast"><span className="toast-mark"><Check size={15} /></span>{toast}<button onClick={() => setToast("")} aria-label="Dismiss notification"><X size={14} /></button></div>}
    {modal === "signin" && <SignInModal close={() => { setModal(null); setOtpSent(false); }} email={email} setEmail={setEmail} otp={otp} setOtp={setOtp} otpSent={otpSent} busy={authBusy} sendOtp={sendOtp} verifyOtp={verifyOtp} />}
    {modal === "profile" && <ProfileModal profile={profile} close={() => setModal(null)} save={saveProfile} signedIn={Boolean(session)} signIn={() => setModal("signin")} />}
  </main>;
}

function SignInModal({ close, email, setEmail, otp, setOtp, otpSent, busy, sendOtp, verifyOtp }: { close: () => void; email: string; setEmail: (value: string) => void; otp: string; setOtp: (value: string) => void; otpSent: boolean; busy: boolean; sendOtp: () => void; verifyOtp: () => void }) {
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}><div className="modal-card signin-card"><button className="modal-close icon-button" onClick={close} aria-label="Close"><X size={18} /></button><span className="modal-icon"><Code2 size={20} /></span><div className="modal-kicker">YOUR JOURNEY, SAVED</div><h2>{otpSent ? "Check your inbox" : "Welcome to trackdsa"}</h2><p>{otpSent ? `Enter the one-time code we sent to ${email}.` : "Sign in with a one-time email code to save your progress and join the leaderboard."}</p><label className="form-label">Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" /></label>{otpSent && <label className="form-label">One-time code<input value={otp} onChange={(event) => setOtp(event.target.value)} placeholder="Enter your code" inputMode="numeric" autoComplete="one-time-code" /></label>}<button className="button button-primary modal-submit" disabled={busy} onClick={otpSent ? verifyOtp : sendOtp}>{busy ? <LoaderCircle className="spin" size={16} /> : <>{otpSent ? <ShieldCheck size={16} /> : <ArrowRight size={16} />}{otpSent ? "Verify and continue" : "Continue with email"}</>}</button><div className="modal-privacy"><ShieldCheck size={13} />No password needed. Your email stays private.</div></div></div>;
}

function ProfileModal({ profile, close, save, signedIn, signIn }: { profile: UserProfile; close: () => void; save: (profile: UserProfile) => void; signedIn: boolean; signIn: () => void }) {
  const [draft, setDraft] = useState(profile);
  const update = (key: keyof UserProfile, value: string | number) => setDraft((current) => ({ ...current, [key]: value }));
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}><div className="modal-card profile-modal"><button className="modal-close icon-button" onClick={close} aria-label="Close"><X size={18} /></button><span className="modal-icon"><UserRound size={19} /></span><div className="modal-kicker">MAKE IT YOURS</div><h2>Edit your profile</h2><p>Your linked usernames help us find your public solving history.</p><label className="form-label">Display name<input value={draft.display_name} onChange={(event) => update("display_name", event.target.value)} placeholder="Your name" /></label><div className="form-two"><label className="form-label"><span><b className="label-logo lc-logo">L</b>LeetCode username</span><input value={draft.leetcode_username} onChange={(event) => update("leetcode_username", event.target.value)} placeholder="username" /></label><label className="form-label"><span><b className="label-logo gfg-logo">G</b>GeeksforGeeks username</span><input value={draft.gfg_username} onChange={(event) => update("gfg_username", event.target.value)} placeholder="username" /></label></div><label className="form-label"><span><Github size={15} />GitHub username</span><input value={draft.github_username} onChange={(event) => update("github_username", event.target.value)} placeholder="username" /></label><label className="form-label">Daily target<div className="target-input"><input type="number" min={1} max={50} value={draft.daily_goal} onChange={(event) => update("daily_goal", Math.max(1, Math.min(50, Number(event.target.value))))} /><span>questions per day</span></div></label><label className="form-label">About you<textarea value={draft.bio ?? ""} onChange={(event) => update("bio", event.target.value)} placeholder="A short line about your journey" rows={2} /></label>{!signedIn && <div className="modal-callout"><ShieldCheck size={15} /><span>Demo changes stay on this device. <button onClick={signIn}>Create an account</button> to save and share your profile.</span></div>}<div className="modal-actions"><button className="button button-secondary" onClick={close}>Cancel</button><button className="button button-primary" onClick={() => save({ ...draft, display_name: draft.display_name.trim() || "New member" })}><Check size={15} />Save profile</button></div></div></div>;
}
