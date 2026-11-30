export type Attempt = {
  subjectId: string;
  subjectName: string;
  difficulty: string;
  score: number;
  total: number;
  seconds: number;
  date: number;
};
const KEY = "quizora-history";

export function loadHistory(): Attempt[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Attempt[];
  } catch {
    return [];
  }
}
export function saveAttempt(a: Attempt) {
  const all = [a, ...loadHistory()].slice(0, 50);
  localStorage.setItem(KEY, JSON.stringify(all));
}
export function clearHistory() {
  localStorage.removeItem(KEY);
}
export function grade(pct: number) {
  if (pct >= 90) return { label: "Outstanding", tag: "A+" };
  if (pct >= 75) return { label: "Great job", tag: "A" };
  if (pct >= 60) return { label: "Good effort", tag: "B" };
  if (pct >= 40) return { label: "Keep practising", tag: "C" };
  return { label: "Try again", tag: "D" };
}
