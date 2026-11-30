import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Trash2 } from "lucide-react";
import { clearHistory, loadHistory, type Attempt } from "@/lib/history";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "Your quiz history — Quizora" },
      { name: "description", content: "See your past quiz scores and progress." },
      { property: "og:title", content: "Your quiz history — Quizora" },
      { property: "og:description", content: "See your past quiz scores and progress." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const [items, setItems] = useState<Attempt[]>([]);
  useEffect(() => setItems(loadHistory()), []);
  return (
    <div className="mx-auto min-h-screen max-w-3xl px-6 py-10">
      <div className="flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Home</Link>
        {items.length > 0 && (
          <button onClick={() => { clearHistory(); setItems([]); }} className="flex items-center gap-2 text-sm text-destructive"><Trash2 className="h-4 w-4" /> Clear</button>
        )}
      </div>
      <h1 className="rise mt-6 text-4xl font-bold">Your <span className="text-gradient">history</span></h1>
      {items.length === 0 ? (
        <p className="mt-10 text-muted-foreground">No quizzes yet. <Link to="/" className="text-primary underline">Take your first one</Link>.</p>
      ) : (
        <ul className="mt-8 space-y-3">
          {items.map((a, i) => {
            const pct = Math.round((a.score / a.total) * 100);
            return (
              <li key={a.date} className="rise grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border border-border bg-card p-4" style={{ animationDelay: `${i * 0.04}s` }}>
                <div className="min-w-0">
                  <div className="truncate font-semibold">{a.subjectName} <span className="text-xs text-muted-foreground">· {a.difficulty}</span></div>
                  <div className="text-xs text-muted-foreground">{new Date(a.date).toLocaleString()} · {a.seconds}s</div>
                </div>
                <div className={`font-display text-2xl font-bold ${pct >= 60 ? "text-success" : "text-secondary"}`}>{pct}%</div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
