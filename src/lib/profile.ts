export type PlayerProfile = {
  id: string;
  name: string;
  avatar: string;
  bestSurvival: number;
};

const KEY = "quizora_profile_v1";

export const AVATARS = ["👑", "🚀", "🧠", "⚡", "🦊", "🐼", "🦁", "🎯"];

function generatePlayerId() {
  return `player-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function loadProfile(): PlayerProfile {
  if (typeof window === "undefined") {
    return { id: "server", name: "Hira", avatar: "👑", bestSurvival: 0 };
  }
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!parsed.id) {
        parsed.id = generatePlayerId();
        localStorage.setItem(KEY, JSON.stringify(parsed));
      }
      return {
        id: parsed.id,
        name: parsed.name || "Hira",
        avatar: parsed.avatar || "👑",
        bestSurvival: Number(parsed.bestSurvival) || 0,
      };
    }
  } catch {}
  const initial: PlayerProfile = { id: generatePlayerId(), name: "Hira", avatar: "👑", bestSurvival: 0 };
  saveProfile(initial);
  return initial;
}

export function saveProfile(profile: PlayerProfile) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(profile));
}

export function updateBestSurvival(streak: number): number {
  const current = loadProfile();
  if (streak > current.bestSurvival) {
    saveProfile({ ...current, bestSurvival: streak });
    return streak;
  }
  return current.bestSurvival;
}
