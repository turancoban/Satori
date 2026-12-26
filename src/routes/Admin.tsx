import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  MessageSquare,
  Monitor,
  RefreshCw,
  Smartphone,
  Star,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import {
  clearAnalyticsData,
  computeKpiSummary,
  detectDevicePlatform,
  detectXInAppBrowser,
  getAnalyticsSnapshot,
} from '../lib/analytics';

const ADMIN_PIN = import.meta.env.VITE_ADMIN_PIN || '1923';

export function Admin() {
  const navigate = useNavigate();
  const [pinInput, setPinInput] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [pinError, setPinError] = useState(false);
  const [snapshot, setSnapshot] = useState(() => getAnalyticsSnapshot());

  const kpi = computeKpiSummary(snapshot);
  const currentPlatform = detectDevicePlatform();
  const currentXBrowser = detectXInAppBrowser();

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setUnlocked(true);
      setPinError(false);
      setSnapshot(getAnalyticsSnapshot());
    } else {
      setPinError(true);
    }
  };

  const handleRefresh = () => {
    setSnapshot(getAnalyticsSnapshot());
  };

  const handleClear = () => {
    clearAnalyticsData();
    setSnapshot(getAnalyticsSnapshot());
  };

  if (!unlocked) {
    return (
      <MobileShell className="justify-between">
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
            YÖNETİCİ PANELİ
          </span>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center">
          <form
            onSubmit={handlePinSubmit}
            className="w-full rounded-3xl bg-navy-900 border border-gold-500/30 p-6 text-center shadow-2xl space-y-4"
          >
            <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gold-500/15 border border-gold-400/35 text-gold-400">
              <Lock className="w-7 h-7" aria-hidden="true" />
            </div>

            <div>
              <h1 className="font-display text-2xl font-extrabold text-white">
                PIN Doğrulaması
              </h1>
              <p className="text-xs font-semibold text-slate-400 mt-1">
                KPI ve beta geri bildirimlerini görmek için yönetici PIN kodunu gir.
              </p>
            </div>

            <div>
              <label htmlFor="admin-pin-input" className="sr-only">
                Yönetici PIN kodu
              </label>
              <input
                id="admin-pin-input"
                type="password"
                inputMode="numeric"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setPinError(false);
                }}
                placeholder="••••"
                autoFocus
                className="w-full rounded-2xl bg-navy-950 border-2 border-navy-700 px-4 py-3 text-center font-display text-2xl font-extrabold tracking-[0.4em] text-white placeholder:text-slate-600 focus:outline-none focus:border-gold-400"
              />
              {pinError && (
                <p role="alert" className="mt-2 text-xs font-bold text-rose-400">
                  Hatalı PIN kodu. Tekrar dene.
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full rounded-2xl bg-gradient-to-r from-gold-500 to-gold-400 py-3 font-display text-lg font-extrabold text-navy-950 shadow-lg hover:brightness-105 active:scale-[0.99] transition"
            >
              Giriş Yap
            </button>
          </form>
        </main>

        <footer className="text-center pb-1">
          <p className="text-[11px] font-semibold text-slate-500">
            Yerel Analitik Deposu (localStorage)
          </p>
        </footer>
      </MobileShell>
    );
  }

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
        <h1 className="font-display text-lg font-extrabold text-gold-400">
          KPI Paneli
        </h1>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleRefresh}
            aria-label="Verileri yenile"
            className="inline-flex items-center justify-center rounded-xl bg-navy-800 border border-navy-700 p-2 text-ice-300 hover:border-ice-400/50 transition"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            aria-label="Analitik verilerini temizle"
            className="inline-flex items-center justify-center rounded-xl bg-navy-800 border border-navy-700 p-2 text-rose-400 hover:border-rose-400/50 transition"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Current Session Context Badge */}
      <div className="rounded-2xl bg-navy-900/80 border border-ice-400/25 px-3.5 py-2.5 flex items-center justify-between text-xs">
        <span className="font-bold text-slate-300">
          Mevcut Cihaz: <strong className="text-ice-300">{currentPlatform}</strong>
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 font-extrabold ${
            currentXBrowser
              ? 'bg-ice-400/20 text-ice-200'
              : 'bg-navy-800 text-slate-400'
          }`}
        >
          {currentXBrowser ? 'X Uygulama İçi Tarayıcı' : 'Standart Tarayıcı'}
        </span>
      </div>

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-navy-900 border border-navy-700 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400">
            <TrendingUp className="w-4 h-4 text-gold-400" aria-hidden="true" />
            <span>Toplam Oturum</span>
          </div>
          <p className="font-display text-3xl font-extrabold text-white mt-1">
            {kpi.totalSessions}
          </p>
        </div>

        <div className="rounded-2xl bg-navy-900 border border-navy-700 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            <span>Tamamlanma</span>
          </div>
          <p className="font-display text-3xl font-extrabold text-emerald-300 mt-1">
            %{kpi.completionRate}
          </p>
        </div>

        <div className="rounded-2xl bg-navy-900 border border-navy-700 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400">
            <Clock className="w-4 h-4 text-ice-300" aria-hidden="true" />
            <span>Ort. Süre</span>
          </div>
          <p className="font-display text-3xl font-extrabold text-ice-300 mt-1">
            {kpi.avgDurationSeconds} sn
          </p>
        </div>

        <div className="rounded-2xl bg-navy-900 border border-navy-700 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400">
            <Star className="w-4 h-4 text-gold-400" aria-hidden="true" />
            <span>Ort. Puan</span>
          </div>
          <p className="font-display text-3xl font-extrabold text-gold-400 mt-1">
            {kpi.avgScore}
          </p>
        </div>
      </section>

      {/* Platform & X/Twitter Breakdown */}
      <section className="rounded-2xl bg-navy-900 border border-navy-700 p-4 space-y-3">
        <h2 className="font-display text-base font-extrabold text-white">
          Cihaz ve Tarayıcı Dağılımı
        </h2>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-navy-950/80 border border-navy-800 p-2.5">
            <Smartphone className="w-4 h-4 text-ice-300 mx-auto" aria-hidden="true" />
            <p className="text-[11px] font-bold text-slate-400 mt-1">iOS</p>
            <p className="font-display text-lg font-extrabold text-white">
              {kpi.platformCounts.iOS}
            </p>
          </div>
          <div className="rounded-xl bg-navy-950/80 border border-navy-800 p-2.5">
            <Smartphone className="w-4 h-4 text-emerald-300 mx-auto" aria-hidden="true" />
            <p className="text-[11px] font-bold text-slate-400 mt-1">Android</p>
            <p className="font-display text-lg font-extrabold text-white">
              {kpi.platformCounts.Android}
            </p>
          </div>
          <div className="rounded-xl bg-navy-950/80 border border-navy-800 p-2.5">
            <Monitor className="w-4 h-4 text-gold-400 mx-auto" aria-hidden="true" />
            <p className="text-[11px] font-bold text-slate-400 mt-1">Masaüstü</p>
            <p className="font-display text-lg font-extrabold text-white">
              {kpi.platformCounts.Desktop}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-navy-950/70 border border-navy-800 px-3 py-2 text-xs">
          <span className="font-bold text-slate-300">
            X / Twitter Uygulama İçi Tarayıcı
          </span>
          <span className="font-display text-base font-extrabold text-ice-300">
            {kpi.xInAppCount}
          </span>
        </div>
      </section>

      {/* Feedback Notes */}
      <section className="rounded-2xl bg-navy-900 border border-navy-700 p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-gold-400" aria-hidden="true" />
            <h2 className="font-display text-base font-extrabold text-white">
              Geri Bildirim Notları ({kpi.feedbackCount})
            </h2>
          </div>
        </div>

        {snapshot.feedback.length === 0 ? (
          <p className="text-xs font-semibold text-slate-400 py-3 text-center">
            Henüz geri bildirim notu eklenmedi.
          </p>
        ) : (
          <ul className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {snapshot.feedback.map((item) => (
              <li
                key={item.id}
                className="rounded-xl bg-navy-950/80 border border-navy-800 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-bold text-gold-400">
                    {'★'.repeat(item.rating)}
                  </span>
                  <span>
                    {item.platform}
                    {item.isXInAppBrowser ? ' · X Tarayıcısı' : ''}
                  </span>
                </div>
                <p className="text-slate-100 font-semibold leading-snug">
                  {item.note}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </MobileShell>
  );
}
