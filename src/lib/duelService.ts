import type { RealtimeChannel } from '@supabase/supabase-js';
import { buildSoloRoundDeck } from '../game/engine';
import { supabase } from './supabase';

export type DuelRoomStatus = 'waiting' | 'playing' | 'finished';

export interface DuelRoom {
  id: number;
  room_code: string;
  status: DuelRoomStatus;
  host_player_id: string;
  question_ids: string[];
  current_question_index: number;
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
}

export interface DuelPlayer {
  id: number;
  room_id: number;
  player_id: string;
  display_name: string;
  score: number;
  correct_count: number;
  current_index: number;
  is_ready: boolean;
  is_finished: boolean;
  joined_at: string;
}

const PLAYER_ID_KEY = 'satori_player_id_v1';
const PLAYER_NAME_KEY = 'satori_player_name_v1';

export function getOrCreatePlayerId(): string {
  try {
    const existing = localStorage.getItem(PLAYER_ID_KEY);
    if (existing && existing.length >= 6) return existing;
    const created = `plr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(PLAYER_ID_KEY, created);
    return created;
  } catch {
    return `plr_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function getStoredDisplayName(): string {
  try {
    return localStorage.getItem(PLAYER_NAME_KEY) || '';
  } catch {
    return '';
  }
}

export function saveStoredDisplayName(name: string): void {
  try {
    localStorage.setItem(PLAYER_NAME_KEY, name.trim().slice(0, 24));
  } catch {
    // Ignore storage errors
  }
}

export function generateWrRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `WR-${suffix}`;
}

export async function createDuelRoom(displayName: string): Promise<{
  room: DuelRoom;
  players: DuelPlayer[];
}> {
  const playerId = getOrCreatePlayerId();
  const cleanName = displayName.trim().slice(0, 24) || 'Oyuncu';
  saveStoredDisplayName(cleanName);

  const deckIds = buildSoloRoundDeck().map((q) => q.id);
  const roomCode = generateWrRoomCode();

  const { data: room, error: roomErr } = await supabase
    .from('duel_rooms')
    .insert({
      room_code: roomCode,
      status: 'waiting',
      host_player_id: playerId,
      question_ids: deckIds,
      current_question_index: 0,
    })
    .select()
    .single();

  if (roomErr || !room) {
    throw new Error(roomErr?.message || 'Düello odası oluşturulamadı.');
  }

  const { data: player, error: playerErr } = await supabase
    .from('duel_players')
    .insert({
      room_id: room.id,
      player_id: playerId,
      display_name: cleanName,
      is_ready: true,
    })
    .select()
    .single();

  if (playerErr || !player) {
    throw new Error(playerErr?.message || 'Odaya katılım başarısız oldu.');
  }

  return {
    room: room as DuelRoom,
    players: [player as DuelPlayer],
  };
}

export async function joinDuelRoom(
  rawRoomCode: string,
  displayName: string,
): Promise<{
  room: DuelRoom;
  players: DuelPlayer[];
}> {
  const playerId = getOrCreatePlayerId();
  const cleanName = displayName.trim().slice(0, 24) || 'Oyuncu';
  saveStoredDisplayName(cleanName);

  const roomCode = rawRoomCode.trim().toLocaleUpperCase('tr-TR');
  const { data: room, error: roomErr } = await supabase
    .from('duel_rooms')
    .select('*')
    .eq('room_code', roomCode)
    .maybeSingle();

  if (roomErr) {
    throw new Error(roomErr.message);
  }
  if (!room) {
    throw new Error(`${roomCode} kodlu bir düello odası bulunamadı.`);
  }
  if (room.status === 'finished') {
    throw new Error('Bu düello odası zaten sona ermiş.');
  }

  const { data: existingPlayers, error: listErr } = await supabase
    .from('duel_players')
    .select('*')
    .eq('room_id', room.id)
    .order('joined_at', { ascending: true });

  if (listErr) {
    throw new Error(listErr.message);
  }

  const alreadyIn = (existingPlayers || []).some(
    (p) => p.player_id === playerId,
  );
  if (!alreadyIn && (existingPlayers?.length || 0) >= 2) {
    throw new Error('Bu düello odası dolu (en fazla 2 oyuncu).');
  }

  if (!alreadyIn) {
    const { error: joinErr } = await supabase.from('duel_players').insert({
      room_id: room.id,
      player_id: playerId,
      display_name: cleanName,
      is_ready: true,
    });
    if (joinErr) {
      throw new Error(joinErr.message);
    }
  }

  const { data: updatedPlayers } = await supabase
    .from('duel_players')
    .select('*')
    .eq('room_id', room.id)
    .order('joined_at', { ascending: true });

  return {
    room: room as DuelRoom,
    players: (updatedPlayers || []) as DuelPlayer[],
  };
}

export async function findOrCreateQuickMatch(displayName: string): Promise<{
  room: DuelRoom;
  players: DuelPlayer[];
}> {
  const playerId = getOrCreatePlayerId();
  const { data: waitingRooms } = await supabase
    .from('duel_rooms')
    .select('*')
    .eq('status', 'waiting')
    .neq('host_player_id', playerId)
    .order('created_at', { ascending: false })
    .limit(5);

  if (waitingRooms && waitingRooms.length > 0) {
    for (const candidate of waitingRooms) {
      const { data: players } = await supabase
        .from('duel_players')
        .select('id')
        .eq('room_id', candidate.id);
      if ((players?.length || 0) < 2) {
        return joinDuelRoom(candidate.room_code, displayName);
      }
    }
  }

  return createDuelRoom(displayName);
}

export async function startDuelRoom(roomId: number): Promise<void> {
  const { error } = await supabase
    .from('duel_rooms')
    .update({
      status: 'playing',
      started_at: new Date().toISOString(),
    })
    .eq('id', roomId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function syncPlayerProgress(
  roomId: number,
  playerId: string,
  payload: {
    score: number;
    correctCount: number;
    currentIndex: number;
    isFinished: boolean;
  },
): Promise<void> {
  await supabase
    .from('duel_players')
    .update({
      score: payload.score,
      correct_count: payload.correctCount,
      current_index: payload.currentIndex,
      is_finished: payload.isFinished,
    })
    .eq('room_id', roomId)
    .eq('player_id', playerId);
}

export async function recordDuelAnswer(
  roomId: number,
  playerId: string,
  payload: {
    questionId: string;
    solved: boolean;
    revealedCount: number;
    pointsEarned: number;
  },
): Promise<void> {
  await supabase.from('duel_answers').insert({
    room_id: roomId,
    player_id: playerId,
    question_id: payload.questionId,
    solved: payload.solved,
    revealed_count: payload.revealedCount,
    points_earned: payload.pointsEarned,
  });
}

export async function finishDuelRoom(roomId: number): Promise<void> {
  await supabase
    .from('duel_rooms')
    .update({
      status: 'finished',
      finished_at: new Date().toISOString(),
    })
    .eq('id', roomId);
}

export async function fetchRoomState(roomCode: string): Promise<{
  room: DuelRoom;
  players: DuelPlayer[];
}> {
  const { data: room, error: roomErr } = await supabase
    .from('duel_rooms')
    .select('*')
    .eq('room_code', roomCode.trim().toLocaleUpperCase('tr-TR'))
    .single();

  if (roomErr || !room) {
    throw new Error('Oda bilgisi alınamadı.');
  }

  const { data: players } = await supabase
    .from('duel_players')
    .select('*')
    .eq('room_id', room.id)
    .order('joined_at', { ascending: true });

  return {
    room: room as DuelRoom,
    players: (players || []) as DuelPlayer[],
  };
}

export function subscribeToDuelRoom(
  roomId: number,
  callbacks: {
    onRoomUpdate: (room: DuelRoom) => void;
    onPlayersUpdate: (players: DuelPlayer[]) => void;
  },
): () => void {
  const refreshPlayers = async () => {
    const { data } = await supabase
      .from('duel_players')
      .select('*')
      .eq('room_id', roomId)
      .order('joined_at', { ascending: true });
    if (data) callbacks.onPlayersUpdate(data as DuelPlayer[]);
  };

  const channel: RealtimeChannel = supabase
    .channel(`duel_room_${roomId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'duel_rooms',
        filter: `id=eq.${roomId}`,
      },
      (payload) => {
        if (payload.new) {
          callbacks.onRoomUpdate(payload.new as DuelRoom);
        }
      },
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'duel_players',
        filter: `room_id=eq.${roomId}`,
      },
      () => {
        void refreshPlayers();
      },
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
