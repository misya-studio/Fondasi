import { ChildAvatarColor, IqroProgress, ReadingProgress, TrackId, UserProgress } from '../types/math';

export const MAX_CHILDREN_PER_ACCOUNT = 5;
export const CHILDREN_STORAGE_KEY = 'hitungceria_children_v1';
export const ACTIVE_CHILD_STORAGE_KEY = 'hitungceria_active_child_v1';

export const CHILD_AVATAR_COLORS: {
  id: ChildAvatarColor;
  label: string;
  bg: string;
  border: string;
  text: string;
  hex: string;
  hexDark: string;
}[] = [
  { id: 'sky', label: 'Biru', bg: 'bg-sky-500', border: 'border-sky-700', text: 'text-white', hex: '#0EA5E9', hexDark: '#0369A1' },
  { id: 'emerald', label: 'Hijau', bg: 'bg-emerald-500', border: 'border-emerald-700', text: 'text-white', hex: '#10B981', hexDark: '#047857' },
  { id: 'amber', label: 'Kuning', bg: 'bg-amber-400', border: 'border-amber-600', text: 'text-amber-950', hex: '#F59E0B', hexDark: '#B45309' },
  { id: 'rose', label: 'Merah Muda', bg: 'bg-rose-500', border: 'border-rose-700', text: 'text-white', hex: '#F43F5E', hexDark: '#BE123C' },
  { id: 'violet', label: 'Ungu', bg: 'bg-violet-500', border: 'border-violet-700', text: 'text-white', hex: '#8B5CF6', hexDark: '#6D28D9' },
  { id: 'teal', label: 'Toska', bg: 'bg-teal-500', border: 'border-teal-700', text: 'text-white', hex: '#14B8A6', hexDark: '#0F766E' },
];

export function getAvatarColorMeta(color: ChildAvatarColor | undefined) {
  return CHILD_AVATAR_COLORS.find((c) => c.id === color) ?? CHILD_AVATAR_COLORS[0];
}

export function getTodayDateKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export const EMPTY_READING_PROGRESS: ReadingProgress = {
  masteredLetters: [],
  masteredWords: [],
  masteredSentences: [],
  quizzesCompleted: 0,
  completedLessons: {},
};

export const EMPTY_IQRO_PROGRESS: IqroProgress = {
  masteredLetters: [],
  completedLessons: {},
};

export function createFreshProgress(activeTrack: TrackId = 'tka'): UserProgress {
  return {
    activeTrack,
    xp: 0,
    dailyXp: 0,
    dailyGoal: 50,
    lastActiveDate: getTodayDateKey(),
    streak: 1,
    hearts: 5,
    maxHearts: 5,
    perfectLessons: 0,
    soundEnabled: true,
    voiceEnabled: true,
    completedLessons: {},
    readingProgress: {
      masteredLetters: [],
      masteredWords: [],
      masteredSentences: [],
      quizzesCompleted: 0,
      completedLessons: {},
    },
    iqroProgress: {
      masteredLetters: [],
      completedLessons: {},
    },
  };
}

export function normalizeProgress(raw: Partial<UserProgress> | undefined, fallbackTrack: TrackId = 'tka'): UserProgress {
  const base = createFreshProgress(raw?.activeTrack ?? fallbackTrack);
  if (!raw) return base;
  return {
    ...base,
    ...raw,
    activeTrack: raw.activeTrack ?? base.activeTrack,
    xp: Math.max(0, Math.round(raw.xp ?? 0)),
    dailyXp: Math.max(0, Math.round(raw.dailyXp ?? 0)),
    dailyGoal: Math.max(10, Math.round(raw.dailyGoal ?? 50)),
    lastActiveDate: raw.lastActiveDate ?? base.lastActiveDate,
    streak: Math.max(0, Math.round(raw.streak ?? 1)),
    hearts: Math.max(0, Math.min(10, Math.round(raw.hearts ?? 5))),
    maxHearts: Math.max(1, Math.min(10, Math.round(raw.maxHearts ?? 5))),
    perfectLessons: Math.max(0, Math.round(raw.perfectLessons ?? 0)),
    soundEnabled: raw.soundEnabled ?? true,
    voiceEnabled: raw.voiceEnabled ?? true,
    completedLessons: raw.completedLessons ?? {},
    readingProgress: {
      masteredLetters: raw.readingProgress?.masteredLetters ?? [],
      masteredWords: raw.readingProgress?.masteredWords ?? [],
      masteredSentences: raw.readingProgress?.masteredSentences ?? [],
      quizzesCompleted: Math.max(0, Math.round(raw.readingProgress?.quizzesCompleted ?? 0)),
      completedLessons: raw.readingProgress?.completedLessons ?? {},
    },
    iqroProgress: {
      masteredLetters: raw.iqroProgress?.masteredLetters ?? [],
      completedLessons: raw.iqroProgress?.completedLessons ?? {},
    },
  };
}

