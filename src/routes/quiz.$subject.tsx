import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  Check,
  Clock,
  Flame,
  RotateCcw,
  Share2,
  Skull,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { DIFFICULTY, SUBJECTS, getSubject, shuffle, type Difficulty, type Question } from "@/lib/questions";
import { grade, saveAttempt } from "@/lib/history";
import { isBookmarked, loadBookmarks, toggleBookmark } from "@/lib/bookmarks";
import { loadProfile, updateBestSurvival } from "@/lib/profile";
import { SubjectIcon } from "@/components/SubjectIcon";

export const Route = createFileRoute("/quiz/$subject")({
  loader: ({ params }) => {
    if (params.subject === "ai-custom" || params.subject === "saved" || params.subject === "sudden-death") {
      const titles: Record<string, string> = {
        "ai-custom": "AI Custom Quiz",
        saved: "Saved Questions",
        "sudden-death": "Sudden Death",
      };
      return { id: params.subject, name: titles[params.subject] ?? "Quiz" };
    }
    const s = getSubject(params.subject);
    if (!s) throw notFound();
    return { id: s.id, name: s.name };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `${loaderData.name} — Quizora` : "Quiz — Quizora" },
      { name: "description", content: `Test your ${loaderData?.name ?? ""} knowledge against the clock.` },
    ],
  }),
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center">
      <Link to="/" className="text-primary underline">
        Subject not found — go home
      </Link>
    </div>
  ),
  errorComponent: () => <div className="grid min-h-screen place-items-center">Something went wrong.</div>,
  component: QuizPage,
});

type Phase = "setup" | "play" | "done";

function playTone(type: "correct" | "wrong" | "win", muted: boolean) {
  if (muted || typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (type === "correct") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.09);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (type === "wrong") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(160, now + 0.22);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === "win") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.1);
      osc.frequency.setValueAtTime(783.99, now + 0.2);
      osc.frequency.setValueAtTime(1046.5, now + 0.3);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.start(now);
      osc.stop(now + 0.55);
    }
  } catch {
    // Ignore autoplay restrictions
  }
}

