import rawQuestions from './questions.json';
import { splitTurkishLetters } from './turkish';
import type { WordQuestion } from './types';

export const SOLO_ROUND_QUESTION_COUNT = 14;
export const SOLO_ROUND_DURATION_SECONDS = 240; // 4 minutes
export const LETTER_REVEAL_COST = 100;
export const POINTS_PER_LETTER = 100;

const allQuestions = rawQuestions as WordQuestion[];

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Selects 14 questions for a Solo round and orders them from easiest (1) to hardest (5).
 */
export function buildSoloRoundDeck(): WordQuestion[] {
  const byDifficulty = new Map<number, WordQuestion[]>();
  for (const q of allQuestions) {
    const list = byDifficulty.get(q.difficulty) ?? [];
    list.push(q);
    byDifficulty.set(q.difficulty, list);
  }

  const picked: WordQuestion[] = [];
  for (let level = 1; level <= 5; level += 1) {
    const pool = shuffleArray(byDifficulty.get(level) ?? []);
    picked.push(...pool.slice(0, 3));
  }

  if (picked.length > SOLO_ROUND_QUESTION_COUNT) {
    return picked
      .slice(0, SOLO_ROUND_QUESTION_COUNT)
      .sort((a, b) => a.difficulty - b.difficulty);
  }

  const usedIds = new Set(picked.map((q) => q.id));
  const remaining = shuffleArray(allQuestions.filter((q) => !usedIds.has(q.id)));
  while (picked.length < SOLO_ROUND_QUESTION_COUNT && remaining.length > 0) {
    const next = remaining.shift();
    if (next) picked.push(next);
  }

  return picked.sort((a, b) => a.difficulty - b.difficulty);
}

export function calculateQuestionPoints(
  answer: string,
  revealedCount: number,
): number {
  const letters = splitTurkishLetters(answer);
  const base = letters.length * POINTS_PER_LETTER;
  const penalty = revealedCount * LETTER_REVEAL_COST;
  return Math.max(0, base - penalty);
}

export function getQuestionsByIds(ids: string[]): WordQuestion[] {
  const byId = new Map(allQuestions.map((q) => [q.id, q]));
  const matched = ids
    .map((id) => byId.get(id))
    .filter((q): q is WordQuestion => Boolean(q));
  return matched.length > 0 ? matched : buildSoloRoundDeck();
}
