import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  Compass,
  Dumbbell,
  Loader2,
  MessageSquarePlus,
  Play,
  Plus,
  Shuffle,
  Swords,
  Trophy,
} from 'lucide-react';
import { FeedbackDialog } from '../components/FeedbackDialog';
import { MascotSlot } from '../components/MascotSlot';
import { MobileShell } from '../components/MobileShell';
import { toTurkishUpper } from '../game/turkish';
import {
  createDuelRoom,
  findOrCreateQuickMatch,
  getStoredDisplayName,
  joinDuelRoom,
} from '../lib/duelService';

export function Home() {
  const navigate = useNavigate();
  const [roomCode, setRoomCode] = useState('WR-');
  const [displayName, setDisplayName] = useState(() => getStoredDisplayName());
  const [duelBusy, setDuelBusy] = useState(false);
  const [modeNotice, setModeNotice] = useState<string | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const handleRoomInput = (value: string) => {
    const cleaned = toTurkishUpper(value).replace(/[^A-Z0-9-]/g, '');
    if (!cleaned.startsWith('WR-')) {
      const suffix = cleaned.replace(/^WR-?/, '');
      setRoomCode(`WR-${suffix.slice(0, 6)}`);
      return;
    }
    setRoomCode(`WR-${cleaned.slice(3, 9)}`);
  };

  const handleJoinDuel = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = roomCode.trim();
    if (code.length < 7) {
      setModeNotice(
        'Düello odasına katılmak için WR-XXXX formatında geçerli bir oda kodu gir.',
      );
      return;
    }

    setDuelBusy(true);
    setModeNotice(null);
    try {
      const { room } = await joinDuelRoom(code, displayName || 'Oyuncu');
      navigate(`/play/duel/${room.room_code}`);
    } catch (err) {
      setModeNotice(
        err instanceof Error ? err.message : 'Odaya katılırken hata oluştu.',
      );
    } finally {
      setDuelBusy(false);
    }
  };

  const handleCreateRoom = async () => {
    setDuelBusy(true);
    setModeNotice(null);
    try {
      const { room } = await createDuelRoom(displayName || 'Oyuncu');
      navigate(`/play/duel/${room.room_code}`);
    } catch (err) {
      setModeNotice(
        err instanceof Error ? err.message : 'Oda oluşturulurken hata oluştu.',
      );
    } finally {
      setDuelBusy(false);
    }
  };

  const handleQuickMatch = async () => {
    setDuelBusy(true);
    setModeNotice(null);
    try {
      const { room } = await findOrCreateQuickMatch(displayName || 'Oyuncu');
      navigate(`/play/duel/${room.room_code}`);
    } catch (err) {
      setModeNotice(
        err instanceof Error ? err.message : 'Hızlı eşleşme başlatılamadı.',
      );
    } finally {
      setDuelBusy(false);
    }
  };

  const handleComingSoon = (modeName: string) => {
    setModeNotice(
      `${modeName} modu çok yakında! Şu an Solo ve Düello modlarını tam özellikleriyle oynayabilirsin.`,
    );
  };

  return (
    <MobileShell className="justify-between gap-2.5">
      {/* Top Bar */}
      <header className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-gold-400 shadow-[0_0_10px_#E5C158]" />
          <span className="text-xs font-extrabold tracking-[0.2em] text-gold-300 uppercase">
            TÜRKÇE KELİME OYUNU
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            to="/leaderboard"
            aria-label="Sıralama tablosu"
            className="inline-flex items-center justify-center rounded-xl bg-navy-800/80 border border-navy-700/80 p-2 text-gold-400 hover:border-gold-400/50 transition-colors"
          >
            <Trophy className="w-4 h-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setFeedbackOpen(true)}
            aria-label="Geri bildirim gönder"
            className="inline-flex items-center justify-center rounded-xl bg-navy-800/80 border border-navy-700/80 p-2 text-ice-300 hover:border-ice-400/50 transition-colors"
          >
            <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
          </button>
          <Link
            to="/admin"
            aria-label="Yönetici KPI paneli"
            className="inline-flex items-center justify-center rounded-xl bg-navy-800/80 border border-navy-700/80 p-2 text-slate-300 hover:border-ice-400/50 transition-colors"
          >
            <BarChart3 className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* Hero Title + Mascot Slot */}
      <section className="flex flex-col items-center text-center">
        <h1 className="font-display text-4xl font-extrabold tracking-tight text-white leading-none">
          SATORI
        </h1>
        <p className="font-display text-lg font-bold tracking-[0.22em] text-gold-400 mt-0.5">
          KELİME AVI
        </p>

        <div className="mt-1.5">
          <MascotSlot />
        </div>
      </section>

      {/* Mode Buttons */}
      <main className="flex flex-col gap-2.5">
        {/* Primary Solo Mode */}
        <button
          type="button"
          onClick={() => navigate('/play/solo')}
          className="group relative w-full rounded-2xl bg-gradient-to-r from-gold-500 via-gold-400 to-gold-500 p-3.5 text-left text-navy-950 shadow-[0_10px_30px_rgba(212,175,55,0.28)] hover:brightness-105 active:scale-[0.99] transition"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="inline-block rounded-full bg-navy-950/15 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider">
                Ana Mod
              </span>
              <h2 className="font-display text-2xl font-extrabold leading-tight mt-0.5">
                Solo
              </h2>
              <p className="text-xs font-bold text-navy-950/80">
                14 soru · 4 dakika · Harf al (-100 puan)
              </p>
            </div>
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-navy-950 text-gold-400 shadow-md group-hover:scale-105 transition-transform">
              <Play className="w-5 h-5 fill-current" aria-hidden="true" />
            </span>
          </div>
        </button>

        {/* Duel Mode (Exclusive Purple Accent + Live WR- Room Support) */}
        <form
          onSubmit={handleJoinDuel}
          className="rounded-2xl bg-gradient-to-br from-duel-600/25 via-navy-900 to-navy-900 border border-duel-500/45 p-3.5 shadow-[0_8px_24px_rgba(147,51,234,0.16)] space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-duel-600/30 text-duel-400 border border-duel-500/40">
                <Swords className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-extrabold text-white leading-none">
                  Düello
                </h2>
                <p className="text-[11px] font-semibold text-duel-400/90 mt-0.5">
                  WR- oda koduyla gerçek zamanlı yarış
                </p>
              </div>
            </div>
            <span className="rounded-full bg-emerald-500/20 border border-emerald-400/35 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
              Canlı
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2">
            <label htmlFor="player-nickname" className="sr-only">
              Takma adın
            </label>
            <input
              id="player-nickname"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Takma adın (isteğe bağlı)"
              maxLength={24}
              className="w-full rounded-xl bg-navy-950/80 border border-duel-500/30 px-3 py-2 text-xs font-bold text-white placeholder:text-slate-500 focus:outline-none focus:border-duel-400"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="duel-room-code" className="sr-only">
              Düello Oda Kodu
            </label>
            <input
              id="duel-room-code"
              type="text"
              value={roomCode}
              onChange={(e) => handleRoomInput(e.target.value)}
              placeholder="WR-4829"
              maxLength={9}
              className="flex-1 rounded-xl bg-navy-950/90 border border-duel-500/40 px-3 py-2 font-display text-sm font-bold tracking-widest text-white placeholder:text-slate-500 focus:outline-none focus:border-duel-400"
            />
            <button
              type="submit"
              disabled={duelBusy}
              className="rounded-xl bg-duel-600 hover:bg-duel-500 disabled:opacity-50 px-3.5 py-2 font-display text-sm font-extrabold text-white shadow-md active:scale-[0.98] transition"
            >
              Odaya Gir
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={duelBusy}
              onClick={handleCreateRoom}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-duel-600/25 border border-duel-500/40 py-2 px-2.5 text-xs font-extrabold text-duel-300 hover:bg-duel-600/40 disabled:opacity-50 transition"
            >
              {duelBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>WR- Oda Kur</span>
            </button>
            <button
              type="button"
              disabled={duelBusy}
              onClick={handleQuickMatch}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-950/80 border border-duel-500/35 py-2 px-2.5 text-xs font-extrabold text-white hover:border-duel-400 disabled:opacity-50 transition"
            >
              <Shuffle className="w-3.5 h-3.5 text-duel-400" aria-hidden="true" />
              <span>Hızlı Eşleş</span>
            </button>
          </div>
        </form>

        {/* Secondary Modes Grid */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => handleComingSoon('Kaşif')}
            className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-navy-900/90 border border-ice-400/20 p-2.5 text-center hover:border-ice-400/50 active:scale-[0.98] transition"
          >
            <Compass className="w-4 h-4 text-ice-400" aria-hidden="true" />
            <span className="font-display text-xs font-bold text-white leading-tight">
              Kaşif
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleComingSoon('Günün Kelimesi')}
            className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-navy-900/90 border border-gold-500/25 p-2.5 text-center hover:border-gold-400/55 active:scale-[0.98] transition"
          >
            <Calendar className="w-4 h-4 text-gold-400" aria-hidden="true" />
            <span className="font-display text-xs font-bold text-white leading-tight">
              Günün Kelimesi
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleComingSoon('Antrenman')}
            className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-navy-900/90 border border-ice-400/20 p-2.5 text-center hover:border-ice-400/50 active:scale-[0.98] transition"
          >
            <Dumbbell className="w-4 h-4 text-ice-300" aria-hidden="true" />
            <span className="font-display text-xs font-bold text-white leading-tight">
              Antrenman
            </span>
          </button>
        </div>

        {/* Inline Notice Banner */}
        {modeNotice && (
          <div
            role="status"
            className="animate-pop-in rounded-2xl bg-navy-800/90 border border-ice-400/35 px-3.5 py-2.5 text-xs font-semibold text-ice-200 flex items-start justify-between gap-2"
          >
            <span>{modeNotice}</span>
            <button
              type="button"
              onClick={() => setModeNotice(null)}
              className="text-ice-300 font-bold shrink-0 px-1"
              aria-label="Bildirimi kapat"
            >
              Tamam
            </button>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="text-center pt-0.5">
        <p className="text-[11px] font-semibold text-slate-400">
          Satori: Kelime Avı · Faz 2 Canlı Düello
        </p>
      </footer>

      <FeedbackDialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </MobileShell>
  );
}
