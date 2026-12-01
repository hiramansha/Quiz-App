import type { Question } from "@/lib/questions";

export interface BookmarkedQuestion extends Question {
  subjectId: string;
  subjectName: string;
  savedAt: number;
}

const KEY = "quizora_bookmarks_v1";

export function loadBookmarks(): BookmarkedQuestion[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function isBookmarked(qText: string): boolean {
  return loadBookmarks().some((b) => b.q === qText);
}

export function toggleBookmark(item: Omit<BookmarkedQuestion, "savedAt">): boolean {
  const list = loadBookmarks();
  const exists = list.some((b) => b.q === item.q);
  const updated = exists
    ? list.filter((b) => b.q !== item.q)
    : [{ ...item, savedAt: Date.now() }, ...list];

  localStorage.setItem(KEY, JSON.stringify(updated));
  return !exists;
}

export function clearBookmarks() {
  localStorage.removeItem(KEY);
}
