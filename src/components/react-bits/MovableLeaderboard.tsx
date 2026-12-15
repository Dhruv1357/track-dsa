"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Award,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  GripHorizontal,
  HelpCircle,
  RotateCcw,
  Search,
  Trophy,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { computeAllTimeScore, computeWeeklyScore, SCORE_WEIGHTS } from "@/lib/scoring";

export type LeaderboardMember = {
  id?: string;
  display_name: string;
  leetcode_username?: string;
  solved_count: number;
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
  initials?: string;
  accent?: string;
};

type BoardPeriod = "all-time" | "weekly";
type TableScope = "rest" | "all";

type CardOffset = {
  x: number;
  y: number;
};

interface MovableLeaderboardProps {
  members: LeaderboardMember[];
  currentUsername?: string;
  onInspectMember: (member: LeaderboardMember) => void;
}

const ROWS_PER_PAGE = 6;

function memberInitials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "DS"
  );
}

export function computeMemberScore(member: LeaderboardMember): number {
  return member.score ?? computeAllTimeScore(member);
}

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

const DEFAULT_OFFSETS: Record<string, CardOffset> = {
  "rank-1": { x: 0, y: 0 },
  "rank-2": { x: 0, y: 0 },
  "rank-3": { x: 0, y: 0 },
  "your-rank": { x: 0, y: 0 },
};

function secondsUntilNextProfileRefresh(nowMs: number) {
  const now = new Date(nowMs);
  const next = new Date(nowMs);
  const minute = now.getUTCMinutes();
  if (minute < 17) next.setUTCMinutes(17, 0, 0);
  else if (minute < 47) next.setUTCMinutes(47, 0, 0);
  else next.setUTCHours(now.getUTCHours() + 1, 17, 0, 0);
  return Math.max(0, Math.ceil((next.getTime() - nowMs) / 1000));
}

