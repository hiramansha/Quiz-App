import type { Question } from "./questions";

export type CustomQuiz = {
  id: string;
  title: string;
  creator: string;
  questions: Question[];
  createdAt: number;
};

const STORAGE_KEY = "quizora-custom-quizzes";

export function loadCustomQuizzes(): CustomQuiz[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as CustomQuiz[];
  } catch {
    return [];
  }
}

export function saveCustomQuiz(quiz: CustomQuiz): CustomQuiz[] {
  const updated = [quiz, ...loadCustomQuizzes()];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function deleteCustomQuiz(id: string): CustomQuiz[] {
  const updated = loadCustomQuizzes().filter((q) => q.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

// Encode quiz into a compact URL-safe string so anyone can open it via link
export function encodeQuizToShareParam(quiz: Pick<CustomQuiz, "title" | "creator" | "questions">): string {
  const compact = {
    t: quiz.title,
    c: quiz.creator,
    q: quiz.questions.map((item) => [item.q, item.options, item.answer, item.explain]),
  };
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeQuizFromShareParam(encoded: string): Pick<CustomQuiz, "title" | "creator" | "questions"> | null {
  try {
    let base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4) base64 += "=";
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as {
      t: string;
      c?: string;
      q: [string, [string, string, string, string], 0 | 1 | 2 | 3, string?][];
    };
    if (!parsed?.t || !Array.isArray(parsed.q) || !parsed.q.length) return null;
    return {
      title: parsed.t,
      creator: parsed.c || "Friend",
      questions: parsed.q.map((row) => ({
        q: row[0],
        options: row[1],
        answer: row[2],
        explain: row[3] || "Correct answer!",
        difficulty: "medium",
      })),
    };
  } catch {
    return null;
  }
}
