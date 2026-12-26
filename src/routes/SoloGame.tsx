import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Lightbulb,
  MessageSquarePlus,
  RotateCcw,
  SkipForward,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { DifficultyMeter } from '../components/DifficultyMeter';
import { FeedbackDialog } from '../components/FeedbackDialog';
import { LetterBoxes } from '../components/LetterBoxes';
import { MobileShell } from '../components/MobileShell';
import {
  buildSoloRoundDeck,
  calculateQuestionPoints,
  LETTER_REVEAL_COST,
  SOLO_ROUND_DURATION_SECONDS,
} from '../game/engine';
import { normalizeTurkishAnswer, splitTurkishLetters } from '../game/turkish';
import type { QuestionOutcome } from '../game/types';
import { finishGameSession, startGameSession } from '../lib/analytics';
import {
  getOrCreatePlayerId,
  getStoredDisplayName,
  saveStoredDisplayName,
} from '../lib/duelService';
import { submitLeaderboardScore } from '../lib/leaderboardService';

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function SoloGame() {
  const navigate = useNavigate();
  const [deck, setDeck] = useState(() => buildSoloRoundDeck());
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
  const [roundFinished, setRoundFinished] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [nickname, setNickname] = useState(() => getStoredDisplayName());
  const [scoreSaved, setScoreSaved] = useState(false);
  const [savingScore, setSavingScore] = useState(false);

  const sessionIdRef = useRef<string | null>(null);
  const startedAtRef = useRef<number>(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentQuestion = deck[currentIndex];
  const letters = useMemo(
    () => (currentQuestion ? splitTurkishLetters(currentQuestion.answer) : []),
    [currentQuestion],
  );

  // Start analytics session on mount
  useEffect(() => {
    startedAtRef.current = Date.now();
    sessionIdRef.current = startGameSession('solo');
  }, []);

  const finalizeAnalytics = useCallback(
    (completed: boolean, finalScore: number, solvedCount: number) => {
      if (!sessionIdRef.current) return;
      const elapsed = Math.round((Date.now() - startedAtRef.current) / 1000);
      finishGameSession(sessionIdRef.current, {
        durationSeconds: Math.min(SOLO_ROUND_DURATION_SECONDS, elapsed),
        completed,
        score: finalScore,
        correctCount: solvedCount,
        totalQuestions: deck.length,
      });
      sessionIdRef.current = null;
    },
    [deck.length],
  );

  // Countdown timer
  useEffect(() => {
    if (roundFinished) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setRoundFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [roundFinished]);

  // Record analytics when round finishes
  useEffect(() => {
    if (!roundFinished) return;
    const solvedCount = outcomes.filter((o) => o.solved).length;
    finalizeAnalytics(true, score, solvedCount);
  }, [roundFinished, outcomes, score, finalizeAnalytics]);

  const advanceToNext = useCallback(
    (nextOutcome: QuestionOutcome, updatedScore: number) => {
      setOutcomes((prev) => [...prev, nextOutcome]);
      if (currentIndex + 1 >= deck.length) {
        setRoundFinished(true);
        const solvedCount =
          outcomes.filter((o) => o.solved).length + (nextOutcome.solved ? 1 : 0);
        finalizeAnalytics(true, updatedScore, solvedCount);
        return;
      }
      setCurrentIndex((prev) => prev + 1);
      setGuess('');
      setRevealedIndices(new Set());
      setQuestionSolved(false);
      setFeedbackMsg(null);
      window.setTimeout(() => inputRef.current?.focus(), 60);
    },
    [currentIndex, deck.length, outcomes, finalizeAnalytics],
  );

  const handleRevealLetter = () => {
    if (roundFinished || questionSolved || !currentQuestion) return;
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
    setScore((prev) => Math.max(0, prev - LETTER_REVEAL_COST));
    setFeedbackMsg({
      text: `Bir harf açıldı (-${LETTER_REVEAL_COST} puan).`,
      tone: 'info',
    });
    inputRef.current?.focus();
  };

  const handleSkip = () => {
    if (roundFinished || questionSolved || !currentQuestion) return;
    const outcome: QuestionOutcome = {
      questionId: currentQuestion.id,
      answer: currentQuestion.answer,
      solved: false,
      revealedCount: revealedIndices.size,
      pointsEarned: 0,
    };
    advanceToNext(outcome, score);
  };

  const handleGuessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (roundFinished || questionSolved || !currentQuestion) return;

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
        text: `Harika! +${earned} puan kazandın.`,
        tone: 'success',
      });

      const outcome: QuestionOutcome = {
        questionId: currentQuestion.id,
        answer: currentQuestion.answer,
        solved: true,
        revealedCount: revealedIndices.size,
        pointsEarned: earned,
      };

      window.setTimeout(() => {
        advanceToNext(outcome, nextScore);
      }, 650);
    } else {
      setFeedbackMsg({
        text: 'Tam eşleşmedi, ipucunu tekrar oku!',
        tone: 'error',
      });
    }
  };

  const handleRestart = () => {
    setDeck(buildSoloRoundDeck());
    setCurrentIndex(0);
    setTimeLeft(SOLO_ROUND_DURATION_SECONDS);
    setScore(0);
    setGuess('');
    setRevealedIndices(new Set());
    setQuestionSolved(false);
    setFeedbackMsg(null);
    setOutcomes([]);
    setRoundFinished(false);
    setScoreSaved(false);
    startedAtRef.current = Date.now();
    sessionIdRef.current = startGameSession('solo');
  };

  const handleSaveToLeaderboard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (scoreSaved || savingScore) return;
    setSavingScore(true);
    try {
      const cleanName = nickname.trim() || 'Oyuncu';
      saveStoredDisplayName(cleanName);
      const solvedCount = outcomes.filter((o) => o.solved).length;
      const elapsed = Math.min(
        SOLO_ROUND_DURATION_SECONDS,
        SOLO_ROUND_DURATION_SECONDS - timeLeft,
      );
      await submitLeaderboardScore({
        playerId: getOrCreatePlayerId(),
        displayName: cleanName,
        mode: 'solo',
        score,
        correctCount: solvedCount,
        totalQuestions: deck.length,
        durationSeconds: elapsed,
      });
      setScoreSaved(true);
    } catch {
      // Keep UI responsive even if offline
    } finally {
      setSavingScore(false);
    }
  };

  const handleExit = () => {
    if (!roundFinished) {
      const solvedCount = outcomes.filter((o) => o.solved).length;
      finalizeAnalytics(false, score, solvedCount);
    }
    navigate('/');
  };

  const potentialPoints = currentQuestion
    ? calculateQuestionPoints(currentQuestion.answer, revealedIndices.size)
    : 0;

  if (roundFinished) {
    const solvedCount = outcomes.filter((o) => o.solved).length;
    const accuracy = Math.round((solvedCount / deck.length) * 100);

    return (
      <MobileShell className="justify-between gap-4">
        <header className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy-800/80 border border-navy-700 px-3 py-2 text-xs font-bold text-slate-200 hover:border-ice-400/50 transition"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Ana Sayfa
          </button>
          <span className="font-display text-sm font-bold text-gold-400">
            SOLO SONUCU
          </span>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center text-center gap-5">
          <div className="inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-gold-500/15 border border-gold-400/40 text-gold-400 shadow-[0_0_32px_rgba(212,175,55,0.22)]">
            <Trophy className="w-10 h-10" aria-hidden="true" />
          </div>

          <div>
            <h1 className="font-display text-3xl font-extrabold text-white">
              {timeLeft === 0 ? 'Süre Doldu!' : 'Tur Tamamlandı!'}
            </h1>
            <p className="text-sm font-semibold text-slate-300 mt-1">
              Harika bir kelime avı çıkardın.
            </p>
          </div>

          <div className="w-full grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-navy-900 border border-gold-500/30 p-3">
              <p className="text-[11px] font-bold uppercase text-slate-400">
                Toplam Puan
              </p>
              <p className="font-display text-2xl font-extrabold text-gold-400 mt-0.5">
                {score}
              </p>
            </div>
            <div className="rounded-2xl bg-navy-900 border border-ice-400/25 p-3">
              <p className="text-[11px] font-bold uppercase text-slate-400">
                Doğru
              </p>
              <p className="font-display text-2xl font-extrabold text-ice-300 mt-0.5">
                {solvedCount}/{deck.length}
              </p>
            </div>
            <div className="rounded-2xl bg-navy-900 border border-navy-700 p-3">
              <p className="text-[11px] font-bold uppercase text-slate-400">
                Başarı
              </p>
              <p className="font-display text-2xl font-extrabold text-white mt-0.5">
                %{accuracy}
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSaveToLeaderboard}
            className="w-full flex items-center gap-2 rounded-2xl bg-navy-900 border border-navy-700 p-2.5"
          >
            <label htmlFor="solo-leaderboard-name" className="sr-only">
              Sıralama için takma adın
            </label>
            <input
              id="solo-leaderboard-name"
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Takma adın..."
              maxLength={24}
              disabled={scoreSaved}
              className="flex-1 rounded-xl bg-navy-950 border border-navy-700 px-3 py-2 text-xs font-bold text-white placeholder:text-slate-500 focus:outline-none focus:border-gold-400"
            />
            <button
              type="submit"
              disabled={scoreSaved || savingScore}
              className="rounded-xl bg-ice-400/20 border border-ice-400/40 px-3.5 py-2 font-display text-xs font-extrabold text-ice-200 hover:bg-ice-400/30 disabled:opacity-60 transition"
            >
              {scoreSaved
                ? 'Kaydedildi'
                : savingScore
                  ? 'Kaydediliyor...'
                  : 'Sıralamaya Ekle'}
            </button>
          </form>

          <div className="w-full flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleRestart}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-500 to-gold-400 py-3.5 font-display text-lg font-extrabold text-navy-950 shadow-lg hover:brightness-105 active:scale-[0.99] transition"
            >
              <RotateCcw className="w-5 h-5" aria-hidden="true" />
              Tekrar Oyna
            </button>

            <button
              type="button"
              onClick={() => navigate('/leaderboard')}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-navy-800 border border-gold-500/30 py-3 font-display text-base font-bold text-gold-300 hover:border-gold-400/60 transition"
            >
              <Trophy className="w-4 h-4" aria-hidden="true" />
              Sıralamayı Gör
            </button>

            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-navy-800 border border-ice-400/30 py-3 font-display text-base font-bold text-ice-200 hover:border-ice-400/60 transition"
            >
              <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
              Geri Bildirim Gönder
            </button>
          </div>
        </main>

        <FeedbackDialog
          open={feedbackOpen}
          onClose={() => setFeedbackOpen(false)}
          mode="solo"
        />
      </MobileShell>
    );
  }

  return (
    <MobileShell className="justify-between gap-3">
      {/* Gameplay Header (Mascot intentionally hidden during active gameplay) */}
      <header className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={handleExit}
          aria-label="Ana sayfaya dön"
          className="inline-flex items-center justify-center rounded-xl bg-navy-800/80 border border-navy-700 p-2 text-slate-300 hover:text-white transition"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2 rounded-xl bg-navy-900/90 border border-navy-700 px-3 py-1.5">
          <Clock
            className={`w-4 h-4 ${
              timeLeft <= 30 ? 'text-rose-400 animate-pulse' : 'text-ice-300'
            }`}
            aria-hidden="true"
          />
          <span
            className={`font-display text-lg font-extrabold tabular-nums ${
              timeLeft <= 30 ? 'text-rose-400' : 'text-white'
            }`}
          >
            {formatTimer(timeLeft)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl bg-gold-500/15 border border-gold-400/35 px-3 py-1.5">
          <Sparkles className="w-4 h-4 text-gold-400" aria-hidden="true" />
          <span className="font-display text-lg font-extrabold tabular-nums text-gold-300">
            {score}
          </span>
        </div>
      </header>

      {/* Progress & Difficulty Bar */}
      <section className="flex items-center justify-between gap-2 rounded-2xl bg-navy-900/75 border border-navy-800 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="font-display text-sm font-extrabold text-ice-300">
            Soru {currentIndex + 1}/{deck.length}
          </span>
          <span className="rounded-full bg-navy-800 px-2 py-0.5 text-[11px] font-bold text-slate-300">
            {currentQuestion.category}
          </span>
        </div>
        <DifficultyMeter level={currentQuestion.difficulty} />
      </section>

      {/* Main Question Area */}
      <main className="flex-1 flex flex-col justify-center gap-4">
        <div className="rounded-3xl bg-navy-900/90 border border-gold-500/20 p-4 shadow-xl">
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
            <p className="text-xs font-extrabold uppercase tracking-wider text-ice-300 mb-1">
              İpucu
            </p>
            <p className="text-base font-semibold leading-snug text-slate-100">
              {currentQuestion.clue}
            </p>
          </div>
        </div>

        {/* Feedback Toast */}
        <div className="min-h-7 flex items-center justify-center">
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

        {/* Answer Form */}
        <form onSubmit={handleGuessSubmit} className="flex flex-col gap-2.5">
          <label htmlFor="solo-guess-input" className="sr-only">
            Kelime tahminin
          </label>
          <input
            ref={inputRef}
            id="solo-guess-input"
            type="text"
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            placeholder="Tahminini yaz..."
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            autoFocus
            className="w-full rounded-2xl bg-navy-950 border-2 border-navy-700 px-4 py-3.5 text-center font-display text-xl font-extrabold tracking-wider text-white placeholder:text-slate-500 focus:outline-none focus:border-gold-400 transition-colors"
          />

          <button
            type="submit"
            disabled={!guess.trim() || questionSolved}
            className="w-full rounded-2xl bg-gradient-to-r from-gold-500 to-gold-400 py-3.5 font-display text-lg font-extrabold text-navy-950 shadow-lg hover:brightness-105 disabled:opacity-45 active:scale-[0.99] transition"
          >
            Tahmin Et
          </button>
        </form>

        {/* Action Row: Harf Al (-100 puan) & Pas Geç */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleRevealLetter}
            disabled={questionSolved}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-ice-400/15 border border-ice-400/35 py-3 px-3 text-sm font-extrabold text-ice-200 hover:bg-ice-400/25 disabled:opacity-40 active:scale-[0.98] transition"
          >
            <Lightbulb className="w-4 h-4 text-ice-300" aria-hidden="true" />
            <span>Harf Al (-100 puan)</span>
          </button>

          <button
            type="button"
            onClick={handleSkip}
            disabled={questionSolved}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-navy-800/80 border border-navy-700 py-3 px-3 text-sm font-bold text-slate-300 hover:text-white disabled:opacity-40 active:scale-[0.98] transition"
          >
            <SkipForward className="w-4 h-4" aria-hidden="true" />
            <span>Pas Geç</span>
          </button>
        </div>
      </main>
    </MobileShell>
  );
}
