import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Clock, RotateCcw, Trophy, X } from "lucide-react";
import { DIFFICULTY, getSubject, shuffle, type Difficulty, type Question } from "@/lib/questions";
import { grade, saveAttempt } from "@/lib/history";
import { SubjectIcon } from "@/components/SubjectIcon";

export const Route = createFileRoute("/quiz/$subject")({
  loader: ({ params }) => {
    const s = getSubject(params.subject);
    if (!s) throw notFound();
    return { id: s.id, name: s.name };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `${loaderData.name} Quiz — Quizora` : "Quiz — Quizora" },
      { name: "description", content: `Test your ${loaderData?.name ?? ""} knowledge against the clock.` },
      { property: "og:title", content: `${loaderData?.name ?? "Quiz"} — Quizora` },
      { property: "og:description", content: "Timed quiz with instant explanations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center"><Link to="/" className="text-primary underline">Subject not found — go home</Link></div>
  ),
  errorComponent: () => <div className="grid min-h-screen place-items-center">Something went wrong.</div>,
  component: QuizPage,
});

type Phase = "setup" | "play" | "done";

function QuizPage() {
  const { subject: id } = Route.useParams();
  const subject = getSubject(id)!;
  const [phase, setPhase] = useState<Phase>("setup");
  const [level, setLevel] = useState<Difficulty>("medium");
  const [qs, setQs] = useState<Question[]>([]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [left, setLeft] = useState(0);
  const startRef = useRef(0);
  const [elapsed, setElapsed] = useState(0);

  const cfg = DIFFICULTY[level];
  const q = qs[idx];

  function start() {
    const picked = shuffle(subject.questions).slice(0, cfg.count).map((x) => {
      const order = shuffle(x.options.map((_, i) => i));
      return { ...x, options: order.map((i) => x.options[i]!), answer: order.indexOf(x.answer) };
    });
    setQs(picked); setIdx(0); setPicked(null); setAnswers([]); setLeft(cfg.seconds);
    startRef.current = Date.now(); setPhase("play");
  }

  function choose(i: number | null) {
    if (picked !== null || !q) return;
    setPicked(i ?? -1);
    setAnswers((a) => [...a, i]);
  }

  function next() {
    if (idx + 1 >= qs.length) {
      const score = answers.filter((a, i) => a === qs[i]?.answer).length;
      const secs = Math.round((Date.now() - startRef.current) / 1000);
      setElapsed(secs);
      saveAttempt({ subjectId: subject.id, subjectName: subject.name, difficulty: cfg.label, score, total: qs.length, seconds: secs, date: Date.now() });
      setPhase("done");
      return;
    }
    setIdx(idx + 1); setPicked(null); setLeft(cfg.seconds);
  }

  useEffect(() => {
    if (phase !== "play" || picked !== null) return;
    if (left <= 0) { choose(null); return; }
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  });

  return (
    <div className="relative min-h-screen overflow-hidden px-6 py-8">
      <div className="blob left-[-10%] top-[-10%] h-80 w-80 bg-secondary" />
      <div className="blob bottom-[-10%] right-[-10%] h-80 w-80 bg-accent [animation-delay:-5s]" />
      <div className="relative mx-auto max-w-2xl">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> All subjects</Link>

        {phase === "setup" && (
          <div className="pop mt-8 rounded-3xl border border-border bg-card/80 p-8 text-center backdrop-blur">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gradient-hero text-primary-foreground"><SubjectIcon name={subject.icon} className="h-8 w-8" /></div>
            <h1 className="mt-5 text-3xl font-bold">{subject.name}</h1>
            <p className="mt-2 text-muted-foreground">{subject.blurb}</p>
            <p className="mt-8 text-sm font-semibold">Choose difficulty</p>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {(Object.keys(DIFFICULTY) as Difficulty[]).map((d) => (
                <button key={d} onClick={() => setLevel(d)}
                  className={`rounded-2xl border p-4 transition ${level === d ? "border-primary bg-primary/10 scale-105" : "border-border hover:border-muted-foreground"}`}>
                  <div className="font-bold">{DIFFICULTY[d].label}</div>
                  <div className="text-xs text-muted-foreground">{DIFFICULTY[d].count} Qs · {DIFFICULTY[d].seconds}s</div>
                </button>
              ))}
            </div>
            <button onClick={start} className="mt-8 w-full rounded-full bg-primary py-4 font-semibold text-primary-foreground shadow-glow transition hover:scale-[1.02]">Start quiz</button>
          </div>
        )}

        {phase === "play" && q && (
          <div className="mt-8">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Question {idx + 1} / {qs.length}</span>
              <span className={`flex items-center gap-1 rounded-full px-3 py-1 font-semibold ${left <= 5 ? "bg-destructive/20 text-destructive animate-pulse" : "bg-muted"}`}>
                <Clock className="h-4 w-4" /> {left}s
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-gradient-hero transition-all duration-500" style={{ width: `${((idx + (picked !== null ? 1 : 0)) / qs.length) * 100}%` }} />
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-secondary transition-all duration-1000 ease-linear" style={{ width: `${(left / cfg.seconds) * 100}%` }} />
            </div>

            <div key={idx} className="rise mt-6 rounded-3xl border border-border bg-card/80 p-6 backdrop-blur sm:p-8">
              <h2 className="text-2xl font-bold leading-snug">{q.q}</h2>
              <div className="mt-6 grid gap-3">
                {q.options.map((o, i) => {
                  const isAns = i === q.answer, isPick = i === picked;
                  const state = picked === null ? "border-border hover:border-primary hover:bg-muted"
                    : isAns ? "border-success bg-success/15 pop" : isPick ? "border-destructive bg-destructive/15 shake" : "border-border opacity-50";
                  return (
                    <button key={o} disabled={picked !== null} onClick={() => choose(i)}
                      className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left font-medium transition ${state}`}>
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted text-sm">{String.fromCharCode(65 + i)}</span>
                      <span className="min-w-0 flex-1">{o}</span>
                      {picked !== null && isAns && <Check className="h-5 w-5 text-success" />}
                      {picked !== null && isPick && !isAns && <X className="h-5 w-5 text-destructive" />}
                    </button>
                  );
                })}
              </div>
              {picked !== null && (
                <div className="rise mt-6">
                  <p className="rounded-2xl bg-muted p-4 text-sm"><span className="font-semibold">{picked === -1 ? "Time's up! " : picked === q.answer ? "Correct! " : "Not quite. "}</span>{q.explain}</p>
                  <button onClick={next} className="mt-4 w-full rounded-full bg-primary py-3.5 font-semibold text-primary-foreground transition hover:scale-[1.02]">
                    {idx + 1 >= qs.length ? "See results" : "Next question"}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {phase === "done" && (() => {
          const score = answers.filter((a, i) => a === qs[i]?.answer).length;
          const pct = Math.round((score / qs.length) * 100);
          const g = grade(pct);
          return (
            <div className="pop mt-8 rounded-3xl border border-border bg-card/80 p-8 text-center backdrop-blur">
              <Trophy className="mx-auto h-14 w-14 text-primary" />
              <h1 className="mt-4 text-3xl font-bold">{g.label}!</h1>
              <div className="relative mx-auto mt-6 grid h-40 w-40 place-items-center rounded-full" style={{ background: `conic-gradient(var(--primary) ${pct * 3.6}deg, var(--muted) 0)` }}>
                <div className="grid h-32 w-32 place-items-center rounded-full bg-card">
                  <div><div className="font-display text-4xl font-bold text-gradient">{pct}%</div><div className="text-xs text-muted-foreground">Grade {g.tag}</div></div>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-3 gap-3 text-sm">
                <div className="rounded-2xl bg-muted p-3"><div className="text-xl font-bold text-success">{score}</div>Correct</div>
                <div className="rounded-2xl bg-muted p-3"><div className="text-xl font-bold text-destructive">{qs.length - score}</div>Wrong</div>
                <div className="rounded-2xl bg-muted p-3"><div className="text-xl font-bold">{elapsed}s</div>Time</div>
              </div>
              <div className="mt-8 space-y-2 text-left">
                {qs.map((x, i) => (
                  <div key={i} className="flex gap-2 rounded-xl border border-border p-3 text-sm">
                    {answers[i] === x.answer ? <Check className="h-4 w-4 shrink-0 text-success" /> : <X className="h-4 w-4 shrink-0 text-destructive" />}
                    <div className="min-w-0"><div className="font-medium">{x.q}</div><div className="text-muted-foreground">Answer: {x.options[x.answer]}</div></div>
                  </div>
                ))}
              </div>
              <div className="mt-8 grid grid-cols-2 gap-3">
                <button onClick={() => setPhase("setup")} className="flex items-center justify-center gap-2 rounded-full border border-border py-3 font-semibold hover:border-primary"><RotateCcw className="h-4 w-4" /> Retry</button>
                <Link to="/" className="rounded-full bg-primary py-3 font-semibold text-primary-foreground">More subjects</Link>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
