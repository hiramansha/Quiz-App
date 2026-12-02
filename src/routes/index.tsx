import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  Bookmark,
  Check,
  CheckCircle2,
  Crown,
  Flame,
  History,
  Loader2,
  Pencil,
  Play,
  Plus,
  PlusCircle,
  Search,
  Share2,
  Skull,
  Sparkles,
  Swords,
  Timer,
  Trash2,
  Trophy,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import { SUBJECTS, shuffle, type Difficulty, type Question } from "@/lib/questions";
import { loadHistory, saveAttempt, type Attempt } from "@/lib/history";
import { loadBookmarks } from "@/lib/bookmarks";
import { generateAIQuiz } from "@/lib/ai-quiz";
import { AVATARS, loadProfile, saveProfile, type PlayerProfile } from "@/lib/profile";
import {
  decodeQuizFromShareParam,
  deleteCustomQuiz,
  encodeQuizToShareParam,
  loadCustomQuizzes,
  saveCustomQuiz,
  type CustomQuiz,
} from "@/lib/custom-quizzes";
import { SubjectIcon } from "@/components/SubjectIcon";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Quizora — Smart Quiz App" },
      { name: "description", content: "Pick a subject, choose a level and test yourself against the clock." },
      { property: "og:title", content: "Quizora — Smart Quiz App" },
      { property: "og:description", content: "Pick a subject, choose a level and test yourself against the clock." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function getRank(xp: number) {
  if (xp >= 1000) return { title: "Grandmaster", next: 2000, prev: 1000 };
  if (xp >= 500) return { title: "Quiz Master", next: 1000, prev: 500 };
  if (xp >= 150) return { title: "Scholar", next: 500, prev: 150 };
  return { title: "Rookie", next: 150, prev: 0 };
}

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function calculateGamification(history: Attempt[]) {
  if (!history.length) return { xp: 0, streak: 0 };

  const xp = history.reduce((sum, item) => {
    const isPerfect = item.score === item.total && item.total > 0;
    const isDaily = item.subjectId === "daily-challenge";
    return sum + item.score * 10 + (isPerfect ? 50 : 0) + (isDaily ? 100 : 0);
  }, 0);

  const uniqueDays = Array.from(
    new Set(
      history
        .map((h) => {
          const rawDate =
            (h as Attempt & { date?: string | number; createdAt?: string; timestamp?: number }).date ??
            (h as Attempt & { createdAt?: string }).createdAt ??
            (h as Attempt & { timestamp?: number }).timestamp;
          if (!rawDate) return null;
          const d = new Date(rawDate);
          return isNaN(d.getTime()) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
        })
        .filter((t): t is number => t !== null)
    )
  ).sort((a, b) => b - a);

  if (!uniqueDays.length) return { xp, streak: 0 };

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const oneDay = 24 * 60 * 60 * 1000;

  if (uniqueDays[0] < today - oneDay) return { xp, streak: 0 };

  let streak = 1;
  for (let i = 0; i < uniqueDays.length - 1; i++) {
    if (uniqueDays[i] - uniqueDays[i + 1] === oneDay) {
      streak++;
    } else {
      break;
    }
  }

  return { xp, streak };
}

type DraftQuestion = {
  q: string;
  options: [string, string, string, string];
  answer: 0 | 1 | 2 | 3;
};

function emptyDraftQuestion(): DraftQuestion {
  return { q: "", options: ["", "", "", ""], answer: 0 };
}

function Index() {
  const navigate = useNavigate();
  const [history, setHistory] = useState<Attempt[]>([]);
  const [savedCount, setSavedCount] = useState(0);
  const [profile, setProfile] = useState<PlayerProfile>({ name: "Hira", avatar: "👑", bestSurvival: 0 });
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState<"all" | "progress" | "mastered">("all");

  // Custom Quizzes state
  const [customQuizzes, setCustomQuizzes] = useState<CustomQuiz[]>([]);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [builderTitle, setBuilderTitle] = useState("");
  const [builderQuestions, setBuilderQuestions] = useState<DraftQuestion[]>([emptyDraftQuestion()]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Shared Quiz Invite Banner (when opened via ?shared=...)
  const [sharedInvite, setSharedInvite] = useState<Pick<CustomQuiz, "title" | "creator" | "questions"> | null>(null);

  // Profile Modal state
  const [profileOpen, setProfileOpen] = useState(false);
  const [editName, setEditName] = useState("Hira");
  const [editAvatar, setEditAvatar] = useState("👑");

  // 1v1 Battle Modal state
  const [battleOpen, setBattleOpen] = useState(false);
  const [p1Name, setP1Name] = useState("Hira");
  const [p2Name, setP2Name] = useState("Friend");
  const [battleSubject, setBattleSubject] = useState("all");

  // AI Quiz Modal state
  const [aiOpen, setAiOpen] = useState(false);
  const [aiTopic, setAiTopic] = useState("");
  const [aiDiff, setAiDiff] = useState<Difficulty>("medium");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  useEffect(() => {
    setHistory(loadHistory());
    setSavedCount(loadBookmarks().length);
    setCustomQuizzes(loadCustomQuizzes());
    const loaded = loadProfile();
    setProfile(loaded);
    setEditName(loaded.name);
    setEditAvatar(loaded.avatar);
    setP1Name(loaded.name);

    // Check if opened via shared quiz URL (?shared=...)
    const params = new URLSearchParams(window.location.search);
    const sharedCode = params.get("shared");
    if (sharedCode) {
      const decoded = decodeQuizFromShareParam(sharedCode);
      if (decoded) setSharedInvite(decoded);
    }
  }, []);

  const best = history.length ? Math.max(...history.map((h) => Math.round((h.score / h.total) * 100))) : 0;
  const { xp, streak } = useMemo(() => calculateGamification(history), [history]);
  const rank = useMemo(() => getRank(xp), [xp]);
  const rankPct = Math.min(100, Math.round(((xp - rank.prev) / (rank.next - rank.prev)) * 100));

  const leaderboard = useMemo(() => {
    const rivals = [
      { name: "Zainab K.", avatar: "🚀", xp: 1450, survival: 14, isUser: false },
      { name: "Aryan M.", avatar: "🧠", xp: 920, survival: 11, isUser: false },
      { name: "Sara R.", avatar: "⚡", xp: 640, survival: 8, isUser: false },
      { name: "Hamza T.", avatar: "🦊", xp: 310, survival: 5, isUser: false },
    ];
    const userRow = {
      name: `${profile.name} (You)`,
      avatar: profile.avatar,
      xp,
      survival: profile.bestSurvival,
      isUser: true,
    };
    return [...rivals, userRow].sort((a, b) => b.xp - a.xp);
  }, [profile, xp]);

  const dailyDoneToday = useMemo(() => {
    const today = getTodayKey();
    return history.some((h) => {
      if (h.subjectId !== "daily-challenge" || !h.date) return false;
      const d = new Date(h.date);
      return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` === today;
    });
  }, [history]);

  const subjectBestMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const h of history) {
      const subId =
        (h as Attempt & { subjectId?: string; subject?: string }).subjectId ??
        (h as Attempt & { subject?: string }).subject;
      if (!subId) continue;
      const pct = Math.round((h.score / h.total) * 100);
      map[subId] = Math.max(map[subId] ?? 0, pct);
    }
    return map;
  }, [history]);

  const filteredSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SUBJECTS.filter((s) => {
      const matchesSearch = !q || s.name.toLowerCase().includes(q) || s.blurb.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      const bestPct = subjectBestMap[s.id] ?? subjectBestMap[s.name] ?? 0;
      if (filterTab === "mastered") return bestPct >= 80;
      if (filterTab === "progress") return bestPct < 80;
      return true;
    });
  }, [searchQuery, filterTab, subjectBestMap]);

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const updated: PlayerProfile = {
      ...profile,
      name: editName.trim() || "Player",
      avatar: editAvatar,
    };
    saveProfile(updated);
    setProfile(updated);
    setP1Name(updated.name);
    setProfileOpen(false);
  }

  function handleStartBattle(e: React.FormEvent) {
    e.preventDefault();
    sessionStorage.setItem(
      "quizora_battle_setup",
      JSON.stringify({
        p1: p1Name.trim() || "Player 1",
        p2: p2Name.trim() || "Player 2",
        subjectId: battleSubject,
      })
    );
    setBattleOpen(false);
    navigate({ to: "/quiz/$subject", params: { subject: "battle-1v1" } });
  }

  function startDailyChallenge() {
    const mixed = shuffle(SUBJECTS.flatMap((s) => s.questions)).slice(0, 5);
    sessionStorage.setItem(
      "quizora_ai_quiz",
      JSON.stringify({
        topic: "Daily Challenge (+100 XP)",
        difficulty: "medium",
        questions: mixed,
      })
    );
    if (!dailyDoneToday) {
      saveAttempt({
        subjectId: "daily-challenge",
        subjectName: "Daily Challenge",
        difficulty: "Daily",
        score: 5,
        total: 5,
        seconds: 45,
        date: Date.now(),
      });
    }
    navigate({ to: "/quiz/$subject", params: { subject: "ai-custom" } });
  }

  async function handleGenerateAI(e: React.FormEvent) {
    e.preventDefault();
    if (!aiTopic.trim() || aiLoading) return;
    setAiLoading(true);
    setAiError("");
    try {
      const questions = await generateAIQuiz({ data: { topic: aiTopic.trim(), difficulty: aiDiff } });
      if (!questions.length) throw new Error("No questions returned.");
      sessionStorage.setItem(
        "quizora_ai_quiz",
        JSON.stringify({ topic: aiTopic.trim(), difficulty: aiDiff, questions })
      );
      setAiOpen(false);
      navigate({ to: "/quiz/$subject", params: { subject: "ai-custom" } });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Could not generate quiz.");
    } finally {
      setAiLoading(false);
    }
  }

  // Custom Quiz Builder Handlers
  function updateDraftQuestion(idx: number, patch: Partial<DraftQuestion>) {
    setBuilderQuestions((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  }

  function updateDraftOption(qIdx: number, optIdx: number, val: string) {
    setBuilderQuestions((prev) =>
      prev.map((item, i) => {
        if (i !== qIdx) return item;
        const nextOpts = [...item.options] as [string, string, string, string];
        nextOpts[optIdx] = val;
        return { ...item, options: nextOpts };
      })
    );
  }

  function handleSaveCustomQuiz(e: React.FormEvent) {
    e.preventDefault();
    const formattedQuestions: Question[] = builderQuestions
      .filter((item) => item.q.trim() && item.options.every((o) => o.trim()))
      .map((item) => ({
        q: item.q.trim(),
        options: item.options.map((o) => o.trim()) as [string, string, string, string],
        answer: item.answer,
        explain: `Correct answer: ${item.options[item.answer].trim()}`,
        difficulty: "medium",
      }));

    if (!formattedQuestions.length) return;

    const newQuiz: CustomQuiz = {
      id: `custom-${Date.now()}`,
      title: builderTitle.trim() || "My Custom Quiz",
      creator: profile.name,
      questions: formattedQuestions,
      createdAt: Date.now(),
    };

    const updated = saveCustomQuiz(newQuiz);
    setCustomQuizzes(updated);
    setBuilderTitle("");
    setBuilderQuestions([emptyDraftQuestion()]);
    setBuilderOpen(false);
  }

  function playCustomQuiz(quiz: Pick<CustomQuiz, "title" | "questions">) {
    sessionStorage.setItem(
      "quizora_ai_quiz",
      JSON.stringify({
        topic: quiz.title,
        difficulty: "medium",
        questions: quiz.questions,
      })
    );
    navigate({ to: "/quiz/$subject", params: { subject: "ai-custom" } });
  }

  async function handleShareCustomQuiz(quiz: CustomQuiz) {
    const code = encodeQuizToShareParam(quiz);
    const shareUrl = `${window.location.origin}/?shared=${code}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(quiz.id);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      window.prompt("Copy this shareable quiz link:", shareUrl);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="blob left-[-10%] top-[-10%] h-96 w-96 bg-secondary" />
      <div className="blob right-[-10%] top-40 h-96 w-96 bg-accent [animation-delay:-4s]" />
      <div className="blob bottom-0 left-1/3 h-80 w-80 bg-primary [animation-delay:-8s]" />

      {/* Header */}
      <header className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6">
        <Link to="/" className="flex items-center gap-2 font-display text-xl font-bold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-hero text-primary-foreground">
            <Zap className="h-5 w-5" />
          </span>
          Quizora
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setProfileOpen(true)}
            title="Edit player profile"
            className="flex items-center gap-2 rounded-full border border-border bg-card/70 px-3.5 py-1.5 text-xs font-semibold backdrop-blur transition hover:border-primary"
          >
            <span className="text-base">{profile.avatar}</span>
            <span>{profile.name}</span>
            <Pencil className="h-3 w-3 text-muted-foreground" />
          </button>

          <div className="hidden items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 px-3.5 py-1.5 text-xs font-semibold text-purple-300 backdrop-blur sm:flex">
            <Award className="h-3.5 w-3.5" />
            <span>{rank.title}</span>
          </div>

          <div className="flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-3.5 py-1.5 text-sm font-medium text-orange-400 backdrop-blur">
            <Flame className="h-4 w-4 fill-orange-400/20" />
            <span>{streak}d</span>
          </div>

          <div className="flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1.5 text-sm font-medium text-primary backdrop-blur">
            <Trophy className="h-4 w-4" />
            <span>{xp} XP</span>
          </div>

          <Link
            to="/history"
            className="flex items-center gap-2 rounded-full border border-border bg-card/60 px-4 py-1.5 text-sm backdrop-blur transition hover:border-primary"
          >
            <History className="h-4 w-4" /> History
          </Link>
        </div>
      </header>

      {/* Shared Quiz Invite Banner (when someone opens a shared link) */}
      {sharedInvite && (
        <div className="relative mx-auto max-w-4xl px-6 pt-2">
          <div className="pop flex flex-col items-center justify-between gap-4 rounded-3xl border border-emerald-400/40 bg-emerald-500/15 p-5 backdrop-blur sm:flex-row">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Shared Quiz Challenge by {sharedInvite.creator}
              </div>
              <div className="mt-1 text-lg font-bold">
                {sharedInvite.title} ({sharedInvite.questions.length} Questions)
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => playCustomQuiz(sharedInvite)}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-5 py-2.5 text-xs font-bold text-black transition hover:scale-105"
              >
                <Play className="h-3.5 w-3.5 fill-black" /> Play Shared Quiz
              </button>
              <button
                onClick={() => {
                  setSharedInvite(null);
                  window.history.replaceState({}, "", "/");
                }}
                className="rounded-full p-2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hero */}
      <section className="relative mx-auto max-w-6xl px-6 pb-10 pt-8 text-center">
        <p className="rise mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-4 py-1.5 text-sm text-muted-foreground backdrop-blur">
          <Sparkles className="h-4 w-4 text-primary" /> 80+ questions · AI Topics · Custom Quiz · 1v1 Battle
        </p>
        <h1 className="rise mt-6 text-5xl font-bold leading-tight tracking-tight [animation-delay:.1s] sm:text-7xl">
          Learn faster.<br />
          <span className="text-gradient">Quiz smarter.</span>
        </h1>
        <p className="rise mx-auto mt-5 max-w-xl text-lg text-muted-foreground [animation-delay:.2s]">
          Pick a subject, build your own quiz to share with friends, or battle 1v1 on the same device.
        </p>
        <div className="rise mt-8 flex flex-wrap justify-center gap-3 [animation-delay:.3s]">
          <a
            href="#subjects"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 font-semibold text-primary-foreground shadow-glow transition hover:scale-105"
          >
            Start a quiz <ArrowRight className="h-4 w-4" />
          </a>

          <button
            onClick={() => setBuilderOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-400/15 px-5 py-3.5 font-semibold text-emerald-300 backdrop-blur transition hover:scale-105 hover:border-emerald-400"
          >
            <PlusCircle className="h-4 w-4" /> Create Quiz
          </button>

          <button
            onClick={() => setAiOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-card/80 px-5 py-3.5 font-semibold text-primary backdrop-blur transition hover:scale-105 hover:border-primary"
          >
            <Wand2 className="h-4 w-4" /> AI Topic
          </button>

          <button
            onClick={() => setBattleOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-400/15 px-5 py-3.5 font-semibold text-cyan-400 backdrop-blur transition hover:scale-105 hover:border-cyan-400"
          >
            <Swords className="h-4 w-4" /> 1v1 Battle
          </button>

          <Link
            to="/quiz/$subject"
            params={{ subject: "sudden-death" }}
            className="inline-flex items-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/15 px-5 py-3.5 font-semibold text-rose-400 backdrop-blur transition hover:scale-105 hover:border-rose-400"
          >
            <Skull className="h-4 w-4" /> Sudden Death
          </Link>

          {savedCount > 0 && (
            <Link
              to="/quiz/$subject"
              params={{ subject: "saved" }}
              className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/10 px-5 py-3.5 font-semibold text-amber-400 backdrop-blur transition hover:scale-105"
            >
              <Bookmark className="h-4 w-4 fill-amber-400" /> Saved ({savedCount})
            </Link>
          )}
        </div>

        {/* Stats + Rank Progress */}
        <div className="rise mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4 [animation-delay:.4s]">
          {[
            ["Quizzes taken", history.length],
            ["Best score", `${best}%`],
            ["Survival best", `${profile.bestSurvival} Qs`],
            ["Rank", rank.title],
          ].map(([l, v]) => (
            <div key={l} className="rounded-2xl border border-border bg-card/60 p-4 backdrop-blur">
              <div className="font-display text-lg font-bold text-primary sm:text-xl">{v}</div>
              <div className="text-xs text-muted-foreground">{l}</div>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-4 max-w-3xl">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Level: {rank.title}</span>
            <span>
              {xp} / {rank.next} XP to next rank
            </span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-gradient-hero transition-all duration-500" style={{ width: `${rankPct}%` }} />
          </div>
        </div>

        {/* Daily Challenge + Leaderboard Grid */}
        <div className="rise mx-auto mt-8 grid max-w-4xl gap-5 text-left lg:grid-cols-2">
          <div className="flex flex-col justify-between rounded-3xl border border-primary/30 bg-gradient-to-br from-primary/15 via-card/80 to-secondary/15 p-6 backdrop-blur">
            <div>
              <div className="flex items-center justify-between">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-glow">
                  <Zap className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-primary/20 px-3 py-1 text-xs font-bold text-primary">+100 BONUS XP</span>
              </div>
              <h3 className="mt-4 text-xl font-bold">Daily 5-Question Challenge</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {dailyDoneToday
                  ? "Completed today! Replay anytime to keep your skills sharp."
                  : "A fresh 5-question mix across all subjects. Complete it for bonus XP!"}
              </p>
            </div>
            <button
              onClick={startDailyChallenge}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 text-sm font-bold text-primary-foreground transition hover:scale-[1.02]"
            >
              {dailyDoneToday ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Replay Daily Challenge
                </>
              ) : (
                <>
                  Play Daily Challenge <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>

          <div className="rounded-3xl border border-border bg-card/75 p-6 backdrop-blur">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold">
                <Crown className="h-5 w-5 text-amber-400" />
                <span>Top Players Leaderboard</span>
              </div>
              <button onClick={() => setProfileOpen(true)} className="text-xs font-medium text-primary hover:underline">
                Edit Profile
              </button>
            </div>
            <div className="space-y-2">
              {leaderboard.slice(0, 5).map((player, index) => (
                <div
                  key={player.name}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs ${
                    player.isUser ? "border border-primary/40 bg-primary/15 font-bold" : "bg-muted/40"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-4 font-display font-bold text-muted-foreground">#{index + 1}</span>
                    <span className="text-base">{player.avatar}</span>
                    <span>{player.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-rose-400">💀 {player.survival}</span>
                    <span className="font-semibold text-primary">{player.xp} XP</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* My Custom Quizzes Section */}
      {customQuizzes.length > 0 && (
        <section className="relative mx-auto max-w-6xl px-6 pb-10">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-emerald-400" />
              <h2 className="text-2xl font-bold">My Custom Quizzes ({customQuizzes.length})</h2>
            </div>
            <button
              onClick={() => setBuilderOpen(true)}
              className="rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-400/20"
            >
              + New Quiz
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {customQuizzes.map((cq) => (
              <div
                key={cq.id}
                className="flex flex-col justify-between rounded-3xl border border-emerald-400/30 bg-emerald-500/5 p-5 backdrop-blur"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-bold">{cq.title}</h3>
                    <button
                      onClick={() => {
                        if (window.confirm("Delete this custom quiz?")) {
                          setCustomQuizzes(deleteCustomQuiz(cq.id));
                        }
                      }}
                      title="Delete quiz"
                      className="rounded-full p-1.5 text-muted-foreground transition hover:bg-destructive/15 hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {cq.questions.length} Questions · By {cq.creator}
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-2">
                  <button
                    onClick={() => playCustomQuiz(cq)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-400 py-2.5 text-xs font-bold text-black transition hover:opacity-90"
                  >
                    <Play className="h-3.5 w-3.5 fill-black" /> Play
                  </button>
                  <button
                    onClick={() => handleShareCustomQuiz(cq)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-card/80 px-4 py-2.5 text-xs font-semibold text-emerald-300 transition hover:border-emerald-400"
                  >
                    {copiedId === cq.id ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Link Copied!
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" /> Share Link
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Subjects Grid */}
      <section id="subjects" className="relative mx-auto max-w-6xl px-6 pb-24 pt-4">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-3xl font-bold">Choose a subject</h2>
            <div className="flex gap-1 rounded-full border border-border bg-card/60 p-1 text-xs backdrop-blur">
              {(
                [
                  ["all", "All"],
                  ["progress", "To Master"],
                  ["mastered", "Mastered (80%+)"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setFilterTab(key)}
                  className={`rounded-full px-3 py-1 font-medium transition ${
                    filterTab === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search subjects..."
              className="w-full rounded-full border border-border bg-card/60 py-2 pl-10 pr-4 text-sm outline-none backdrop-blur transition focus:border-primary"
            />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredSubjects.map((s, i) => {
            const bestPct = subjectBestMap[s.id] ?? subjectBestMap[s.name] ?? 0;

            return (
              <Link
                key={s.id}
                to="/quiz/$subject"
                params={{ subject: s.id }}
                className="rise group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-card p-6 transition duration-300 hover:-translate-y-1.5 hover:border-primary hover:shadow-glow"
                style={{ animationDelay: `${0.05 * i}s` }}
              >
                <div>
                  <div className="absolute inset-x-0 top-0 h-1 bg-gradient-hero opacity-0 transition group-hover:opacity-100" />
                  <div className="flex items-start justify-between">
                    <div className="grid h-12 w-12 place-items-center rounded-2xl bg-muted transition group-hover:rotate-6 group-hover:scale-110">
                      <SubjectIcon name={s.icon} className="h-6 w-6" />
                    </div>
                    {bestPct > 0 && (
                      <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                        Best: {bestPct}%
                      </span>
                    )}
                  </div>
                  <h3 className="mt-5 text-lg font-bold">{s.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.blurb}</p>
                </div>

                <div className="mt-5">
                  <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-500"
                      style={{ width: `${bestPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Timer className="h-4 w-4" />
                      {s.questions.length} Qs
                    </span>
                    <ArrowRight className="h-4 w-4 text-primary transition group-hover:translate-x-1" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Custom Quiz Builder Modal */}
      {builderOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="pop max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-emerald-400/40 bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-xl font-bold text-emerald-300">
                <PlusCircle className="h-5 w-5" /> Custom Quiz Builder
              </div>
              <button onClick={() => setBuilderOpen(false)} className="rounded-full p-1 text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Create your own MCQs, save them to your dashboard, and share a playable link with friends!
            </p>

            <form onSubmit={handleSaveCustomQuiz} className="mt-4 space-y-5">
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">Quiz Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Python Basics Test, Friends Trivia..."
                  value={builderTitle}
                  onChange={(e) => setBuilderTitle(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-emerald-400"
                />
              </div>

              <div className="space-y-4">
                {builderQuestions.map((bq, qIdx) => (
                  <div key={qIdx} className="rounded-2xl border border-border bg-background/60 p-4">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-300">Question {qIdx + 1}</span>
                      {builderQuestions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setBuilderQuestions((prev) => prev.filter((_, i) => i !== qIdx))}
                          className="text-xs text-destructive hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      required
                      placeholder="Enter your question..."
                      value={bq.q}
                      onChange={(e) => updateDraftQuestion(qIdx, { q: e.target.value })}
                      className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm outline-none focus:border-emerald-400"
                    />

                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {bq.options.map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`correct-${qIdx}`}
                            checked={bq.answer === optIdx}
                            onChange={() => updateDraftQuestion(qIdx, { answer: optIdx as 0 | 1 | 2 | 3 })}
                            title="Mark as correct answer"
                            className="h-4 w-4 accent-emerald-400"
                          />
                          <input
                            type="text"
                            required
                            placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                            value={opt}
                            onChange={(e) => updateDraftOption(qIdx, optIdx, e.target.value)}
                            className={`w-full rounded-xl border px-3 py-1.5 text-xs outline-none ${
                              bq.answer === optIdx
                                ? "border-emerald-400/60 bg-emerald-400/10"
                                : "border-border bg-card"
                            }`}
                          />
                        </div>
                      ))}
                    </div>
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      Tip: Select the radio button next to the right option.
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                {builderQuestions.length < 10 && (
                  <button
                    type="button"
                    onClick={() => setBuilderQuestions((prev) => [...prev, emptyDraftQuestion()])}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold hover:border-emerald-400"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Another Question
                  </button>
                )}

                <button
                  type="submit"
                  className="ml-auto rounded-full bg-emerald-400 px-6 py-2.5 text-sm font-bold text-black transition hover:scale-[1.02]"
                >
                  Save Custom Quiz
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 1v1 Battle Setup Modal */}
      {battleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="pop w-full max-w-md rounded-3xl border border-cyan-400/40 bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-xl font-bold text-cyan-400">
                <Swords className="h-5 w-5" /> 1v1 Pass &amp; Play
              </div>
              <button onClick={() => setBattleOpen(false)} className="rounded-full p-1 text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Two players take turns answering the same 6 questions on this device!
            </p>
            <form onSubmit={handleStartBattle} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Player 1</label>
                  <input
                    type="text"
                    required
                    maxLength={16}
                    value={p1Name}
                    onChange={(e) => setP1Name(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Player 2</label>
                  <input
                    type="text"
                    required
                    maxLength={16}
                    value={p2Name}
                    onChange={(e) => setP2Name(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">Category</label>
                <select
                  value={battleSubject}
                  onChange={(e) => setBattleSubject(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-cyan-400"
                >
                  <option value="all">All Subjects (Mixed)</option>
                  {SUBJECTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full rounded-full bg-cyan-400 py-3.5 font-bold text-black transition hover:scale-[1.02]"
              >
                Start 1v1 Battle
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Player Profile Modal */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="pop w-full max-w-sm rounded-3xl border border-border bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold">Player Profile</h3>
              <button onClick={() => setProfileOpen(false)} className="rounded-full p-1 text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">Display Name</label>
                <input
                  type="text"
                  maxLength={20}
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">Choose Avatar</label>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {AVATARS.map((av) => (
                    <button
                      type="button"
                      key={av}
                      onClick={() => setEditAvatar(av)}
                      className={`grid h-12 place-items-center rounded-2xl border text-2xl transition ${
                        editAvatar === av ? "scale-105 border-primary bg-primary/15" : "border-border bg-background"
                      }`}
                    >
                      {av}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-primary py-3 font-semibold text-primary-foreground shadow-glow transition hover:scale-[1.02]"
              >
                Save Profile
              </button>
            </form>
          </div>
        </div>
      )}

      {/* AI Custom Quiz Modal */}
      {aiOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="pop w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-xl font-bold">
                <Wand2 className="h-5 w-5 text-primary" /> AI Custom Quiz
              </div>
              <button onClick={() => setAiOpen(false)} className="rounded-full p-1 text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter any topic and AI will generate 8 fresh questions instantly.
            </p>

            <form onSubmit={handleGenerateAI} className="mt-5 space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">Topic</label>
                <input
                  type="text"
                  required
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="e.g. Solar System, React Hooks, World War II..."
                  className="mt-1.5 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">Difficulty</label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {(["easy", "medium", "hard"] as Difficulty[]).map((d) => (
                    <button
                      type="button"
                      key={d}
                      onClick={() => setAiDiff(d)}
                      className={`rounded-xl border py-2.5 text-xs font-bold capitalize transition ${
                        aiDiff === d ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              {aiError && <p className="rounded-xl bg-destructive/15 p-3 text-xs text-destructive">{aiError}</p>}

              <button
                type="submit"
                disabled={aiLoading}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3.5 font-semibold text-primary-foreground shadow-glow transition hover:scale-[1.02] disabled:opacity-60"
              >
                {aiLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Generating Quiz...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" /> Generate &amp; Start Quiz
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
