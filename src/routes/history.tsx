import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Bookmark,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Pencil,
  Sparkles,
  Swords,
  Target,
  Trash2,
  TrendingDown,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { clearHistory, deleteAttempt, loadHistory, updateAttempt, type Attempt } from "@/lib/history";
import { loadBookmarks, toggleBookmark, type BookmarkedQuestion } from "@/lib/bookmarks";
import { SUBJECTS } from "@/lib/questions";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "Your quiz history — Quizora" },
      { name: "description", content: "See your past quiz scores, badges, charts, and saved questions." },
      { property: "og:title", content: "Your quiz history — Quizora" },
      { property: "og:description", content: "See your past quiz scores, badges, charts, and saved questions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const [items, setItems] = useState<Attempt[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkedQuestion[]>([]);
  const [subjectFilter, setSubjectFilter] = useState<string>("all");

  // Edit Attempt Modal State
  const [editingItem, setEditingItem] = useState<Attempt | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editScore, setEditScore] = useState(0);
  const [editDifficulty, setEditDifficulty] = useState("");

  useEffect(() => {
    setItems(loadHistory());
    setBookmarks(loadBookmarks());
  }, []);

  // Separate 1v1 Battles from Solo Quizzes
  const battleItems = useMemo(() => items.filter((a) => a.subjectId === "battle-1v1"), [items]);
  const soloItems = useMemo(() => items.filter((a) => a.subjectId !== "battle-1v1"), [items]);

  // Summary Stats (based on solo quizzes)
  const stats = useMemo(() => {
    if (!soloItems.length) {
      return { avg: 0, perfectCount: 0, uniqueSubjects: 0, fastPerfect: false, hardWin: false };
    }
    const totalPct = soloItems.reduce((sum, a) => sum + Math.round((a.score / a.total) * 100), 0);
    const perfectCount = soloItems.filter((a) => a.score === a.total && a.total > 0).length;
    const uniqueSubjects = new Set(soloItems.map((a) => a.subjectId)).size;
    const fastPerfect = soloItems.some((a) => a.score === a.total && a.seconds <= 45);
    const hardWin = soloItems.some((a) => a.difficulty.toLowerCase() === "hard" && a.score / a.total >= 0.8);

    return {
      avg: Math.round(totalPct / soloItems.length),
      perfectCount,
      uniqueSubjects,
      fastPerfect,
      hardWin,
    };
  }, [soloItems]);

  // Subject-wise Performance Chart Data (excludes daily-challenge and 1v1 battles)
  const chartData = useMemo(() => {
    const grouped: Record<string, { id: string; name: string; totalPct: number; count: number }> = {};
    for (const a of soloItems) {
      if (a.subjectId === "daily-challenge") continue;
      const pct = Math.round((a.score / a.total) * 100);
      if (!grouped[a.subjectId]) {
        grouped[a.subjectId] = { id: a.subjectId, name: a.subjectName, totalPct: 0, count: 0 };
      }
      grouped[a.subjectId]!.totalPct += pct;
      grouped[a.subjectId]!.count += 1;
    }
    return Object.values(grouped)
      .map((g) => ({
        id: g.id,
        name: g.name.length > 12 ? `${g.name.slice(0, 11)}…` : g.name,
        fullName: g.name,
        avg: Math.round(g.totalPct / g.count),
        attempts: g.count,
      }))
      .sort((a, b) => b.avg - a.avg);
  }, [soloItems]);

  // Weakest Subject Recommendation
  const weakestSubject = useMemo(() => {
    const valid = chartData.filter((c) => SUBJECTS.some((s) => s.id === c.id) && c.avg < 85);
    if (!valid.length) return null;
    return valid[valid.length - 1]!;
  }, [chartData]);

  // Unlockable Achievements / Badges
  const badges = [
    {
      id: "first-step",
      title: "First Quiz",
      desc: "Complete your very first quiz",
      icon: Sparkles,
      unlocked: soloItems.length >= 1,
    },
    {
      id: "perfectionist",
      title: "100% Club",
      desc: "Score 100% on any quiz",
      icon: Crown,
      unlocked: stats.perfectCount >= 1,
    },
    {
      id: "all-rounder",
      title: "All-Rounder",
      desc: `Try at least ${Math.min(5, SUBJECTS.length)} different subjects`,
      icon: Target,
      unlocked: stats.uniqueSubjects >= Math.min(5, SUBJECTS.length),
    },
    {
      id: "dedicated",
      title: "Quiz Enthusiast",
      desc: "Complete 10 or more quizzes",
      icon: Flame,
      unlocked: soloItems.length >= 10,
    },
    {
      id: "speed-demon",
      title: "Speed Demon",
      desc: "Get 100% in 45 seconds or less",
      icon: Zap,
      unlocked: stats.fastPerfect,
    },
    {
      id: "hard-master",
      title: "Hard Mode Pro",
      desc: "Score 80%+ on Hard difficulty",
      icon: Trophy,
      unlocked: stats.hardWin,
    },
  ];

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  // Unique played solo subjects for filter pills
  const playedSubjects = useMemo(() => {
    const map = new Map<string, string>();
    soloItems.forEach((a) => map.set(a.subjectId, a.subjectName));
    return Array.from(map.entries());
  }, [soloItems]);

  const filteredSoloItems = useMemo(() => {
    if (subjectFilter === "all") return soloItems;
    return soloItems.filter((a) => a.subjectId === subjectFilter);
  }, [soloItems, subjectFilter]);

  function handleRemoveBookmark(b: BookmarkedQuestion) {
    toggleBookmark(b);
    setBookmarks(loadBookmarks());
  }

  function handleDeleteOne(date: number) {
    if (window.confirm("Delete this record?")) {
      const updated = deleteAttempt(date);
      setItems(updated);
    }
  }

  function openEditModal(item: Attempt) {
    setEditingItem(item);
    setEditTitle(item.subjectName.replace(/^⚔️\s*/, ""));
    setEditScore(item.score);
    setEditDifficulty(item.difficulty);
  }

  function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingItem) return;
    const isBattle = editingItem.subjectId === "battle-1v1";
    const formattedName = isBattle
      ? `⚔️ ${editTitle.trim() || "1v1 Battle"}`
      : editTitle.trim() || editingItem.subjectName;
    const safeScore = Math.min(editingItem.total, Math.max(0, Number(editScore) || 0));

    const updated = updateAttempt(editingItem.date, {
      subjectName: formattedName,
      score: safeScore,
      difficulty: editDifficulty.trim() || editingItem.difficulty,
    });
    setItems(updated);
    setEditingItem(null);
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="blob left-[-10%] top-[-10%] h-80 w-80 bg-secondary" />
      <div className="blob bottom-[-10%] right-[-10%] h-80 w-80 bg-accent [animation-delay:-5s]" />

      <div className="relative mx-auto max-w-4xl px-6 py-10">
        {/* Top Bar */}
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Home
          </Link>
          {items.length > 0 && (
            <button
              onClick={() => {
                if (window.confirm("Clear all quiz history and badges?")) {
                  clearHistory();
                  setItems([]);
                }
              }}
              className="flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/10 px-3.5 py-1.5 text-xs font-medium text-destructive transition hover:bg-destructive/20"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear All
            </button>
          )}
        </div>

        <h1 className="rise mt-6 text-4xl font-bold">
          Your <span className="text-gradient">progress & history</span>
        </h1>

        {items.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-border bg-card/60 p-12 text-center backdrop-blur">
            <Trophy className="mx-auto h-12 w-12 text-muted-foreground/50" />
            <p className="mt-4 text-muted-foreground">
              No quizzes yet.{" "}
              <Link to="/" className="font-semibold text-primary underline">
                Take your first one
              </Link>{" "}
              to unlock achievements!
            </p>
          </div>
        ) : (
          <>
            {/* Overview Stats */}
            <div className="rise mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-border bg-card/70 p-4 backdrop-blur">
                <div className="font-display text-2xl font-bold text-primary">{soloItems.length}</div>
                <div className="text-xs text-muted-foreground">Solo Quizzes</div>
              </div>
              <div className="rounded-2xl border border-border bg-card/70 p-4 backdrop-blur">
                <div className="font-display text-2xl font-bold text-success">{stats.avg}%</div>
                <div className="text-xs text-muted-foreground">Average Score</div>
              </div>
              <div className="rounded-2xl border border-border bg-card/70 p-4 backdrop-blur">
                <div className="font-display text-2xl font-bold text-cyan-400">{battleItems.length}</div>
                <div className="text-xs text-muted-foreground">1v1 Battles</div>
              </div>
              <div className="rounded-2xl border border-border bg-card/70 p-4 backdrop-blur">
                <div className="font-display text-2xl font-bold text-secondary">
                  {unlockedCount}/{badges.length}
                </div>
                <div className="text-xs text-muted-foreground">Badges Unlocked</div>
              </div>
            </div>

            {/* Smart Focus Recommendation Banner */}
            {weakestSubject && (
              <div className="rise mt-6 flex flex-col items-center justify-between gap-4 rounded-3xl border border-amber-500/30 bg-amber-500/10 p-5 sm:flex-row">
                <div className="flex items-center gap-3.5">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amber-400/20 text-amber-300">
                    <TrendingDown className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-amber-300">
                      Focus Area: {weakestSubject.fullName} ({weakestSubject.avg}% avg)
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Boost your weakest subject to push your overall average even higher!
                    </p>
                  </div>
                </div>
                <Link
                  to="/quiz/$subject"
                  params={{ subject: weakestSubject.id }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-400 px-4 py-2 text-xs font-bold text-black transition hover:opacity-90"
                >
                  Practice Now <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {/* Subject Performance Bar Chart (Clean — Solo Subjects Only) */}
            {chartData.length > 0 && (
              <section className="rise mt-10 rounded-3xl border border-border bg-card/70 p-6 backdrop-blur">
                <div className="mb-4 flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-primary" />
                  <h2 className="text-xl font-bold">Subject Accuracy</h2>
                </div>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis domain={[0, 100]} stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip
                        cursor={{ fill: "rgba(255,255,255,0.05)" }}
                        contentStyle={{
                          backgroundColor: "#14141f",
                          borderColor: "#2a2a3d",
                          borderRadius: "12px",
                          fontSize: "12px",
                        }}
                        formatter={(value) => [`${value}% Avg`, "Accuracy"]}
                      />
                      <Bar dataKey="avg" radius={[8, 8, 0, 0]}>
                        {chartData.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.avg >= 80 ? "#c4f042" : entry.avg >= 60 ? "#22d3ee" : "#f472b6"}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}

            {/* Dedicated 1v1 Battle Match Records Section */}
            {battleItems.length > 0 && (
              <section className="rise mt-10">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Swords className="h-5 w-5 text-cyan-400" />
                    <h2 className="text-xl font-bold">1v1 Battle Records ({battleItems.length})</h2>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {battleItems.map((b, i) => {
                    const cleanTitle = b.subjectName.replace(/^⚔️\s*/, "");
                    return (
                      <div
                        key={`${b.date}-${i}`}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-cyan-400/30 bg-cyan-400/5 p-4 backdrop-blur"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-foreground">{cleanTitle}</div>
                          <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                            <span>{new Date(b.date).toLocaleDateString()}</span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {b.seconds}s total
                            </span>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <div className="rounded-xl bg-cyan-400/15 px-3 py-1.5 text-center">
                            <div className="font-display text-sm font-bold text-cyan-400">
                              {b.score}/{b.total}
                            </div>
                            <div className="text-[10px] uppercase text-muted-foreground">Top Score</div>
                          </div>
                          <button
                            onClick={() => openEditModal(b)}
                            title="Edit battle record"
                            className="rounded-full p-1.5 text-muted-foreground transition hover:bg-cyan-400/15 hover:text-cyan-400"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteOne(b.date)}
                            title="Delete battle record"
                            className="rounded-full p-1.5 text-muted-foreground transition hover:bg-destructive/15 hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Saved / Bookmarked Questions Section */}
            {bookmarks.length > 0 && (
              <section className="rise mt-10">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Bookmark className="h-5 w-5 fill-amber-400 text-amber-400" />
                    <h2 className="text-xl font-bold">Saved Questions ({bookmarks.length})</h2>
                  </div>
                  <Link
                    to="/quiz/$subject"
                    params={{ subject: "saved" }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-4 py-1.5 text-xs font-semibold text-amber-400 transition hover:bg-amber-400/25"
                  >
                    Practice All Saved <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="space-y-3">
                  {bookmarks.map((b, i) => (
                    <div
                      key={`${b.q}-${i}`}
                      className="flex items-start justify-between gap-4 rounded-2xl border border-amber-400/25 bg-card/80 p-4 backdrop-blur"
                    >
                      <div className="min-w-0">
                        <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-400">
                          {b.subjectName}
                        </span>
                        <p className="mt-2 text-sm font-semibold">{b.q}</p>
                        <p className="mt-1 text-xs text-success">Answer: {b.options[b.answer]}</p>
                      </div>
                      <button
                        onClick={() => handleRemoveBookmark(b)}
                        title="Remove bookmark"
                        className="rounded-full p-2 text-muted-foreground transition hover:bg-destructive/15 hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Achievements / Badges Grid */}
            <section className="rise mt-10">
              <div className="mb-4 flex items-center gap-2">
                <Award className="h-5 w-5 text-primary" />
                <h2 className="text-xl font-bold">Achievements</h2>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {badges.map((b) => {
                  const Icon = b.icon;
                  return (
                    <div
                      key={b.id}
                      className={`flex items-start gap-3.5 rounded-2xl border p-4 transition ${
                        b.unlocked
                          ? "border-primary/40 bg-primary/5 shadow-sm"
                          : "border-border bg-card/40 opacity-50 grayscale"
                      }`}
                    >
                      <div
                        className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                          b.unlocked ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <h3 className="truncate text-sm font-bold">{b.title}</h3>
                          {b.unlocked && <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />}
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">{b.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Recent Solo Attempts with Subject Filter + Individual Edit/Delete */}
            {soloItems.length > 0 && (
              <section className="mt-10">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-xl font-bold">Recent Solo Attempts</h2>

                  {playedSubjects.length > 1 && (
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() => setSubjectFilter("all")}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                          subjectFilter === "all"
                            ? "bg-primary text-primary-foreground"
                            : "border border-border bg-card/60 text-muted-foreground hover:border-primary"
                        }`}
                      >
                        All
                      </button>
                      {playedSubjects.map(([subId, subName]) => (
                        <button
                          key={subId}
                          onClick={() => setSubjectFilter(subId)}
                          className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                            subjectFilter === subId
                              ? "bg-primary text-primary-foreground"
                              : "border border-border bg-card/60 text-muted-foreground hover:border-primary"
                          }`}
                        >
                          {subName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <ul className="space-y-3">
                  {filteredSoloItems.map((a, i) => {
                    const pct = Math.round((a.score / a.total) * 100);
                    return (
                      <li
                        key={`${a.date}-${i}`}
                        className="rise flex items-center justify-between gap-4 rounded-2xl border border-border bg-card/80 p-4 backdrop-blur"
                        style={{ animationDelay: `${i * 0.04}s` }}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 truncate font-semibold">
                            <span>{a.subjectName}</span>
                            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
                              {a.difficulty}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                            <span>{new Date(a.date).toLocaleString()}</span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {a.seconds}s
                            </span>
                            <span>
                              {a.score}/{a.total} correct
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <div className={`mr-1 font-display text-2xl font-bold ${pct >= 60 ? "text-success" : "text-secondary"}`}>
                            {pct}%
                          </div>
                          <button
                            onClick={() => openEditModal(a)}
                            title="Edit attempt"
                            className="rounded-full p-2 text-muted-foreground transition hover:bg-primary/15 hover:text-primary"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteOne(a.date)}
                            title="Delete attempt"
                            className="rounded-full p-2 text-muted-foreground transition hover:bg-destructive/15 hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </>
        )}
      </div>

      {/* Edit Single Record Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="pop w-full max-w-sm rounded-3xl border border-border bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold">Edit Record</h3>
              <button
                onClick={() => setEditingItem(null)}
                className="rounded-full p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">Title / Subject</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Score (Max {editingItem.total})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={editingItem.total}
                    required
                    value={editScore}
                    onChange={(e) => setEditScore(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Difficulty / Mode</label>
                  <input
                    type="text"
                    required
                    value={editDifficulty}
                    onChange={(e) => setEditDifficulty(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-primary"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-full bg-primary py-3 font-semibold text-primary-foreground shadow-glow transition hover:scale-[1.02]"
              >
                Save Changes
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
