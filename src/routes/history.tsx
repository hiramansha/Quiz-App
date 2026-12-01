import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  Zap,
} from "lucide-react";
import { clearHistory, loadHistory, type Attempt } from "@/lib/history";
import { SUBJECTS } from "@/lib/questions";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "Your quiz history — Quizora" },
      { name: "description", content: "See your past quiz scores, badges, and progress." },
      { property: "og:title", content: "Your quiz history — Quizora" },
      { property: "og:description", content: "See your past quiz scores, badges, and progress." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const [items, setItems] = useState<Attempt[]>([]);
  const [subjectFilter, setSubjectFilter] = useState<string>("all");

  useEffect(() => setItems(loadHistory()), []);

  // Summary Stats
  const stats = useMemo(() => {
    if (!items.length) {
      return { avg: 0, perfectCount: 0, uniqueSubjects: 0, fastPerfect: false, hardWin: false };
    }
    const totalPct = items.reduce((sum, a) => sum + Math.round((a.score / a.total) * 100), 0);
    const perfectCount = items.filter((a) => a.score === a.total && a.total > 0).length;
    const uniqueSubjects = new Set(items.map((a) => a.subjectId)).size;
    const fastPerfect = items.some((a) => a.score === a.total && a.seconds <= 45);
    const hardWin = items.some((a) => a.difficulty.toLowerCase() === "hard" && a.score / a.total >= 0.8);

    return {
      avg: Math.round(totalPct / items.length),
      perfectCount,
      uniqueSubjects,
      fastPerfect,
      hardWin,
    };
  }, [items]);

  // Unlockable Achievements / Badges
  const badges = [
    {
      id: "first-step",
      title: "First Quiz",
      desc: "Complete your very first quiz",
      icon: Sparkles,
      unlocked: items.length >= 1,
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
      unlocked: items.length >= 10,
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

  // Unique played subjects for filter pills
  const playedSubjects = useMemo(() => {
    const map = new Map<string, string>();
    items.forEach((a) => map.set(a.subjectId, a.subjectName));
    return Array.from(map.entries());
  }, [items]);

  const filteredItems = useMemo(() => {
    if (subjectFilter === "all") return items;
    return items.filter((a) => a.subjectId === subjectFilter);
  }, [items, subjectFilter]);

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
              <Trash2 className="h-3.5 w-3.5" /> Clear History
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
                <div className="font-display text-2xl font-bold text-primary">{items.length}</div>
                <div className="text-xs text-muted-foreground">Total Quizzes</div>
              </div>
              <div className="rounded-2xl border border-border bg-card/70 p-4 backdrop-blur">
                <div className="font-display text-2xl font-bold text-success">{stats.avg}%</div>
                <div className="text-xs text-muted-foreground">Average Score</div>
              </div>
              <div className="rounded-2xl border border-border bg-card/70 p-4 backdrop-blur">
                <div className="font-display text-2xl font-bold text-amber-400">{stats.perfectCount}</div>
                <div className="text-xs text-muted-foreground">100% Scores</div>
              </div>
              <div className="rounded-2xl border border-border bg-card/70 p-4 backdrop-blur">
                <div className="font-display text-2xl font-bold text-secondary">
                  {unlockedCount}/{badges.length}
                </div>
                <div className="text-xs text-muted-foreground">Badges Unlocked</div>
              </div>
            </div>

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

            {/* Recent Attempts with Subject Filter */}
            <section className="mt-10">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold">Recent Attempts</h2>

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
                {filteredItems.map((a, i) => {
                  const pct = Math.round((a.score / a.total) * 100);
                  return (
                    <li
                      key={`${a.date}-${i}`}
                      className="rise grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border border-border bg-card/80 p-4 backdrop-blur"
                      style={{ animationDelay: `${i * 0.04}s` }}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 truncate font-semibold">
                          <span>{a.subjectName}</span>
                          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
                            {a.difficulty}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                          <span>{new Date(a.date).toLocaleString()}</span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" /> {a.seconds}s
                          </span>
                          <span>
                            {a.score}/{a.total} correct
                          </span>
                        </div>
                      </div>
                      <div className={`font-display text-2xl font-bold ${pct >= 60 ? "text-success" : "text-secondary"}`}>
                        {pct}%
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
