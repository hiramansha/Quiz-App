const API_BASE = "/api/cloud";

export type CloudLeaderboardRow = {
  id: string;
  name: string;
  avatar: string;
  xp: number;
  survival: number;
};

export async function fetchCloudLeaderboard(): Promise<CloudLeaderboardRow[] | null> {
  try {
    const res = await fetch(`${API_BASE}/leaderboard`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function syncCloudProfile(row: CloudLeaderboardRow): Promise<void> {
  try {
    await fetch(`${API_BASE}/leaderboard`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(row),
    });
  } catch {
    // Fallback silently to localStorage if offline
  }
}

export async function fetchCloudCustomQuizzes() {
  try {
    const res = await fetch(`${API_BASE}/custom-quizzes`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function saveCloudCustomQuiz(quiz: unknown): Promise<void> {
  try {
    await fetch(`${API_BASE}/custom-quizzes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(quiz),
    });
  } catch {}
}

export async function deleteCloudCustomQuiz(id: string): Promise<void> {
  try {
    await fetch(`${API_BASE}/custom-quizzes/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  } catch {}
}

export async function syncCloudHistory(entry: {
  id: string;
  player_id: string;
  subject_id: string;
  subject_name: string;
  difficulty: string;
  score: number;
  total: number;
  seconds: number;
  date: number;
}): Promise<void> {
  try {
    await fetch(`${API_BASE}/history`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
    });
  } catch {}
}

export async function updateCloudHistory(
  id: string,
  patch: { subject_name?: string; score?: number; difficulty?: string }
): Promise<void> {
  try {
    await fetch(`${API_BASE}/history/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
  } catch {}
}

export async function deleteCloudHistory(id: string): Promise<void> {
  try {
    await fetch(`${API_BASE}/history/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  } catch {}
}
