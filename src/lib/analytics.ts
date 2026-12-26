export type DevicePlatform = 'iOS' | 'Android' | 'Desktop';

export type TrackedMode = 'solo' | 'duel' | 'explorer' | 'daily' | 'practice';

export interface SessionRecord {
  id: string;
  mode: TrackedMode;
  platform: DevicePlatform;
  isXInAppBrowser: boolean;
  startedAt: string;
  endedAt?: string;
  durationSeconds: number;
  completed: boolean;
  score: number;
  correctCount: number;
  totalQuestions: number;
}

export interface FeedbackNote {
  id: string;
  createdAt: string;
  platform: DevicePlatform;
  isXInAppBrowser: boolean;
  mode: TrackedMode | 'general';
  rating: number;
  note: string;
}

export interface AnalyticsSnapshot {
  sessions: SessionRecord[];
  feedback: FeedbackNote[];
}

const STORAGE_KEY = 'satori_kelime_avi_analytics_v1';

export function detectDevicePlatform(): DevicePlatform {
  if (typeof navigator === 'undefined') return 'Desktop';
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/i.test(ua)) return 'iOS';
  if (/Android/i.test(ua)) return 'Android';
  return 'Desktop';
}

export function detectXInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Twitter|TwitterAndroid|Twitter for iPhone|X-App/i.test(ua);
}

function readStore(): AnalyticsSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { sessions: [], feedback: [] };
    const parsed = JSON.parse(raw) as Partial<AnalyticsSnapshot>;
    return {
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      feedback: Array.isArray(parsed.feedback) ? parsed.feedback : [],
    };
  } catch {
    return { sessions: [], feedback: [] };
  }
}

function writeStore(snapshot: AnalyticsSnapshot): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors in private browsing modes
  }
}

export function startGameSession(mode: TrackedMode): string {
  const id = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const store = readStore();
  const record: SessionRecord = {
    id,
    mode,
    platform: detectDevicePlatform(),
    isXInAppBrowser: detectXInAppBrowser(),
    startedAt: new Date().toISOString(),
    durationSeconds: 0,
    completed: false,
    score: 0,
    correctCount: 0,
    totalQuestions: 14,
  };
  store.sessions.unshift(record);
  writeStore({
    ...store,
    sessions: store.sessions.slice(0, 500),
  });
  return id;
}

export function finishGameSession(
  sessionId: string,
  payload: {
    durationSeconds: number;
    completed: boolean;
    score: number;
    correctCount: number;
    totalQuestions: number;
  },
): void {
  const store = readStore();
  const idx = store.sessions.findIndex((s) => s.id === sessionId);
  if (idx === -1) return;

  store.sessions[idx] = {
    ...store.sessions[idx],
    endedAt: new Date().toISOString(),
    durationSeconds: Math.max(0, Math.round(payload.durationSeconds)),
    completed: payload.completed,
    score: payload.score,
    correctCount: payload.correctCount,
    totalQuestions: payload.totalQuestions,
  };
  writeStore(store);
}

export function submitFeedbackNote(input: {
  mode: TrackedMode | 'general';
  rating: number;
  note: string;
}): FeedbackNote | null {
  const trimmed = input.note.trim();
  if (!trimmed) return null;

  const store = readStore();
  const entry: FeedbackNote = {
    id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    platform: detectDevicePlatform(),
    isXInAppBrowser: detectXInAppBrowser(),
    mode: input.mode,
    rating: Math.min(5, Math.max(1, input.rating)),
    note: trimmed,
  };
  store.feedback.unshift(entry);
  writeStore({
    ...store,
    feedback: store.feedback.slice(0, 200),
  });
  return entry;
}

export function getAnalyticsSnapshot(): AnalyticsSnapshot {
  return readStore();
}

export function computeKpiSummary(snapshot: AnalyticsSnapshot) {
  const totalSessions = snapshot.sessions.length;
  const completedSessions = snapshot.sessions.filter((s) => s.completed).length;
  const completionRate =
    totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0;

  const finishedWithDuration = snapshot.sessions.filter((s) => s.durationSeconds > 0);
  const avgDurationSeconds =
    finishedWithDuration.length > 0
      ? Math.round(
          finishedWithDuration.reduce((sum, s) => sum + s.durationSeconds, 0) /
            finishedWithDuration.length,
        )
      : 0;

  const avgScore =
    completedSessions > 0
      ? Math.round(
          snapshot.sessions
            .filter((s) => s.completed)
            .reduce((sum, s) => sum + s.score, 0) / completedSessions,
        )
      : 0;

  const xInAppCount = snapshot.sessions.filter((s) => s.isXInAppBrowser).length;
  const platformCounts: Record<DevicePlatform, number> = {
    iOS: 0,
    Android: 0,
    Desktop: 0,
  };
  for (const s of snapshot.sessions) {
    platformCounts[s.platform] = (platformCounts[s.platform] || 0) + 1;
  }

  return {
    totalSessions,
    completedSessions,
    completionRate,
    avgDurationSeconds,
    avgScore,
    xInAppCount,
    platformCounts,
    feedbackCount: snapshot.feedback.length,
  };
}

export function clearAnalyticsData(): void {
  writeStore({ sessions: [], feedback: [] });
}
