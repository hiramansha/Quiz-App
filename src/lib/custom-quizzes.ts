import type { Question } from "./questions";
import { deleteCloudCustomQuiz, saveCloudCustomQuiz } from "./cloud";

export type CustomQuiz = {
  id: string;
  title: string;
  creator: string;
  questions: Question[];
  createdAt: number;
};

const KEY = "quizora_custom_quizzes_v1";

export function loadCustomQuizzes(): CustomQuiz[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as CustomQuiz[]) : [];
  } catch {
    return [];
  }
}

export function mergeCloudCustomQuizzes(cloudList: CustomQuiz[]): CustomQuiz[] {
  const local = loadCustomQuizzes();
  const map = new Map<string, CustomQuiz>();
  for (const q of cloudList) map.set(q.id, q);
  for (const q of local) if (!map.has(q.id)) map.set(q.id, q);
  const merged = Array.from(map.values()).sort((a, b) => b.createdAt - a.createdAt);
  if (typeof window !== "undefined") {
    localStorage.setItem(KEY, JSON.stringify(merged));
  }
  return merged;
}

export function saveCustomQuiz(quiz: CustomQuiz): CustomQuiz[] {
  const list = [quiz, ...loadCustomQuizzes().filter((q) => q.id !== quiz.id)];
  if (typeof window !== "undefined") {
    localStorage.setItem(KEY, JSON.stringify(list));
  }
  void saveCloudCustomQuiz(quiz);
  return list;
}

export function deleteCustomQuiz(id: string): CustomQuiz[] {
  const list = loadCustomQuizzes().filter((q) => q.id !== id);
  if (typeof window !== "undefined") {
    localStorage.setItem(KEY, JSON.stringify(list));
  }
  void deleteCloudCustomQuiz(id);
  return list;
}

export function encodeQuizToShareParam(quiz: CustomQuiz): string {
  const payload = JSON.stringify({
    t: quiz.title,
    c: quiz.creator,
    q: quiz.questions.map((item) => ({
      q: item.q,
      o: item.options,
      a: item.answer,
    })),
  });
  return btoa(encodeURIComponent(payload));
}

export function decodeQuizFromShareParam(param: string): Pick<CustomQuiz, "title" | "creator" | "questions"> | null {
  try {
    const json = decodeURIComponent(atob(param));
    const parsed = JSON.parse(json);
    if (!parsed?.t || !Array.isArray(parsed?.q)) return null;
    return {
      title: String(parsed.t),
      creator: String(parsed.c || "Friend"),
      questions: parsed.q.map((item: { q: string; o: [string, string, string, string]; a: 0 | 1 | 2 | 3 }) => ({
        q: item.q,
        options: item.o,
        answer: item.a,
        explain: `Correct answer: ${item.o[item.a]}`,
        difficulty: "medium" as const,
      })),
    };
  } catch {
    return null;
  }
}