function sanitizeLessonMap(
  raw: Record<string, { stars?: number; bestAccuracy?: number; completedCount?: number; lastCompletedAt?: string }> | undefined,
  maxEntries = 250
): Record<string, { stars: 1 | 2 | 3; bestAccuracy: number; completedCount: number; lastCompletedAt: string }> {
  const out: Record<string, { stars: 1 | 2 | 3; bestAccuracy: number; completedCount: number; lastCompletedAt: string }> = {};
  if (!raw || typeof raw !== 'object') return out;
  const entries = Object.entries(raw).slice(0, maxEntries);
  for (const [k, v] of entries) {
    if (!k || !v || typeof v !== 'object') continue;
    const rawStars = Number.isFinite(v.stars) ? Math.round(v.stars as number) : 1;
    const stars = (rawStars <= 1 ? 1 : rawStars >= 3 ? 3 : 2) as 1 | 2 | 3;
    const bestAccuracy = Number.isFinite(v.bestAccuracy)
      ? Math.max(0, Math.min(100, Math.round(v.bestAccuracy as number)))
      : 0;
    const completedCount = Number.isFinite(v.completedCount)
      ? Math.max(1, Math.round(v.completedCount as number))
      : 1;
    const lastCompletedAt =
      typeof v.lastCompletedAt === 'string' && v.lastCompletedAt.length > 0
        ? v.lastCompletedAt.slice(0, 40)
        : new Date().toISOString();
    out[k] = { stars, bestAccuracy, completedCount, lastCompletedAt };
  }
  return out;
}

function sanitizeStringArray(raw: unknown, maxLen = 200): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === 'string' && item.length > 0)
    .slice(0, maxLen);
}

export function sanitizeProgressPayload(p: UserProgress): Record<string, unknown> {
  const safeTrack: TrackId =
    p.activeTrack === 'tkb' || p.activeTrack === 'sd1' ? p.activeTrack : 'tka';
  return {
    activeTrack: safeTrack,
    xp: Number.isFinite(p.xp) ? Math.max(0, Math.min(10000000, Math.round(p.xp))) : 0,
    dailyXp: Number.isFinite(p.dailyXp) ? Math.max(0, Math.min(100000, Math.round(p.dailyXp))) : 0,
    dailyGoal: Number.isFinite(p.dailyGoal) ? Math.max(10, Math.min(1000, Math.round(p.dailyGoal))) : 50,
    lastActiveDate: String(p.lastActiveDate || getTodayDateKey()).slice(0, 20),
    streak: Number.isFinite(p.streak) ? Math.max(0, Math.min(10000, Math.round(p.streak))) : 0,
    hearts: Number.isFinite(p.hearts) ? Math.max(0, Math.min(10, Math.round(p.hearts))) : 5,
    maxHearts: Number.isFinite(p.maxHearts) ? Math.max(1, Math.min(10, Math.round(p.maxHearts))) : 5,
    perfectLessons: Number.isFinite(p.perfectLessons)
      ? Math.max(0, Math.min(100000, Math.round(p.perfectLessons)))
      : 0,
    soundEnabled: Boolean(p.soundEnabled),
    voiceEnabled: Boolean(p.voiceEnabled),
    completedLessons: sanitizeLessonMap(p.completedLessons, 250),
    readingProgress: {
      masteredLetters: sanitizeStringArray(p.readingProgress?.masteredLetters, 100),
      masteredWords: sanitizeStringArray(p.readingProgress?.masteredWords, 200),
      masteredSentences: sanitizeStringArray(p.readingProgress?.masteredSentences, 200),
      quizzesCompleted: Number.isFinite(p.readingProgress?.quizzesCompleted)
        ? Math.max(0, Math.round(p.readingProgress?.quizzesCompleted as number))
        : 0,
      completedLessons: sanitizeLessonMap(p.readingProgress?.completedLessons, 120),
    },
    iqroProgress: {
      masteredLetters: sanitizeStringArray(p.iqroProgress?.masteredLetters, 60),
      completedLessons: sanitizeLessonMap(p.iqroProgress?.completedLessons, 120),
    },
  };
}

export function createChildId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `child_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  }
  return `child_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function getChildInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'A';
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return trimmed.slice(0, 2).toUpperCase();
}
