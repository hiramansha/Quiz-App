
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, History, Sparkles, Timer, Zap } from "lucide-react";
import { SUBJECTS } from "@/lib/questions";
import { loadHistory, type Attempt } from "@/lib/history";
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

function Index() {
  const [history, setHistory] = useState<Attempt[]>([]);
  useEffect(() => setHistory(loadHistory()), []);
  const best = history.length ? Math.max(...history.map((h) => Math.round((h.score / h.total) * 100))) : 0;

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="blob left-[-10%] top-[-10%] h-96 w-96 bg-secondary" />
      <div className="blob right-[-10%] top-40 h-96 w-96 bg-accent [animation-delay:-4s]" />
      <div className="blob bottom-0 left-1/3 h-80 w-80 bg-primary [animation-delay:-8s]" />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Link to="/" className="flex items-center gap-2 font-display text-xl font-bold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-hero text-primary-foreground"><Zap className="h-5 w-5" /></span>
          Quizora
        </Link>
        <Link to="/history" className="flex items-center gap-2 rounded-full border border-border bg-card/60 px-4 py-2 text-sm backdrop-blur transition hover:border-primary">
          <History className="h-4 w-4" /> History
        </Link>
      </header>

      <section className="relative mx-auto max-w-6xl px-6 pb-12 pt-10 text-center">
        <p className="rise mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-4 py-1.5 text-sm text-muted-foreground backdrop-blur">
          <Sparkles className="h-4 w-4 text-primary" /> 80+ questions · 8 subjects · 3 levels
        </p>
        <h1 className="rise mt-6 text-5xl font-bold leading-tight tracking-tight [animation-delay:.1s] sm:text-7xl">
          Learn faster.<br /><span className="text-gradient">Quiz smarter.</span>
        </h1>
        <p className="rise mx-auto mt-5 max-w-xl text-lg text-muted-foreground [animation-delay:.2s]">
          Pick a subject, beat the timer, and see instant explanations for every answer.
        </p>
        <div className="rise mt-8 flex flex-wrap justify-center gap-4 [animation-delay:.3s]">
          <a href="#subjects" className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 font-semibold text-primary-foreground shadow-glow transition hover:scale-105">
            Start a quiz <ArrowRight className="h-4 w-4" />
          </a>
        </div>
        <div className="rise mx-auto mt-12 grid max-w-2xl grid-cols-3 gap-4 [animation-delay:.4s]">
          {[
            ["Quizzes taken", history.length],
            ["Best score", `${best}%`],
            ["Subjects", SUBJECTS.length],
          ].map(([l, v]) => (
            <div key={l} className="rounded-2xl border border-border bg-card/60 p-4 backdrop-blur">
              <div className="font-display text-3xl font-bold text-primary">{v}</div>
              <div className="text-xs text-muted-foreground">{l}</div>
            </div>
          ))}
        </div>
      </section>

      <section id="subjects" className="relative mx-auto max-w-6xl px-6 pb-24">
        <h2 className="mb-6 text-3xl font-bold">Choose a subject</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SUBJECTS.map((s, i) => (
            <Link
              key={s.id}
              to="/quiz/$subject"
              params={{ subject: s.id }}
              className="rise group relative overflow-hidden rounded-3xl border border-border bg-card p-6 transition duration-300 hover:-translate-y-1.5 hover:border-primary hover:shadow-glow"
              style={{ animationDelay: `${0.05 * i}s` }}
            >
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-hero opacity-0 transition group-hover:opacity-100" />
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-muted text-primary transition group-hover:rotate-6 group-hover:scale-110">
                <SubjectIcon name={s.icon} className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-bold">{s.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.blurb}</p>
              <div className="mt-5 flex items-center justify-between text-sm">
                <span className="flex items-center gap-1 text-muted-foreground"><Timer className="h-4 w-4" />{s.questions.length} Qs</span>
                <ArrowRight className="h-4 w-4 text-primary transition group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
