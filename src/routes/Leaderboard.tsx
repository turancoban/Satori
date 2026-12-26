import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Medal, RefreshCw, Swords, Trophy } from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import {
  fetchLeaderboard,
  type LeaderboardEntry,
} from '../lib/leaderboardService';

export function Leaderboard() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<'all' | 'solo' | 'duel'>('all');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchLeaderboard(filter, 30);
      setEntries(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Sıralama verileri alınamadı.',
      );
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    let active = true;
    fetchLeaderboard(filter, 30)
      .then((data) => {
        if (!active) return;
        setEntries(data);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'Sıralama verileri alınamadı.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter]);

  return (
    <MobileShell className="gap-4">
      <header className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 rounded-xl bg-navy-800/80 border border-navy-700 px-3 py-2 text-xs font-bold text-slate-200 hover:border-ice-400/50 transition"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Ana Sayfa
        </button>

        <h1 className="font-display text-xl font-extrabold text-gold-400">
          Sıralama
        </h1>

        <button
          type="button"
          onClick={() => void load()}
          aria-label="Sıralamayı yenile"
          className="inline-flex items-center justify-center rounded-xl bg-navy-800 border border-navy-700 p-2 text-ice-300"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
        </button>
      </header>

      {/* Mode Filter Tabs */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl bg-navy-900 p-1.5 border border-navy-800">
        {(
          [
            { id: 'all', label: 'Tümü' },
            { id: 'solo', label: 'Solo' },
            { id: 'duel', label: 'Düello' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-xl py-2 font-display text-sm font-extrabold transition ${
              filter === tab.id
                ? tab.id === 'duel'
                  ? 'bg-duel-600 text-white shadow'
                  : 'bg-gold-500 text-navy-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Leaderboard List */}
      <main className="flex-1 flex flex-col gap-2.5 pb-2">
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-12">
            <Loader2 className="w-7 h-7 text-gold-400 animate-spin" aria-hidden="true" />
            <p className="mt-2 text-xs font-bold text-slate-400">
              Sıralama yükleniyor...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-rose-500/15 border border-rose-400/30 p-4 text-center text-xs font-bold text-rose-300">
            {error}
          </div>
        ) : entries.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12 gap-2">
            <Trophy className="w-10 h-10 text-gold-400/60" aria-hidden="true" />
            <p className="text-sm font-bold text-slate-300">
              Henüz kayıtlı skor yok.
            </p>
            <p className="text-xs text-slate-400">
              İlk skoru sen kaydetmek için Solo veya Düello oyna!
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {entries.map((entry, idx) => {
              const rank = idx + 1;
              return (
                <li
                  key={entry.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 ${
                    rank === 1
                      ? 'bg-gold-500/15 border-gold-400/45'
                      : rank <= 3
                        ? 'bg-navy-900 border-ice-400/30'
                        : 'bg-navy-900/75 border-navy-800'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-display text-sm font-extrabold ${
                        rank === 1
                          ? 'bg-gold-400 text-navy-950'
                          : rank === 2
                            ? 'bg-slate-200 text-navy-950'
                            : rank === 3
                              ? 'bg-amber-600 text-white'
                              : 'bg-navy-800 text-slate-300'
                      }`}
                    >
                      {rank <= 3 ? (
                        <Medal className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        rank
                      )}
                    </span>

                    <div className="min-w-0">
                      <p className="font-display text-base font-bold text-white truncate">
                        {entry.display_name}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-400">
                        <span
                          className={`inline-flex items-center gap-1 ${
                            entry.mode === 'duel'
                              ? 'text-duel-400'
                              : 'text-ice-300'
                          }`}
                        >
                          {entry.mode === 'duel' && (
                            <Swords className="w-3 h-3" aria-hidden="true" />
                          )}
                          {entry.mode === 'duel' ? 'Düello' : 'Solo'}
                        </span>
                        <span>·</span>
                        <span>
                          {entry.correct_count}/{entry.total_questions} doğru
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-display text-xl font-extrabold text-gold-400">
                      {entry.score}
                    </p>
                    <p className="text-[10px] font-bold text-slate-400">puan</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </MobileShell>
  );
}
