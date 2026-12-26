import { supabase } from './supabase';

export interface LeaderboardEntry {
  id: number;
  player_id: string;
  display_name: string;
  mode: 'solo' | 'duel';
  score: number;
  correct_count: number;
  total_questions: number;
  duration_seconds: number;
  room_code: string | null;
  created_at: string;
}

export async function submitLeaderboardScore(input: {
  playerId: string;
  displayName: string;
  mode: 'solo' | 'duel';
  score: number;
  correctCount: number;
  totalQuestions: number;
  durationSeconds: number;
  roomCode?: string | null;
}): Promise<void> {
  const cleanName = input.displayName.trim().slice(0, 24) || 'Oyuncu';
  const { error } = await supabase.from('leaderboard_entries').insert({
    player_id: input.playerId,
    display_name: cleanName,
    mode: input.mode,
    score: Math.max(0, Math.round(input.score)),
    correct_count: input.correctCount,
    total_questions: input.totalQuestions,
    duration_seconds: Math.max(0, Math.round(input.durationSeconds)),
    room_code: input.roomCode ?? null,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function fetchLeaderboard(
  mode: 'all' | 'solo' | 'duel' = 'all',
  limit = 25,
): Promise<LeaderboardEntry[]> {
  let query = supabase
    .from('leaderboard_entries')
    .select('*')
    .order('score', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (mode !== 'all') {
    query = query.eq('mode', mode);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message);
  }
  return (data || []) as LeaderboardEntry[];
}
