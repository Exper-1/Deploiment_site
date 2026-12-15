import { getSupabase } from "@/lib/supabase";

export type ScoreEntry = {
  id: string;
  username: string;
  score: number;
  level: number;
};

export async function fetchLeaderboard(): Promise<ScoreEntry[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("scores")
    .select("id, username, score, level")
    .order("score", { ascending: false })
    .limit(10);
  if (error) throw error;
  return data ?? [];
}

export async function saveScore(
  userId: string,
  username: string,
  score: number,
  level: number,
): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  const { error } = await supabase.from("scores").insert({
    user_id: userId,
    username,
    score,
    level,
  });
  if (error) throw error;
}