function QuizPage() {
  const { subject: id } = Route.useParams();
  const isAI = id === "ai-custom";
  const isSaved = id === "saved";
  const isSuddenDeath = id === "sudden-death";
  const baseSubject = !isAI && !isSaved && !isSuddenDeath ? getSubject(id)! : null;

  const [customTitle, setCustomTitle] = useState(
    isAI ? "AI Custom Quiz" : isSaved ? "Saved Questions" : isSuddenDeath ? "Sudden Death" : baseSubject?.name ?? ""
  );
  const [phase, setPhase] = useState<Phase>("setup");
  const [level, setLevel] = useState<Difficulty>("medium");
  const [qs, setQs] = useState<Question[]>([]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [left, setLeft] = useState(0);
  const startRef = useRef(0);
  const [elapsed, setElapsed] = useState(0);

  const [muted, setMuted] = useState(false);
  const [lifelineUsed, setLifelineUsed] = useState(false);
  const [hiddenOptions, setHiddenOptions] = useState<number[]>([]);
  const [isPracticeMode, setIsPracticeMode] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<"all" | "mistakes">("all");
  const [copied, setCopied] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [newSurvivalRecord, setNewSurvivalRecord] = useState(false);

  const cfg = DIFFICULTY[level];
  const questionSeconds = isSuddenDeath ? 12 : cfg.seconds;
  const q = qs[idx];

  // Auto-start for AI, Saved, or Sudden Death modes
  useEffect(() => {
    if (isAI && typeof window !== "undefined") {
      const raw = sessionStorage.getItem("quizora_ai_quiz");
      if (raw) {
        const parsed = JSON.parse(raw) as { topic: string; difficulty: Difficulty; questions: Question[] };
        setCustomTitle(parsed.topic);
        setLevel(parsed.difficulty);
        start(parsed.questions, false);
      }
    } else if (isSaved) {
      const saved = loadBookmarks();
      if (saved.length > 0) {
        start(saved, true);
      }
    } else if (isSuddenDeath) {
      const allMixed = shuffle(SUBJECTS.flatMap((s) => s.questions));
      start(allMixed, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Sync bookmark star state when question changes
  useEffect(() => {
    if (q) setBookmarked(isBookmarked(q.q));
  }, [q]);

  // Keyboard shortcuts: 1-4 / A-D to answer, Enter/Space for Next
  useEffect(() => {
    if (phase !== "play" || !q) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (picked === null) {
        const map: Record<string, number> = { "1": 0, a: 0, "2": 1, b: 1, "3": 2, c: 2, "4": 3, d: 3 };
        if (key in map) {
          const optIdx = map[key]!;
          if (!hiddenOptions.includes(optIdx) && optIdx < q.options.length) {
            choose(optIdx);
          }
        }
      } else if (key === "enter" || key === " ") {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  function start(customQuestions?: Question[], practice = false) {
    const sourceQuestions =
      customQuestions ?? (baseSubject ? shuffle(baseSubject.questions).slice(0, cfg.count) : []);
    const prepared = sourceQuestions.map((x) => {
      const order = shuffle(x.options.map((_, i) => i));
      return { ...x, options: order.map((i) => x.options[i]!), answer: order.indexOf(x.answer) };
    });

    setQs(prepared);
    setIdx(0);
    setPicked(null);
    setAnswers([]);
    setLeft(isSuddenDeath ? 12 : cfg.seconds);
    setLifelineUsed(false);
    setHiddenOptions([]);
    setIsPracticeMode(practice);
    setReviewFilter("all");
    setCopied(false);
    setShowConfetti(false);
    setNewSurvivalRecord(false);
    startRef.current = Date.now();
    setPhase("play");
  }

  function handleBookmark() {
    if (!q) return;
    const added = toggleBookmark({
      ...q,
      subjectId: id,
      subjectName: customTitle || baseSubject?.name || "General",
    });
    setBookmarked(added);
  }

  function useFiftyFifty() {
    if (lifelineUsed || picked !== null || !q) return;
    const wrongIndices = q.options.map((_, i) => i).filter((i) => i !== q.answer);
    setHiddenOptions(shuffle(wrongIndices).slice(0, 2));
    setLifelineUsed(true);
  }

  function finishQuiz(finalAnswers: (number | null)[], survivalOver = false) {
    const score = finalAnswers.filter((a, i) => a === qs[i]?.answer).length;
    const totalCount = isSuddenDeath ? finalAnswers.length : qs.length;
    const secs = Math.round((Date.now() - startRef.current) / 1000);
    const pct = totalCount > 0 ? Math.round((score / totalCount) * 100) : 0;
    setElapsed(secs);

    if (isSuddenDeath) {
      const isRecord = updateBestSurvival(score);
      setNewSurvivalRecord(isRecord && score > 0);
      if (score >= 5) {
        playTone("win", muted);
        setShowConfetti(true);
      }
      if (score > 0) {
        saveAttempt({
          subjectId: "sudden-death",
          subjectName: `Sudden Death (${score} Streak)`,
          difficulty: "Survival",
          score,
          total: Math.max(score, survivalOver ? score + 1 : score),
          seconds: secs,
          date: Date.now(),
        });
      }
    } else if (!isPracticeMode) {
      saveAttempt({
        subjectId: id,
        subjectName: customTitle || baseSubject?.name || "Quiz",
        difficulty: cfg.label,
        score,
        total: qs.length,
        seconds: secs,
        date: Date.now(),
      });
      if (pct >= 80) {
        playTone("win", muted);
        setShowConfetti(true);
      }
    }

    setPhase("done");
  }

  function choose(i: number | null) {
    if (picked !== null || !q) return;
    const chosen = i ?? -1;
    setPicked(chosen);
    setAnswers((a) => [...a, i]);
    playTone(chosen === q.answer ? "correct" : "wrong", muted);
  }

  function next() {
    const isWrongInSuddenDeath = isSuddenDeath && picked !== q?.answer;
    if (isWrongInSuddenDeath || idx + 1 >= qs.length) {
      finishQuiz(answers, isWrongInSuddenDeath);
      return;
    }
    setIdx(idx + 1);
    setPicked(null);
    setHiddenOptions([]);
    setLeft(questionSeconds);
  }

  async function shareScore(score: number, total: number, pct: number) {
    const titleName = customTitle || baseSubject?.name || "Quizora";
    const shareText = isSuddenDeath
      ? `💀 I survived ${score} questions in a row in Sudden Death mode on Quizora! Can you beat my streak?`
      : `🎯 I scored ${score}/${total} (${pct}%) in ${titleName} (${cfg.label}) on Quizora! Can you beat my score?`;
    const shareUrl = typeof window !== "undefined" ? window.location.origin : "https://quiz-app-hira.vercel.app";

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "Quizora Score", text: shareText, url: shareUrl });
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(`${shareText} 👉 ${shareUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  }

  useEffect(() => {
    if (phase !== "play" || picked !== null) return;
    if (left <= 0) {
      choose(null);
      return;
    }
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  });

  const confettiColors = ["#c4f042", "#22d3ee", "#f472b6", "#facc15", "#a78bfa"];
  const currentSurvivalStreak = answers.filter((a, i) => a === qs[i]?.answer).length;

  return (
    <div className="relative min-h-screen overflow-hidden px-6 py-8">
      {/* Confetti Celebration */}
      {showConfetti &&
        Array.from({ length: 32 }).map((_, i) => (
          <div
            key={i}
            className="confetti"
            style={{
              left: `${(i * 3.1) % 100}%`,
              backgroundColor: confettiColors[i % confettiColors.length],
              animationDelay: `${(i % 8) * 0.15}s`,
            }}
          />
        ))}

      <div className="blob left-[-10%] top-[-10%] h-80 w-80 bg-secondary" />
      <div className="blob bottom-[-10%] right-[-10%] h-80 w-80 bg-accent [animation-delay:-5s]" />

      <div className="relative mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> All subjects
          </Link>
          <button
            onClick={() => setMuted((m) => !m)}
            className="flex items-center gap-1.5 rounded-full border border-border bg-card/60 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur transition hover:border-primary hover:text-foreground"
          >
            {muted ? <VolumeX className="h-4 w-4 text-destructive" /> : <Volume2 className="h-4 w-4 text-primary" />}
            <span>{muted ? "Muted" : "Sound On"}</span>
          </button>
        </div>

        {phase === "setup" && baseSubject && (
          <div className="pop mt-8 rounded-3xl border border-border bg-card/80 p-8 text-center backdrop-blur">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-muted">
              <SubjectIcon name={baseSubject.icon} className="h-8 w-8" />
            </div>
            <h1 className="mt-5 text-3xl font-bold">{baseSubject.name}</h1>
            <p className="mt-2 text-muted-foreground">{baseSubject.blurb}</p>
            <p className="mt-8 text-sm font-semibold">Choose difficulty</p>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {(Object.keys(DIFFICULTY) as Difficulty[]).map((d) => (
                <button
                  key={d}
                  onClick={() => setLevel(d)}
                  className={`rounded-2xl border p-4 transition ${
                    level === d ? "scale-105 border-primary bg-primary/10" : "border-border hover:border-muted-foreground"
                  }`}
                >
                  <div className="font-bold">{DIFFICULTY[d].label}</div>
                  <div className="text-xs text-muted-foreground">
                    {DIFFICULTY[d].count} Qs · {DIFFICULTY[d].seconds}s
                  </div>
                </button>
              ))}
            </div>
            <button
              onClick={() => start()}
              className="mt-8 w-full rounded-full bg-primary py-4 font-semibold text-primary-foreground shadow-glow transition hover:scale-[1.02]"
            >
              Start quiz
            </button>
          </div>
        )}

        {phase === "play" && q && (
          <div className="mt-8">
            <div className="flex items-center justify-between gap-2 text-sm">
              <div className="flex items-center gap-2">
                {isSuddenDeath ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-xs font-bold text-rose-400">
                    <Skull className="h-3.5 w-3.5" /> Sudden Death · Streak: {currentSurvivalStreak}
                  </span>
                ) : (
                  <span className="text-muted-foreground">
                    Question {idx + 1} / {qs.length}
                  </span>
                )}
                {isPracticeMode && (
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-400">
                    Practice Mode
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleBookmark}
                  title={bookmarked ? "Remove bookmark" : "Save question for later"}
                  className={`flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    bookmarked
                      ? "border-amber-400/50 bg-amber-400/15 text-amber-400"
                      : "border-border bg-card/60 text-muted-foreground hover:border-primary"
                  }`}
                >
                  <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? "fill-amber-400" : ""}`} />
                  <span>{bookmarked ? "Saved" : "Save"}</span>
                </button>

                <button
                  type="button"
                  onClick={useFiftyFifty}
                  disabled={lifelineUsed || picked !== null}
                  className={`flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    lifelineUsed
                      ? "cursor-not-allowed border-border bg-muted/40 text-muted-foreground opacity-50"
                      : "border-primary/40 bg-primary/10 text-primary hover:bg-primary/20"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>50:50</span>
                </button>

                <span
                  className={`flex items-center gap-1 rounded-full px-3 py-1 font-semibold ${
                    left <= 4 ? "animate-pulse bg-destructive/20 text-destructive" : "bg-muted"
                  }`}
                >
                  <Clock className="h-4 w-4" /> {left}s
                </span>
              </div>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full transition-all duration-500 ${isSuddenDeath ? "bg-rose-500" : "bg-gradient-hero"}`}
                style={{ width: `${((idx + (picked !== null ? 1 : 0)) / qs.length) * 100}%` }}
              />
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-secondary transition-all duration-1000 ease-linear"
                style={{ width: `${(left / questionSeconds) * 100}%` }}
              />
            </div>

            <div
              key={idx}
              className={`rise mt-6 rounded-3xl border bg-card/80 p-6 backdrop-blur sm:p-8 ${
                isSuddenDeath ? "border-rose-500/30" : "border-border"
              }`}
            >
              <h2 className="text-2xl font-bold leading-snug">{q.q}</h2>
              <div className="mt-6 grid gap-3">
                {q.options.map((o, i) => {
                  const isHidden = hiddenOptions.includes(i) && picked === null;
                  const isAns = i === q.answer;
                  const isPick = i === picked;
                  const state =
                    picked === null
                      ? isHidden
                        ? "pointer-events-none border-border/40 opacity-25 line-through"
                        : "border-border hover:border-primary hover:bg-muted"
                      : isAns
                        ? "pop border-success bg-success/15"
                        : isPick
                          ? "shake border-destructive bg-destructive/15"
                          : "border-border opacity-50";
                  return (
                    <button
                      key={o}
                      disabled={picked !== null || isHidden}
                      onClick={() => choose(i)}
                      className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left font-medium transition ${state}`}
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted text-sm">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="min-w-0 flex-1">{o}</span>
                      {picked !== null && isAns && <Check className="h-5 w-5 text-success" />}
                      {picked !== null && isPick && !isAns && <X className="h-5 w-5 text-destructive" />}
                    </button>
                  );
                })}
              </div>
              {picked !== null && (
                <div className="rise mt-6">
                  <p className="rounded-2xl bg-muted p-4 text-sm">
                    <span className="font-semibold">
                      {picked === -1 ? "Time's up! " : picked === q.answer ? "Correct! " : "Not quite. "}
                    </span>
                    {q.explain}
                  </p>
                  <button
                    onClick={next}
                    className={`mt-4 w-full rounded-full py-3.5 font-semibold transition hover:scale-[1.02] ${
                      isSuddenDeath && picked !== q.answer
                        ? "bg-rose-500 text-white"
                        : "bg-primary text-primary-foreground"
                    }`}
                  >
                    {isSuddenDeath && picked !== q.answer
                      ? "Game Over — See Streak"
                      : idx + 1 >= qs.length
                        ? "See results"
                        : "Next question (Enter ↵)"}
                  </button>
                </div>
              )}
              <p className="mt-4 hidden text-center text-xs text-muted-foreground sm:block">
                Tip: Press A–D or 1–4 to answer, Enter for next
              </p>
            </div>
          </div>
        )}

        {phase === "done" &&
          (() => {
            const score = answers.filter((a, i) => a === qs[i]?.answer).length;
            const totalAnswered = isSuddenDeath ? answers.length : qs.length;
            const pct = totalAnswered > 0 ? Math.round((score / totalAnswered) * 100) : 0;
            const g = grade(pct);
            const earnedXP = isPracticeMode ? 0 : score * 10 + (!isSuddenDeath && score === qs.length ? 50 : 0);
            const bestSurvival = loadProfile().bestSurvival;
            const reviewedQuestions = qs.slice(0, totalAnswered);
            const missedQuestions = reviewedQuestions.filter((x, i) => answers[i] !== x.answer);
            const displayedQuestions =
              reviewFilter === "mistakes"
                ? reviewedQuestions.map((x, i) => ({ x, i })).filter(({ x, i }) => answers[i] !== x.answer)
                : reviewedQuestions.map((x, i) => ({ x, i }));

            return (
              <div className="pop mt-8 rounded-3xl border border-border bg-card/80 p-8 text-center backdrop-blur">
                {isSuddenDeath ? (
                  <>
                    <Skull className="mx-auto h-14 w-14 text-rose-400" />
                    <h1 className="mt-4 text-3xl font-bold">
                      {newSurvivalRecord ? "New Survival Record!" : "Sudden Death Over"}
                    </h1>
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/15 px-3.5 py-1 text-xs font-semibold text-rose-300">
                      <Flame className="h-3.5 w-3.5" /> Best Streak: {bestSurvival} · +{earnedXP} XP
                    </div>
                  </>
                ) : (
                  <>
                    <Trophy className="mx-auto h-14 w-14 text-primary" />
                    <h1 className="mt-4 text-3xl font-bold">{g.label}!</h1>
                    {!isPracticeMode && (
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary">
                        <Sparkles className="h-3.5 w-3.5" /> +{earnedXP} XP Earned
                      </div>
                    )}
                  </>
                )}

                <div
                  className="relative mx-auto mt-6 grid h-40 w-40 place-items-center rounded-full"
                  style={{
                    background: `conic-gradient(${isSuddenDeath ? "#fb7185" : "var(--primary)"} ${
                      (isSuddenDeath ? Math.min(100, score * 10) : pct) * 3.6
                    }deg, var(--muted) 0)`,
                  }}
                >
                  <div className="grid h-32 w-32 place-items-center rounded-full bg-card">
                    <div>
                      <div className="font-display text-4xl font-bold text-gradient">
                        {isSuddenDeath ? score : `${pct}%`}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {isSuddenDeath ? "Survived" : `Grade ${g.tag}`}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-3 gap-3 text-sm">
                  <div className="rounded-2xl bg-muted p-3">
                    <div className="text-xl font-bold text-success">{score}</div>
                    {isSuddenDeath ? "Streak" : "Correct"}
                  </div>
                  <div className="rounded-2xl bg-muted p-3">
                    <div className="text-xl font-bold text-destructive">{totalAnswered - score}</div>Wrong
                  </div>
                  <div className="rounded-2xl bg-muted p-3">
                    <div className="text-xl font-bold">{elapsed}s</div>Time
                  </div>
                </div>

                {!isSuddenDeath && missedQuestions.length > 0 && (
                  <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-left sm:flex-row">
                    <div>
                      <div className="text-sm font-semibold text-amber-300">
                        {missedQuestions.length} {missedQuestions.length === 1 ? "mistake" : "mistakes"} to master
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Retry only the questions you missed to lock them in.
                      </div>
                    </div>
                    <button
                      onClick={() => start(missedQuestions, true)}
                      className="shrink-0 rounded-full bg-amber-400 px-4 py-2 text-xs font-bold text-black transition hover:opacity-90"
                    >
                      Practice Mistakes →
                    </button>
                  </div>
                )}

                <div className="mt-8">
                  <div className="space-y-2 text-left">
                    {displayedQuestions.map(({ x, i }) => (
                      <div key={i} className="flex gap-2 rounded-xl border border-border p-3 text-sm">
                        {answers[i] === x.answer ? (
                          <Check className="h-4 w-4 shrink-0 text-success" />
                        ) : (
                          <X className="h-4 w-4 shrink-0 text-destructive" />
                        )}
                        <div className="min-w-0">
                          <div className="font-medium">{x.q}</div>
                          <div className="text-muted-foreground">Answer: {x.options[x.answer]}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-8 grid grid-cols-3 gap-3">
                  <button
                    onClick={() =>
                      isSuddenDeath
                        ? start(shuffle(SUBJECTS.flatMap((s) => s.questions)), false)
                        : isAI || isSaved
                          ? start(qs, isPracticeMode)
                          : setPhase("setup")
                    }
                    className="flex items-center justify-center gap-2 rounded-full border border-border py-3 text-sm font-semibold hover:border-primary"
                  >
                    <RotateCcw className="h-4 w-4" /> Retry
                  </button>
                  <button
                    onClick={() => shareScore(score, totalAnswered, pct)}
                    className="flex items-center justify-center gap-2 rounded-full border border-primary/40 bg-primary/10 py-3 text-sm font-semibold text-primary transition hover:bg-primary/20"
                  >
                    <Share2 className="h-4 w-4" /> {copied ? "Copied!" : "Share"}
                  </button>
                  <Link
                    to="/"
                    className="flex items-center justify-center rounded-full bg-primary py-3 text-sm font-semibold text-primary-foreground"
                  >
                    Subjects
                  </Link>
                </div>
              </div>
            );
          })()}
      </div>
    </div>
  );
}
