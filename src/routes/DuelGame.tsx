import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Crown,
  Lightbulb,
  Loader2,
  Play,
  SkipForward,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { DifficultyMeter } from '../components/DifficultyMeter';
import { LetterBoxes } from '../components/LetterBoxes';
import { MobileShell } from '../components/MobileShell';
import {
  calculateQuestionPoints,
  getQuestionsByIds,
  LETTER_REVEAL_COST,
  SOLO_ROUND_DURATION_SECONDS,
} from '../game/engine';
import { normalizeTurkishAnswer, splitTurkishLetters } from '../game/turkish';
import type { QuestionOutcome } from '../game/types';
import { finishGameSession, startGameSession } from '../lib/analytics';
import {
  fetchRoomState,
  finishDuelRoom,
  getOrCreatePlayerId,
  getStoredDisplayName,
  recordDuelAnswer,
  startDuelRoom,
  subscribeToDuelRoom,
  syncPlayerProgress,
  type DuelPlayer,
  type DuelRoom,
} from '../lib/duelService';
import { submitLeaderboardScore } from '../lib/leaderboardService';

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function DuelGame() {
  const { roomCode = '' } = useParams<{ roomCode: string }>();
  const navigate = useNavigate();
  const playerId = useMemo(() => getOrCreatePlayerId(), []);

  const [room, setRoom] = useState<DuelRoom | null>(null);
  const [players, setPlayers] = useState<DuelPlayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Gameplay state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(SOLO_ROUND_DURATION_SECONDS);
  const [score, setScore] = useState(0);
  const [guess, setGuess] = useState('');
  const [revealedIndices, setRevealedIndices] = useState<Set<number>>(
    () => new Set(),
  );
  const [questionSolved, setQuestionSolved] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{
    text: string;
    tone: 'success' | 'error' | 'info';
  } | null>(null);
  const [outcomes, setOutcomes] = useState<QuestionOutcome[]>([]);
  const [localFinished, setLocalFinished] = useState(false);

  const sessionIdRef = useRef<string | null>(null);
  const startedAtRef = useRef<number>(0);
  const leaderboardSubmittedRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load initial room state
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const state = await fetchRoomState(roomCode);
        if (!active) return;
        setRoom(state.room);
        setPlayers(state.players);
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : 'Oda yüklenirken hata oluştu.',
        );
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [roomCode]);

  // Subscribe to Supabase Realtime updates
  useEffect(() => {
    if (!room?.id) return;
    const unsubscribe = subscribeToDuelRoom(room.id, {
      onRoomUpdate: (updated) => setRoom(updated),
      onPlayersUpdate: (updatedPlayers) => setPlayers(updatedPlayers),
    });
    return unsubscribe;
  }, [room?.id]);

  const roomQuestionIds = room?.question_ids;
  const deck = useMemo(() => {
    const ids = Array.isArray(roomQuestionIds) ? roomQuestionIds : [];
    return getQuestionsByIds(ids);
  }, [roomQuestionIds]);

  const currentQuestion = deck[currentIndex];
  const letters = useMemo(
    () => (currentQuestion ? splitTurkishLetters(currentQuestion.answer) : []),
    [currentQuestion],
  );

  const isHost = room?.host_player_id === playerId;
  const selfPlayer = players.find((p) => p.player_id === playerId);
  const opponentPlayer = players.find((p) => p.player_id !== playerId);

  // Start analytics session when room transitions to playing
  useEffect(() => {
    if (room?.status !== 'playing') return;
    if (!sessionIdRef.current) {
      startedAtRef.current = Date.now();
      sessionIdRef.current = startGameSession('duel');
    }
  }, [room?.status]);

  const finalizeDuel = useCallback(
    async (finalScore: number, solvedCount: number) => {
      if (!room) return;
      if (sessionIdRef.current) {
        const elapsed = Math.round((Date.now() - startedAtRef.current) / 1000);
        finishGameSession(sessionIdRef.current, {
          durationSeconds: Math.min(SOLO_ROUND_DURATION_SECONDS, elapsed),
          completed: true,
          score: finalScore,
          correctCount: solvedCount,
          totalQuestions: deck.length,
        });
        sessionIdRef.current = null;
      }

      await syncPlayerProgress(room.id, playerId, {
        score: finalScore,
        correctCount: solvedCount,
        currentIndex: deck.length,
        isFinished: true,
      });

      if (!leaderboardSubmittedRef.current) {
        leaderboardSubmittedRef.current = true;
        const displayName =
          selfPlayer?.display_name || getStoredDisplayName() || 'Oyuncu';
        const elapsed = startedAtRef.current
          ? Math.round((Date.now() - startedAtRef.current) / 1000)
          : 0;
        void submitLeaderboardScore({
          playerId,
          displayName,
          mode: 'duel',
          score: finalScore,
          correctCount: solvedCount,
          totalQuestions: deck.length,
          durationSeconds: Math.min(SOLO_ROUND_DURATION_SECONDS, elapsed),
          roomCode: room.room_code,
        }).catch(() => {});
      }

      // If opponent is also finished, mark room finished
      if (opponentPlayer?.is_finished) {
        void finishDuelRoom(room.id);
      }
    },
    [room, playerId, deck.length, selfPlayer?.display_name, opponentPlayer?.is_finished],
  );

  // Countdown timer during active duel
  useEffect(() => {
    if (room?.status !== 'playing' || localFinished) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setLocalFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [room?.status, localFinished]);

  useEffect(() => {
    if (!localFinished) return;
    const solvedCount = outcomes.filter((o) => o.solved).length;
    void finalizeDuel(score, solvedCount);
  }, [localFinished, outcomes, score, finalizeDuel]);

  const handleCopyCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.room_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be restricted in some in-app browsers
    }
  };

  const handleStartDuel = async () => {
    if (!room || !isHost) return;
    await startDuelRoom(room.id);
  };

  const advanceToNext = useCallback(
    (nextOutcome: QuestionOutcome, updatedScore: number) => {
      if (!room) return;
      const nextOutcomes = [...outcomes, nextOutcome];
      setOutcomes(nextOutcomes);
      const solvedCount = nextOutcomes.filter((o) => o.solved).length;

      void recordDuelAnswer(room.id, playerId, {
        questionId: nextOutcome.questionId,
        solved: nextOutcome.solved,
        revealedCount: nextOutcome.revealedCount,
        pointsEarned: nextOutcome.pointsEarned,
      });

      if (currentIndex + 1 >= deck.length) {
        setLocalFinished(true);
        return;
      }

      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      setGuess('');
      setRevealedIndices(new Set());
      setQuestionSolved(false);
      setFeedbackMsg(null);

      void syncPlayerProgress(room.id, playerId, {
        score: updatedScore,
        correctCount: solvedCount,
        currentIndex: nextIdx,
        isFinished: false,
      });

      window.setTimeout(() => inputRef.current?.focus(), 60);
    },
    [room, outcomes, playerId, currentIndex, deck.length],
  );

  const handleRevealLetter = () => {
    if (localFinished || questionSolved || !currentQuestion) return;
    const unrevealed: number[] = [];
    letters.forEach((_, idx) => {
      if (!revealedIndices.has(idx)) unrevealed.push(idx);
    });
    if (unrevealed.length <= 1) {
      setFeedbackMsg({
        text: 'Son harfi tahmin ederek puanı kapabilirsin!',
        tone: 'info',
      });
      return;
    }

    const randomIdx = unrevealed[Math.floor(Math.random() * unrevealed.length)];
    setRevealedIndices((prev) => new Set(prev).add(randomIdx));
    const nextScore = Math.max(0, score - LETTER_REVEAL_COST);
    setScore(nextScore);
    setFeedbackMsg({
      text: `Bir harf açıldı (-${LETTER_REVEAL_COST} puan).`,
      tone: 'info',
    });

    if (room) {
      const solvedCount = outcomes.filter((o) => o.solved).length;
      void syncPlayerProgress(room.id, playerId, {
        score: nextScore,
        correctCount: solvedCount,
        currentIndex,
        isFinished: false,
      });
    }
    inputRef.current?.focus();
  };

  const handleSkip = () => {
    if (localFinished || questionSolved || !currentQuestion) return;
    advanceToNext(
      {
        questionId: currentQuestion.id,
        answer: currentQuestion.answer,
        solved: false,
        revealedCount: revealedIndices.size,
        pointsEarned: 0,
      },
      score,
    );
  };

  const handleGuessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (localFinished || questionSolved || !currentQuestion) return;

    const normalizedGuess = normalizeTurkishAnswer(guess);
    const normalizedAnswer = normalizeTurkishAnswer(currentQuestion.answer);
    if (!normalizedGuess) return;

    if (normalizedGuess === normalizedAnswer) {
      const earned = calculateQuestionPoints(
        currentQuestion.answer,
        revealedIndices.size,
      );
      const nextScore = score + earned;
      setScore(nextScore);
      setQuestionSolved(true);
      setFeedbackMsg({
        text: `Doğru! +${earned} puan`,
        tone: 'success',
      });

      const outcome: QuestionOutcome = {
        questionId: currentQuestion.id,
        answer: currentQuestion.answer,
        solved: true,
        revealedCount: revealedIndices.size,
        pointsEarned: earned,
      };
      window.setTimeout(() => advanceToNext(outcome, nextScore), 600);
    } else {
      setFeedbackMsg({
        text: 'Yanlış tahmin, tekrar dene!',
        tone: 'error',
      });
    }
  };

  if (loading) {
    return (
      <MobileShell className="items-center justify-center">
        <Loader2 className="w-8 h-8 text-duel-400 animate-spin" aria-hidden="true" />
        <p className="mt-3 text-sm font-bold text-slate-300">
          Düello odası yükleniyor...
        </p>
      </MobileShell>
    );
  }

  if (loadError || !room) {
    return (
      <MobileShell className="justify-between">
        <header className="pt-1">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy-800 border border-navy-700 px-3 py-2 text-xs font-bold text-slate-200"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Ana Sayfa
          </button>
        </header>
        <main className="flex-1 flex flex-col items-center justify-center text-center gap-3">
          <Swords className="w-10 h-10 text-duel-400" aria-hidden="true" />
          <h1 className="font-display text-2xl font-extrabold text-white">
            Odaya Ulaşılamadı
          </h1>
          <p className="text-sm font-semibold text-rose-300">
            {loadError || 'Düello odası bulunamadı.'}
          </p>
        </main>
        <div />
      </MobileShell>
    );
  }

  // Waiting Lobby
  if (room.status === 'waiting') {
    return (
      <MobileShell className="justify-between gap-4">
        <header className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy-800/80 border border-navy-700 px-3 py-2 text-xs font-bold text-slate-200"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Çık
          </button>
          <span className="font-display text-sm font-bold text-duel-400">
            DÜELLO LOBİSİ
          </span>
        </header>

        <main className="flex-1 flex flex-col justify-center gap-4">
          <div className="rounded-3xl bg-gradient-to-br from-duel-600/25 via-navy-900 to-navy-900 border border-duel-500/45 p-5 text-center shadow-xl">
            <p className="text-xs font-extrabold uppercase tracking-wider text-duel-400">
              Oda Kodu
            </p>
            <div className="mt-2 flex items-center justify-center gap-2">
              <span className="font-display text-3xl font-extrabold tracking-widest text-white">
                {room.room_code}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                aria-label="Oda kodunu kopyala"
                className="inline-flex items-center justify-center rounded-xl bg-duel-600/35 border border-duel-500/40 p-2 text-duel-400 hover:bg-duel-600/50 transition"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-300" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
            <p className="mt-2 text-xs font-semibold text-slate-300">
              Bu kodu arkadaşına gönder veya hızlı eşleşmeden rakip bekle.
            </p>
          </div>

          <div className="rounded-2xl bg-navy-900 border border-navy-700 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-duel-400" aria-hidden="true" />
                Oyuncular ({players.length}/2)
              </span>
              <span className="text-emerald-300">Gerçek Zamanlı</span>
            </div>

            <div className="space-y-2">
              {players.map((p) => (
                <div
                  key={p.player_id}
                  className="flex items-center justify-between rounded-xl bg-navy-950/80 border border-navy-800 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2">
                    {p.player_id === room.host_player_id && (
                      <Crown className="w-4 h-4 text-gold-400" aria-hidden="true" />
                    )}
                    <span className="font-display text-base font-bold text-white">
                      {p.display_name}
                      {p.player_id === playerId ? ' (Sen)' : ''}
                    </span>
                  </div>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-300">
                    Hazır
                  </span>
                </div>
              ))}

              {players.length < 2 && (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-duel-500/35 px-3.5 py-3 text-xs font-bold text-duel-400">
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Rakip bekleniyor...</span>
                </div>
              )}
            </div>
          </div>

          {isHost ? (
            <button
              type="button"
              onClick={handleStartDuel}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-duel-600 to-duel-500 py-3.5 font-display text-lg font-extrabold text-white shadow-lg hover:brightness-110 active:scale-[0.99] transition"
            >
              <Play className="w-5 h-5 fill-current" aria-hidden="true" />
              Düelloyu Başlat
            </button>
          ) : (
            <div className="rounded-2xl bg-navy-900/80 border border-duel-500/30 p-3.5 text-center text-xs font-bold text-duel-300">
              Oda sahibinin düelloyu başlatması bekleniyor...
            </div>
          )}
        </main>
        <div />
      </MobileShell>
    );
  }

  // Round Summary
  if (localFinished || room.status === 'finished') {
    const oppScore = opponentPlayer?.score ?? 0;
    const isWinner = opponentPlayer ? score > oppScore : true;
    const isTie = Boolean(opponentPlayer && score === oppScore);

    return (
      <MobileShell className="justify-between gap-4">
        <header className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy-800 border border-navy-700 px-3 py-2 text-xs font-bold text-slate-200"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Ana Sayfa
          </button>
          <span className="font-display text-sm font-bold text-duel-400">
            {room.room_code} SONUCU
          </span>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center text-center gap-5">
          <div className="inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-duel-600/20 border border-duel-500/45 text-duel-400 shadow-[0_0_32px_rgba(147,51,234,0.28)]">
            <Trophy className="w-10 h-10" aria-hidden="true" />
          </div>

          <div>
            <h1 className="font-display text-3xl font-extrabold text-white">
              {!opponentPlayer
                ? 'Düello Tamamlandı!'
                : isTie
                  ? 'Berabere!'
                  : isWinner
                    ? 'Kazandın!'
                    : 'Rakip Önde Bitirdi'}
            </h1>
            <p className="text-xs font-semibold text-slate-300 mt-1">
              Skorun küresel sıralamaya kaydedildi.
            </p>
          </div>

          <div className="w-full grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-navy-900 border border-gold-500/35 p-4">
              <p className="text-xs font-bold text-slate-400">
                {selfPlayer?.display_name || 'Sen'}
              </p>
              <p className="font-display text-3xl font-extrabold text-gold-400 mt-1">
                {score}
              </p>
            </div>
            <div className="rounded-2xl bg-navy-900 border border-duel-500/35 p-4">
              <p className="text-xs font-bold text-slate-400">
                {opponentPlayer?.display_name || 'Rakip Yok'}
              </p>
              <p className="font-display text-3xl font-extrabold text-duel-400 mt-1">
                {opponentPlayer ? opponentPlayer.score : '-'}
              </p>
              {opponentPlayer && !opponentPlayer.is_finished && (
                <p className="text-[10px] font-bold text-ice-300 mt-1">
                  Hâlâ oynuyor...
                </p>
              )}
            </div>
          </div>

          <div className="w-full flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/leaderboard')}
              className="w-full rounded-2xl bg-gradient-to-r from-duel-600 to-duel-500 py-3.5 font-display text-lg font-extrabold text-white shadow-lg"
            >
              Sıralamayı Gör
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="w-full rounded-2xl bg-navy-800 border border-navy-700 py-3 font-display text-base font-bold text-slate-200"
            >
              Ana Sayfaya Dön
            </button>
          </div>
        </main>
        <div />
      </MobileShell>
    );
  }

  // Active Duel Gameplay (Mascot intentionally hidden)
  const potentialPoints = currentQuestion
    ? calculateQuestionPoints(currentQuestion.answer, revealedIndices.size)
    : 0;

  return (
    <MobileShell className="justify-between gap-2.5">
      <header className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label="Düellodan çık"
          className="inline-flex items-center justify-center rounded-xl bg-navy-800 border border-navy-700 p-2 text-slate-300"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-1.5 rounded-xl bg-navy-900 border border-duel-500/40 px-3 py-1.5">
          <Clock
            className={`w-4 h-4 ${
              timeLeft <= 30 ? 'text-rose-400 animate-pulse' : 'text-duel-400'
            }`}
            aria-hidden="true"
          />
          <span className="font-display text-lg font-extrabold tabular-nums text-white">
            {formatTimer(timeLeft)}
          </span>
        </div>

        <span className="rounded-xl bg-duel-600/25 border border-duel-500/40 px-2.5 py-1 font-display text-xs font-extrabold text-duel-300">
          {room.room_code}
        </span>
      </header>

      {/* Live 2-Player Scoreboard */}
      <section className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-navy-900 border border-gold-500/35 px-3 py-2 flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-slate-400 truncate">
              {selfPlayer?.display_name || 'Sen'}
            </p>
            <p className="text-[10px] font-bold text-ice-300">
              Soru {currentIndex + 1}/{deck.length}
            </p>
          </div>
          <span className="font-display text-xl font-extrabold text-gold-400">
            {score}
          </span>
        </div>

        <div className="rounded-2xl bg-navy-900 border border-duel-500/40 px-3 py-2 flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-slate-400 truncate">
              {opponentPlayer?.display_name || 'Rakip'}
            </p>
            <p className="text-[10px] font-bold text-duel-400">
              {opponentPlayer
                ? `Soru ${Math.min(deck.length, opponentPlayer.current_index + 1)}/${deck.length}`
                : 'Bekleniyor'}
            </p>
          </div>
          <span className="font-display text-xl font-extrabold text-duel-400">
            {opponentPlayer?.score ?? 0}
          </span>
        </div>
      </section>

      {/* Difficulty & Category */}
      <section className="flex items-center justify-between rounded-2xl bg-navy-900/75 border border-navy-800 px-3.5 py-2">
        <span className="rounded-full bg-navy-800 px-2.5 py-0.5 text-[11px] font-bold text-slate-300">
          {currentQuestion.category}
        </span>
        <DifficultyMeter level={currentQuestion.difficulty} />
      </section>

      {/* Question Card */}
      <main className="flex-1 flex flex-col justify-center gap-3">
        <div className="rounded-3xl bg-navy-900/90 border border-duel-500/30 p-4 shadow-xl">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 mb-2">
            <span>{letters.length} Harfli Kelime</span>
            <span className="text-gold-400">Değer: {potentialPoints} puan</span>
          </div>

          <LetterBoxes
            letters={letters}
            revealedIndices={revealedIndices}
            solved={questionSolved}
          />

          <div className="mt-3 rounded-2xl bg-navy-950/75 border border-navy-800 p-3.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-duel-400 mb-1">
              İpucu
            </p>
            <p className="text-base font-semibold leading-snug text-slate-100">
              {currentQuestion.clue}
            </p>
          </div>
        </div>

        <div className="min-h-6 flex items-center justify-center">
          {feedbackMsg && (
            <p
              role="status"
              className={`animate-pop-in rounded-full px-3.5 py-1 text-xs font-extrabold ${
                feedbackMsg.tone === 'success'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                  : feedbackMsg.tone === 'error'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                    : 'bg-ice-400/15 text-ice-200 border border-ice-400/30'
              }`}
            >
              {feedbackMsg.text}
            </p>
          )}
        </div>

        <form onSubmit={handleGuessSubmit} className="flex flex-col gap-2">
          <label htmlFor="duel-guess-input" className="sr-only">
            Kelime tahminin
          </label>
          <input
            ref={inputRef}
            id="duel-guess-input"
            type="text"
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            placeholder="Tahminini yaz..."
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            autoFocus
            className="w-full rounded-2xl bg-navy-950 border-2 border-navy-700 px-4 py-3 text-center font-display text-xl font-extrabold tracking-wider text-white placeholder:text-slate-500 focus:outline-none focus:border-duel-400 transition-colors"
          />

          <button
            type="submit"
            disabled={!guess.trim() || questionSolved}
            className="w-full rounded-2xl bg-gradient-to-r from-duel-600 to-duel-500 py-3.5 font-display text-lg font-extrabold text-white shadow-lg hover:brightness-110 disabled:opacity-45 active:scale-[0.99] transition"
          >
            Tahmin Et
          </button>
        </form>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleRevealLetter}
            disabled={questionSolved}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-ice-400/15 border border-ice-400/35 py-2.5 px-3 text-sm font-extrabold text-ice-200 hover:bg-ice-400/25 disabled:opacity-40 transition"
          >
            <Lightbulb className="w-4 h-4 text-ice-300" aria-hidden="true" />
            <span>Harf Al (-100 puan)</span>
          </button>

          <button
            type="button"
            onClick={handleSkip}
            disabled={questionSolved}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-navy-800/80 border border-navy-700 py-2.5 px-3 text-sm font-bold text-slate-300 hover:text-white disabled:opacity-40 transition"
          >
            <SkipForward className="w-4 h-4" aria-hidden="true" />
            <span>Pas Geç</span>
          </button>
        </div>
      </main>
    </MobileShell>
  );
}
