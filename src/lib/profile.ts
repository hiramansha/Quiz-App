export interface PlayerProfile {
  name: string;
  avatar: string;
  bestSurvival: number;
}

const PROFILE_KEY = "quizora_player_profile_v1";

export const AVATARS = ["🦊", "🚀", "🧠", "👑", "⚡", "🐯", "🦄", "🎯"];

export function loadProfile(): PlayerProfile {
  if (typeof window === "undefined") {
    return { name: "Hira", avatar: "👑", bestSurvival: 0 };
  }
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return { name: "Hira", avatar: "👑", bestSurvival: 0 };
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      name: parsed.name || "Hira",
      avatar: parsed.avatar || "👑",
      bestSurvival: typeof parsed.bestSurvival === "number" ? parsed.bestSurvival : 0,
    };
  } catch {
    return { name: "Hira", avatar: "👑", bestSurvival: 0 };
  }
}

export function saveProfile(profile: PlayerProfile) {
  if (typeof window === "undefined") return;
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function updateBestSurvival(streak: number): boolean {
  const current = loadProfile();
  if (streak > current.bestSurvival) {
    saveProfile({ ...current, bestSurvival: streak });
    return true;
  }
  return false;
}