function formatCountdown(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours
    ? `${hours}h ${String(minutes).padStart(2, "0")}m`
    : `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

export default function MovableLeaderboard({
  members,
  currentUsername,
  onInspectMember,
}: MovableLeaderboardProps) {
  const [query, setQuery] = useState("");
  const [boardPeriod, setBoardPeriod] = useState<BoardPeriod>("all-time");
  const [tableScope, setTableScope] = useState<TableScope>("rest");
  const [page, setPage] = useState(1);
  const [showScoreInfo, setShowScoreInfo] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);

  const [offsets, setOffsets] = useState<Record<string, CardOffset>>(DEFAULT_OFFSETS);
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const [dragTilt, setDragTilt] = useState(0);
  const [topCardKey, setTopCardKey] = useState<string>("rank-1");
  const suppressRankClickRef = useRef(false);
  const dragSessionRef = useRef<{
    key: string;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    lastX: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const nextRefreshIn = nowMs === null ? "—" : formatCountdown(secondsUntilNextProfileRefresh(nowMs));

  const ranked = useMemo(() => {
    const withScore = members.map((m) => ({
      ...m,
      score: m.score ?? computeAllTimeScore(m),
      weeklyScore: m.weekly_score ?? computeWeeklyScore(m),
    }));
    withScore.sort((a, b) => {
      if (boardPeriod === "weekly") {
        return (
          b.weeklyScore - a.weeklyScore ||
          (b.solved_this_week ?? 0) - (a.solved_this_week ?? 0) ||
          b.score - a.score ||
          a.display_name.localeCompare(b.display_name)
        );
      }
      return (
        b.score - a.score ||
        b.solved_count - a.solved_count ||
        a.display_name.localeCompare(b.display_name)
      );
    });
    return withScore.map((item, idx) => ({ ...item, rank: idx + 1 }));
  }, [members, boardPeriod]);

  const yourEntry = useMemo(() => {
    if (!currentUsername) return ranked[1] ?? ranked[0] ?? null;
    return ranked.find((m) => m.leetcode_username === currentUsername) ?? ranked[0] ?? null;
  }, [currentUsername, ranked]);

  const podiumSlots = useMemo(() => {
    const slots: { slotKey: string; visualOrder: "left" | "center" | "right"; member: (typeof ranked)[number] }[] = [];
    if (ranked[1]) slots.push({ slotKey: "rank-2", visualOrder: "left", member: ranked[1] });
    if (ranked[0]) slots.push({ slotKey: "rank-1", visualOrder: "center", member: ranked[0] });
    if (ranked[2]) slots.push({ slotKey: "rank-3", visualOrder: "right", member: ranked[2] });
    return slots;
  }, [ranked]);

  const filteredTableRows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const base = needle || tableScope === "all" ? ranked : ranked.slice(3);
    return needle
      ? base.filter(
          (m) =>
            m.display_name.toLowerCase().includes(needle) ||
            (m.leetcode_username ?? "").toLowerCase().includes(needle),
        )
      : base;
  }, [query, ranked, tableScope]);

  const totalPages = Math.max(1, Math.ceil(filteredTableRows.length / ROWS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(
    () => filteredTableRows.slice((safePage - 1) * ROWS_PER_PAGE, safePage * ROWS_PER_PAGE),
    [filteredTableRows, safePage],
  );

  useEffect(() => {
    setPage(1);
  }, [query, boardPeriod, tableScope]);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session) return;
      const dx = event.clientX - session.startX;
      const dy = event.clientY - session.startY;
      if (!session.moved && Math.hypot(dx, dy) < 5) return;

      if (!session.moved) {
        session.moved = true;
        setDraggingKey(session.key);
        setTopCardKey(session.key);
      }

      const vx = event.clientX - session.lastX;
      session.lastX = event.clientX;
      setDragTilt(clamp(vx * 0.36, -3.5, 3.5));

      const maxX = session.key === "your-rank" ? 680 : 360;
      const minX = session.key === "your-rank" ? -30 : -360;
      setOffsets((prev) => ({
        ...prev,
        [session.key]: {
          x: clamp(session.originX + dx, minX, maxX),
          y: clamp(session.originY + dy, -130, 320),
        },
      }));
    };

    const onUp = () => {
      if (!dragSessionRef.current) return;
      if (dragSessionRef.current.moved && dragSessionRef.current.key === "your-rank") {
        suppressRankClickRef.current = true;
      }
      dragSessionRef.current = null;
      setDraggingKey(null);
      setDragTilt(0);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  const startDrag = (slotKey: string, event: React.PointerEvent<HTMLElement>, allowFromButton = false) => {
    const target = event.target as HTMLElement;
    if (!allowFromButton && target.closest("button, a, input, select")) return;
    if (event.button !== 0 && event.pointerType === "mouse") return;
    const current = offsets[slotKey] ?? { x: 0, y: 0 };
    dragSessionRef.current = {
      key: slotKey,
      startX: event.clientX,
      startY: event.clientY,
      originX: current.x,
      originY: current.y,
      lastX: event.clientX,
      moved: false,
    };
    setTopCardKey(slotKey);
  };

  const resetPositions = () => {
    setOffsets(DEFAULT_OFFSETS);
    setDragTilt(0);
  };

  const hasMovedCards = Object.values(offsets).some((o) => Math.abs(o.x) > 1 || Math.abs(o.y) > 1);

  const handleCardKeyDown = (slotKey: string, event: React.KeyboardEvent<HTMLElement>) => {
    const step = event.shiftKey ? 28 : 14;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setOffsets((p) => ({ ...p, [slotKey]: { x: clamp(p[slotKey].x - step, -360, 360), y: p[slotKey].y } }));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setOffsets((p) => ({ ...p, [slotKey]: { x: clamp(p[slotKey].x + step, -360, 360), y: p[slotKey].y } }));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOffsets((p) => ({ ...p, [slotKey]: { x: p[slotKey].x, y: clamp(p[slotKey].y - step, -130, 320) } }));
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setOffsets((p) => ({ ...p, [slotKey]: { x: p[slotKey].x, y: clamp(p[slotKey].y + step, -130, 320) } }));
    } else if (event.key === "0" || event.key === "Escape") {
      setOffsets((p) => ({ ...p, [slotKey]: { x: 0, y: 0 } }));
    }
  };

  const yourOffset = offsets["your-rank"] ?? { x: 0, y: 0 };
  const yourDragging = draggingKey === "your-rank";

  return (
    <div className="lb-page">
      {/* Editorial Top Control Bar */}
      <section className="lb-toolbar-card">
        <div className="lb-toolbar-top">
          <div className="lb-title-wrap">
            <h1>
              {boardPeriod === "weekly" ? "Weekly " : "Community "}
              <span className="lb-title-accent">Leaderboard</span>
            </h1>
            <div className="lb-help-wrap">
              <button
                type="button"
                className="lb-help-btn"
                aria-label="How leaderboard score is calculated"
                aria-expanded={showScoreInfo}
                onClick={() => setShowScoreInfo((v) => !v)}
              >
                <HelpCircle size={15} />
              </button>
              {showScoreInfo && (
                <div className="lb-help-popover" role="status">
                  <strong>{boardPeriod === "weekly" ? "Weekly Scoring Rules" : "All-Time Scoring Rules"}</strong>
                  <span>
                    {`Easy ${SCORE_WEIGHTS.easy} pts · Medium ${SCORE_WEIGHTS.medium} pts · Hard ${SCORE_WEIGHTS.hard} pts`}
                  </span>
                  <small>
                    {boardPeriod === "weekly"
                      ? `Weekly Score = Weekly Difficulty Pts + (Streak × ${SCORE_WEIGHTS.streakWeeklyBonus}).`
                      : `All-Time Score = Difficulty Pts + (This Week × ${SCORE_WEIGHTS.weeklySolveBonus}) + (Streak × ${SCORE_WEIGHTS.streakAllTimeBonus}).`}
                  </small>
                </div>
              )}
            </div>
          </div>

          <div className="lb-meta-pills">
            <span
              className="lb-status-pill"
              role="timer"
              title="Scheduled for :17 and :47 UTC. GitHub Actions may delay a scheduled run."
              aria-label={`Next scheduled profile refresh in ${nextRefreshIn}`}
            >
              <Clock size={12} />
              <span>Next profile refresh</span>
              <strong>{nextRefreshIn}</strong>
            </span>
            <span className="lb-status-pill">
              <Users size={12} />
              <span>Members</span>
              <strong>{ranked.length}</strong>
            </span>
            {hasMovedCards ? (
              <button type="button" className="lb-status-pill lb-reset-pill" onClick={resetPositions}>
                <RotateCcw size={12} />
                <strong>Reset cards</strong>
              </button>
            ) : (
              <span className="lb-status-pill">
                <GripHorizontal size={12} />
                <span>Drag cards to move</span>
              </span>
            )}
          </div>
        </div>

        <div className="lb-toolbar-controls">
          <label className="lb-search-box">
            <Search size={14} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name and handle..."
              aria-label="Search leaderboard members"
            />
          </label>

          <div className="lb-filter-group">
            <div className="lb-period-tabs" role="tablist" aria-label="Leaderboard timeframe">
              <button
                type="button"
                role="tab"
                aria-selected={boardPeriod === "all-time"}
                className={`lb-period-tab ${boardPeriod === "all-time" ? "active" : ""}`}
                onClick={() => setBoardPeriod("all-time")}
              >
                <Trophy size={13} />
                <span>All-Time</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={boardPeriod === "weekly"}
                className={`lb-period-tab ${boardPeriod === "weekly" ? "active" : ""}`}
                onClick={() => setBoardPeriod("weekly")}
              >
                <CalendarDays size={13} />
                <span>Weekly</span>
              </button>
            </div>

            <label className="lb-select-pill">
              <Users size={13} />
              <select
                aria-label="Table scope"
                value={tableScope}
                onChange={(e) => setTableScope(e.target.value as TableScope)}
              >
                <option value="rest">Ranks #4+</option>
                <option value="all">All Ranks</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      {/* Podium Stage with Draggable "Your Rank" Pill & 3 Movable Podium Cards */}
      <section className="lb-podium-stage" aria-label="Top three movable podium cards">
        {yourEntry && (
          <button
            type="button"
            className={`lb-your-rank-pill ${yourDragging ? "is-dragging" : ""}`}
            style={{
              transform: `translate3d(${yourOffset.x}px, ${yourOffset.y}px, 0) scale(${yourDragging ? 1.05 : 1})`,
              zIndex: yourDragging ? 35 : 9,
            }}
            onPointerDown={(e) => startDrag("your-rank", e, true)}
            onDoubleClick={() => setOffsets((p) => ({ ...p, "your-rank": { x: 0, y: 0 } }))}
            onClick={() => {
              if (suppressRankClickRef.current) {
                suppressRankClickRef.current = false;
                return;
              }
              onInspectMember(yourEntry);
            }}
            title="Drag badge or click to inspect your profile"
          >
            {boardPeriod === "weekly" ? `Weekly Rank #${yourEntry.rank}` : `Your Rank #${yourEntry.rank}`}
          </button>
        )}

        <div className="lb-podium-grid">
          {podiumSlots.map(({ slotKey, visualOrder, member }) => {
            const offset = offsets[slotKey] ?? { x: 0, y: 0 };
            const isMoved = Math.abs(offset.x) > 4 || Math.abs(offset.y) > 4;
            const isDragging = draggingKey === slotKey;
            const rankClass = `is-rank-${member.rank}`;
            const handleLabel = member.leetcode_username || "member";
            const isElevated = topCardKey === slotKey || isDragging;
            const ringRadius = 46;

            return (
              <div
                key={member.id ?? `${slotKey}-${member.display_name}`}
                className={`lb-slot-wrap order-${visualOrder}`}
              >
                {isMoved && (
                  <div className={`lb-slot-anchor ${member.rank === 1 ? "is-tall" : ""}`} aria-hidden="true">
                    <span>#{member.rank} Slot</span>
                  </div>
                )}

                <article
                  tabIndex={0}
                  aria-label={`Rank ${member.rank}, ${member.display_name}, score ${member.score}. Drag or use arrow keys to move card.`}
                  onPointerDown={(e) => startDrag(slotKey, e)}
                  onDoubleClick={() =>
                    setOffsets((prev) => ({
                      ...prev,
                      [slotKey]: { x: 0, y: 0 },
                    }))
                  }
                  onKeyDown={(e) => handleCardKeyDown(slotKey, e)}
                  className={`lb-podium-card ${rankClass} order-${visualOrder} ${isDragging ? "is-dragging" : ""}`}
                  style={{
                    transform: `translate3d(${offset.x}px, ${offset.y}px, 0) rotate(${isDragging ? dragTilt : 0}deg) scale(${isDragging ? 1.03 : 1})`,
                    zIndex: isDragging ? 35 : isElevated ? 14 : member.rank === 1 ? 5 : 3,
                  }}
                >
                  <div className="lb-card-spotlight" aria-hidden="true" />

                  <span className="lb-card-crest" aria-hidden="true">
                    {member.rank === 1 ? <Trophy size={16} /> : <Award size={15} />}
                  </span>

                  <span className="lb-drag-hint" aria-hidden="true" title="Drag to move card">
                    <GripHorizontal size={14} />
                  </span>

                  <div className="lb-avatar-ring">
                    <svg className="lb-emblem-orbit" viewBox="0 0 112 112" aria-hidden="true">
                      <circle cx="56" cy="56" r={ringRadius + 5} className="lb-orbit-track" />
                      <circle cx="56" cy="56" r={ringRadius} className="lb-orbit-progress" />
                    </svg>
                    <span className="lb-emblem-core">
                      <span className="lb-emblem-grid" aria-hidden="true" />
                      <strong>{member.initials ?? memberInitials(member.display_name)}</strong>
                    </span>
                    <span className="lb-rank-badge">{member.rank}</span>
                  </div>

                  <h2 className="lb-card-name">{member.display_name}</h2>

                  <button
                    type="button"
                    className="lb-handle-btn"
                    onClick={() => onInspectMember(member)}
                  >
                    <span>@{handleLabel}</span>
                    <ArrowUpRight size={11} />
                  </button>

                  <div className="lb-mini-stats">
                    {boardPeriod === "weekly" && typeof member.weekly_easy === "number" ? (
                      <>
                        <span><strong>{member.weekly_easy}</strong>E</span>
                        <span className="lb-stat-dot" aria-hidden="true" />
                        <span><strong>{member.weekly_medium ?? 0}</strong>M</span>
                        <span className="lb-stat-dot" aria-hidden="true" />
                        <span><strong>{member.weekly_hard ?? 0}</strong>H</span>
                        <span className="lb-stat-dot" aria-hidden="true" />
                        <span><strong>+{member.solved_this_week ?? 0}</strong> wk</span>
                      </>
                    ) : typeof member.easy_count === "number" ? (
                      <>
                        <span><strong>{member.easy_count}</strong>E</span>
                        <span className="lb-stat-dot" aria-hidden="true" />
                        <span><strong>{member.medium_count ?? 0}</strong>M</span>
                        <span className="lb-stat-dot" aria-hidden="true" />
                        <span><strong>{member.hard_count ?? 0}</strong>H</span>
                        <span className="lb-stat-dot" aria-hidden="true" />
                        <span><strong>{member.streak ?? 0}d</strong> streak</span>
                      </>
                    ) : (
                      <>
                        <span><strong>{member.solved_count}</strong> solved</span>
                        <span className="lb-stat-dot" aria-hidden="true" />
                        <span><strong>+{member.solved_this_week ?? 0}</strong> wk</span>
                        <span className="lb-stat-dot" aria-hidden="true" />
                        <span><strong>{member.streak ?? 0}d</strong> streak</span>
                      </>
                    )}
                  </div>

                  <div className="lb-score-box">
                    <span>{boardPeriod === "weekly" ? "WEEKLY SCORE" : "SCORE"}</span>
                    <strong>
                      {boardPeriod === "weekly"
                        ? member.weeklyScore.toFixed(0)
                        : member.score.toFixed(2)}
                    </strong>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Paginated Rankings Table */}
      <section className="panel lb-table-panel">
        <div className="lb-table-meta-bar">
          <span className="lb-table-caption">
            {query.trim()
              ? `Showing ${filteredTableRows.length} match${filteredTableRows.length === 1 ? "" : "es"}`
              : tableScope === "rest" && ranked.length > 3
                ? `Showing ranks #4–#${ranked.length}`
                : `Showing all ${ranked.length} ranked members`}
          </span>

          <div className="lb-pagination">
            <span>
              Page <strong>{safePage}</strong> of {totalPages}
            </span>
            <button
              type="button"
              className="lb-page-btn"
              disabled={safePage <= 1}
              aria-label="Previous page"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              className="lb-page-btn"
              disabled={safePage >= totalPages}
              aria-label="Next page"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>

        <div className="lb-table-scroll">
          <table className="lb-data-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Rank</th>
                <th>This Week</th>
                <th>Score</th>
                <th>Streak</th>
                <th>Solved</th>
                <th aria-label="Action" />
              </tr>
            </thead>
            <tbody>
              {pagedRows.length ? (
                pagedRows.map((person) => {
                  const isYou = Boolean(currentUsername) && person.leetcode_username === currentUsername;
                  return (
                    <tr
                      key={person.id ?? `${person.rank}-${person.display_name}`}
                      className={isYou ? "is-you-row" : ""}
                    >
                      <td>
                        <div className="lb-row-member">
                          <span className={`avatar avatar-${person.accent ?? "mint"}`}>
                            {person.initials ?? memberInitials(person.display_name)}
                          </span>
                          <div>
                            <strong>
                              {person.display_name}
                              {isYou && <i className="you-tag">YOU</i>}
                            </strong>
                            <small>@{person.leetcode_username || "member"}</small>
                          </div>
                        </div>
                      </td>
                      <td className="lb-col-rank">#{person.rank}</td>
                      <td>
                        <span className="lb-week-pill">
                          <ArrowUpRight size={12} />+{person.solved_this_week ?? 0}
                        </span>
                      </td>
                      <td className="lb-col-score">
                        {boardPeriod === "weekly" ? person.weeklyScore.toFixed(0) : person.score.toFixed(2)}
                      </td>
                      <td>
                        <span className="lb-streak-pill">
                          <Flame size={11} />
                          {person.streak ?? 0}d
                        </span>
                      </td>
                      <td className="lb-col-solved">{person.solved_count}</td>
                      <td className="lb-col-action">
                        <button
                          type="button"
                          className="view-profile-button"
                          onClick={() => onInspectMember(person)}
                        >
                          Profile <ArrowRight size={12} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="empty-state">
                    No members match &ldquo;{query}&rdquo;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
