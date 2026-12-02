import { deleteCloudHistory, syncCloudHistory, updateCloudHistory } from "./cloud";
import { loadProfile } from "./profile";

export type Attempt = {
  id: string;
  subjectId: string;
  subjectName: string;
  difficulty: string;
  score: number;
  total: number;
  seconds: number;
  date: number;
};

const KEY = "quizora_history_v1";

export function grade(score: number, total: number): {
  label: string;
  color: string;
  emoji: string;
} {
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  if (pct >= 90) return { label: "Outstanding!", color: "text-emerald-600", emoji: "🏆" };
  if (pct >= 75) return { label: "Great Job!", color: "text-indigo-600", emoji: "🌟" };
  if (pct >= 50) return { label: "Good Effort", color: "text-amber-600", emoji: "👍" };
  return { label: "Keep Practicing", color: "text-rose-600", emoji: "💪" };
}

export function loadHistory(): Attempt[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Attempt[]) : [];
  } catch {
    return [];
  }
}

export function saveAttempt(a: Omit<Attempt, "id">): Attempt[] {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const entry: Attempt = { id, ...a };
  const list = [entry, ...loadHistory()];
  localStorage.setItem(KEY, JSON.stringify(list));

  const profile = loadProfile();
  void syncCloudHistory({
    id: entry.id,
    player_id: profile.id,
    subject_id: entry.subjectId,
    subject_name: entry.subjectName,
    difficulty: entry.difficulty,
    score: entry.score,
    total: entry.total,
    seconds: entry.seconds,
    date: entry.date,
  });

  return list;
}

export function updateAttempt(
  id: string,
  patch: Partial<Pick<Attempt, "subjectName" | "score" | "difficulty">>
): Attempt[] {
  const list = loadHistory().map((item) => {
    if (item.id !== id) return item;
    const nextTotal = item.total;
    const nextScore =
      typeof patch.score === "number"
        ? Math.max(0, Math.min(nextTotal, Math.round(patch.score)))
        : item.score;
    return {
      ...item,
      ...(patch.subjectName !== undefined ? { subjectName: patch.subjectName.trim() || item.subjectName } : {}),
      ...(patch.difficulty !== undefined ? { difficulty: patch.difficulty } : {}),
      score: nextScore,
    };
  });
  localStorage.setItem(KEY, JSON.stringify(list));

  void updateCloudHistory(id, {
    ...(patch.subjectName !== undefined ? { subject_name: patch.subjectName.trim() } : {}),
    ...(patch.score !== undefined ? { score: patch.score } : {}),
    ...(patch.difficulty !== undefined ? { difficulty: patch.difficulty } : {}),
  });

  return list;
}

export function deleteAttempt(id: string): Attempt[] {
  const list = loadHistory().filter((item) => item.id !== id);
  localStorage.setItem(KEY, JSON.stringify(list));
  void deleteCloudHistory(id);
  return list;
}

export function clearHistory() {
  localStorage.removeItem(KEY);
}
