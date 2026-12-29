import { type ComponentType, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Calculator,
  ClipboardCheck,
  ExternalLink,
  Flame,
  Heart,
  Home,
  Languages,
  Loader2,
  LogIn,
  ShieldCheck,
  Star,
  User as UserIcon,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { AuthModal } from './components/AuthModal';
import { BrandLogo } from './components/BrandLogo';
import { ChildProfileModal } from './components/ChildProfileModal';
import { ConnectionRefreshButton } from './components/ConnectionRefreshButton';
import { DeviceLimitModal } from './components/DeviceLimitModal';
import { IqroArabicIcon } from './components/IqroArabicIcon';
import { IqroLessonPlayer } from './components/IqroLessonPlayer';
import { IqroPanel } from './components/IqroPanel';
import { LandingPage } from './components/LandingPage';
import { LearningPath } from './components/LearningPath';
import { LegalModal } from './components/LegalModal';
import { LessonPlayer } from './components/LessonPlayer';
import { MobileAccountSheet } from './components/MobileAccountSheet';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ParentDashboard } from './components/ParentDashboard';
import { PaywallModal } from './components/PaywallModal';
import { PhonicsLessonPlayer } from './components/PhonicsLessonPlayer';
import { PracticeHub } from './components/PracticeHub';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ReadingPanel } from './components/ReadingPanel';
import { RightPanel } from './components/RightPanel';
import { VerifyEmailModal } from './components/VerifyEmailModal';
import { useAuth } from './contexts/AuthContext';
import { getUnitsByTrack, generateQuickPractice, QuickPracticeMode } from './data/curriculum';
import { IQRO_UNITS, IqroLessonNode } from './data/iqroCurriculum';
import { PHONICS_UNITS, PhonicsLessonNode } from './data/phonicsCurriculum';
import {
  IqroProgress,
  LessonCompletion,
  LessonNode,
  MathQuestion,
  NavTab,
  ReadingProgress,
  TrackId,
  UserProgress,
} from './types/math';
import {
  isIqroLessonUnlocked,
  isMathUnitUnlocked,
  isPhonicsLessonUnlocked,
} from './utils/access';
import { useEnglishShortcut } from './hooks/useEnglishShortcut';
import { getAvatarColorMeta, getChildInitials, normalizeProgress } from './utils/children';
import {
  buildIqroUnitReviewLesson,
  buildMathUnitReviewLesson,
  buildPhonicsUnitReviewLesson,
  getIqroSequentialLockReason,
  getMathSequentialLockReason,
  getPhonicsSequentialLockReason,
  isLastRegularLessonInUnit,
  isReviewLessonId,
  isReviewPassed,
} from './utils/progression';
import { isInstalledPWA } from './utils/lockInstalledZoom';
import { triggerHaptic } from './utils/haptics';
import { playClickSound } from './utils/sound';

const STORAGE_KEY = 'hitungceria_progress_v1';

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const DEFAULT_READING_PROGRESS: ReadingProgress = {
  masteredLetters: [],
  masteredWords: [],
  masteredSentences: [],
  quizzesCompleted: 0,
  completedLessons: {},
};

const DEFAULT_IQRO_PROGRESS: IqroProgress = {
  masteredLetters: [],
  completedLessons: {},
};

const DEFAULT_PROGRESS: UserProgress = {
  activeTrack: 'tka',
  xp: 0,
  dailyXp: 0,
  dailyGoal: 50,
  lastActiveDate: getTodayKey(),
  streak: 1,
  hearts: 5,
  maxHearts: 5,
  perfectLessons: 0,
  soundEnabled: true,
  voiceEnabled: true,
  completedLessons: {},
  readingProgress: DEFAULT_READING_PROGRESS,
  iqroProgress: DEFAULT_IQRO_PROGRESS,
};

function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    const today = getTodayKey();
    const lastDate = parsed.lastActiveDate ?? today;
    const isSameDay = lastDate === today;
    const isYesterday = lastDate === getYesterdayKey();
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      dailyXp: isSameDay ? (parsed.dailyXp ?? 0) : 0,
      streak: isSameDay ? (parsed.streak ?? 1) : isYesterday ? (parsed.streak ?? 0) + 1 : 1,
      lastActiveDate: today,
      readingProgress: {
        ...DEFAULT_READING_PROGRESS,
        ...(parsed.readingProgress ?? {}),
        completedLessons: parsed.readingProgress?.completedLessons ?? {},
      },
      iqroProgress: {
        ...DEFAULT_IQRO_PROGRESS,
        ...(parsed.iqroProgress ?? {}),
        completedLessons: parsed.iqroProgress?.completedLessons ?? {},
      },
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

interface ActiveSession {
  lessonId: string | null;
  unitId?: string;
  title: string;
  trackId: TrackId;
  questions: MathQuestion[];
  xpReward: number;
  isHeartRefill: boolean;
  isUnitFinal?: boolean;
  isReviewExam?: boolean;
}

function mergeLessonMap(
  localMap: Record<string, LessonCompletion>,
  cloudMap: Record<string, LessonCompletion> | undefined
): Record<string, LessonCompletion> {
  if (!cloudMap) return localMap;
  const merged: Record<string, LessonCompletion> = { ...localMap };
  for (const [id, c] of Object.entries(cloudMap)) {
    const l = merged[id];
    if (!l) {
      merged[id] = c;
    } else {
      merged[id] = {
        stars: Math.max(l.stars, c.stars) as 1 | 2 | 3,
        bestAccuracy: Math.max(l.bestAccuracy, c.bestAccuracy),
        completedCount: Math.max(l.completedCount, c.completedCount),
        lastCompletedAt: l.lastCompletedAt > c.lastCompletedAt ? l.lastCompletedAt : c.lastCompletedAt,
      };
    }
  }
  return merged;
}

export default function App() {
  const {
    user,
    authLoading,
    isAdmin,
    hasFull,
    deviceLimitReached,
    kickedOutNotice,
    cloudProgress,
    childrenProfiles,
    activeChild,
    needsChildOnboarding,
    selectChild,
    saveChildProgress,
    clearKickedOutNotice,
    clearCloudProgress,
    saveCloudProgress,
  } = useAuth();

  const [progress, setProgress] = useState<UserProgress>(loadProgress);
  const [activeTab, setActiveTab] = useState<NavTab>('path');
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [phonicsSession, setPhonicsSession] = useState<PhonicsLessonNode | null>(null);
  const [iqroSession, setIqroSession] = useState<IqroLessonNode | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const { englishUrl, applyLinks } = useEnglishShortcut();
  const [isStandaloneApp] = useState<boolean>(() => isInstalledPWA());
  const [showLanding, setShowLanding] = useState<boolean>(() => !isInstalledPWA());
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [showDevicesModal, setShowDevicesModal] = useState(false);
  const [showChildrenModal, setShowChildrenModal] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [paywallTarget, setPaywallTarget] = useState<string | null>(null);
  const [legalMode, setLegalMode] = useState<'privacy' | 'terms' | null>(null);
  const [installBannerDismissed, setInstallBannerDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('rintiklab_hide_install_banner') === '1';
    } catch {
      return false;
    }
  });

  const loadedChildIdRef = useRef<string | null>(null);
  const prevVerifiedRef = useRef<boolean>(Boolean(user?.emailVerified));
  const pendingTabRef = useRef<NavTab>('path');
  const pendingAutoEnterRef = useRef<boolean>(false);

  // Automatically enter the app after a fresh verified sign-in initiated from the landing page
  useEffect(() => {
    const isNowVerified = Boolean(user?.emailVerified);
    if (!prevVerifiedRef.current && isNowVerified && pendingAutoEnterRef.current) {
      pendingAutoEnterRef.current = false;
      setShowAuthModal(false);
      setShowVerifyModal(false);
      setActiveTab(pendingTabRef.current);
      setShowLanding(false);
      window.scrollTo({ top: 0 });
    }
    prevVerifiedRef.current = isNowVerified;
  }, [user?.emailVerified]);

  // Ensure nobody stays inside the app without a verified account
  // (installed PWAs stay on the dedicated login/verify screen instead of landing page)
  useEffect(() => {
    if (!authLoading && !showLanding && !user?.emailVerified) {
      if (isStandaloneApp) {
        if (user && !user.emailVerified) {
          pendingAutoEnterRef.current = true;
          setShowVerifyModal(true);
        }
        return;
      }
      setShowLanding(true);
      if (user && !user.emailVerified) {
        pendingAutoEnterRef.current = true;
        setShowVerifyModal(true);
      }
    }
  }, [authLoading, isStandaloneApp, showLanding, user]);

  const handleEnterApp = (initialTab: NavTab = 'path') => {
    playClickSound(progress.soundEnabled);
    pendingTabRef.current = initialTab;
    if (!user) {
      pendingAutoEnterRef.current = true;
      setShowAuthModal(true);
      return;
    }
    if (!user.emailVerified) {
      pendingAutoEnterRef.current = true;
      setShowVerifyModal(true);
      return;
    }
    setActiveTab(initialTab);
    setShowLanding(false);
    window.scrollTo({ top: 0 });
  };

  // When switching active child (or loading first child after login), hydrate that child's isolated progress
  useEffect(() => {
    if (!activeChild) {
      loadedChildIdRef.current = null;
      return;
    }
    if (loadedChildIdRef.current === activeChild.id) return;
    loadedChildIdRef.current = activeChild.id;

    const today = getTodayKey();
    const raw = normalizeProgress(activeChild.progressData, activeChild.activeTrack);
    const lastDate = raw.lastActiveDate || today;
    const isSameDay = lastDate === today;
    const isYesterday = lastDate === getYesterdayKey();

    setProgress({
      ...raw,
      dailyXp: isSameDay ? raw.dailyXp : 0,
      streak: isSameDay ? raw.streak : isYesterday ? raw.streak + 1 : 1,
      lastActiveDate: today,
    });
  }, [activeChild]);

  // Merge legacy account-level cloud progress into guest state only if no child profile exists yet
  useEffect(() => {
    if (!cloudProgress || activeChild) return;
    setProgress((prev) => {
      const localR = prev.readingProgress ?? DEFAULT_READING_PROGRESS;
      const cloudR = cloudProgress.readingProgress;
      const localI = prev.iqroProgress ?? DEFAULT_IQRO_PROGRESS;
      const cloudI = cloudProgress.iqroProgress;

      return {
        ...prev,
        activeTrack: cloudProgress.activeTrack ?? prev.activeTrack,
        xp: Math.max(prev.xp, cloudProgress.xp ?? 0),
        dailyXp:
          cloudProgress.lastActiveDate === getTodayKey()
            ? Math.max(prev.dailyXp, cloudProgress.dailyXp ?? 0)
            : prev.dailyXp,
        streak: Math.max(prev.streak, cloudProgress.streak ?? 1),
        perfectLessons: Math.max(prev.perfectLessons, cloudProgress.perfectLessons ?? 0),
        completedLessons: mergeLessonMap(prev.completedLessons, cloudProgress.completedLessons),
        readingProgress: {
          masteredLetters: Array.from(
            new Set([...localR.masteredLetters, ...(cloudR?.masteredLetters ?? [])])
          ),
          masteredWords: Array.from(
            new Set([...localR.masteredWords, ...(cloudR?.masteredWords ?? [])])
          ),
          masteredSentences: Array.from(
            new Set([...localR.masteredSentences, ...(cloudR?.masteredSentences ?? [])])
          ),
          quizzesCompleted: Math.max(localR.quizzesCompleted, cloudR?.quizzesCompleted ?? 0),
          completedLessons: mergeLessonMap(
            localR.completedLessons ?? {},
            cloudR?.completedLessons
          ),
        },
        iqroProgress: {
          masteredLetters: Array.from(
            new Set([...localI.masteredLetters, ...(cloudI?.masteredLetters ?? [])])
          ),
          completedLessons: mergeLessonMap(
            localI.completedLessons ?? {},
            cloudI?.completedLessons
          ),
        },
      };
    });
    clearCloudProgress();
  }, [activeChild, clearCloudProgress, cloudProgress]);

  useEffect(() => {
    if (user?.emailVerified && activeChild) {
      // Save strictly to the currently selected child profile
      if (loadedChildIdRef.current === activeChild.id) {
        saveChildProgress(activeChild.id, progress);
      }
      return;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage quota errors
    }
    if (user?.emailVerified && !activeChild) {
      saveCloudProgress(progress);
    }
  }, [activeChild, progress, saveChildProgress, saveCloudProgress, user?.emailVerified]);

  // Redirect away from admin tab if permissions revoked/signed out
  useEffect(() => {
    if (activeTab === 'admin' && !isAdmin) {
      setActiveTab('path');
    }
  }, [activeTab, isAdmin]);

  const handleSelectTrack = (trackId: TrackId) => {
    setProgress((prev) => ({ ...prev, activeTrack: trackId }));
  };

  const handleStartLesson = (lesson: LessonNode) => {
    if (!isMathUnitUnlocked(lesson.unitId, hasFull)) {
      setPaywallTarget(lesson.title);
      return;
    }
    const lessonTrack: TrackId = lesson.unitId.startsWith('tkb-')
      ? 'tkb'
      : lesson.unitId.startsWith('sd1-')
      ? 'sd1'
      : 'tka';
    if (getMathSequentialLockReason(lessonTrack, lesson.id, progress.completedLessons)) {
      return;
    }
    if (progress.hearts <= 0) {
      // Gently route to a quick heart-refill drill instead of blocking the child
      handleStartHeartRefill();
      return;
    }
    const unit = getUnitsByTrack(lessonTrack).find((u) => u.id === lesson.unitId);
    const isReview = isReviewLessonId(lesson.id);
    const isUnitFinal = Boolean(unit && isLastRegularLessonInUnit(unit, lesson.id));
    setProgress((prev) =>
      prev.activeTrack === lessonTrack ? prev : { ...prev, activeTrack: lessonTrack }
    );
    setSession({
      lessonId: lesson.id,
      unitId: lesson.unitId,
      title: lesson.title,
      trackId: lessonTrack,
      questions: lesson.questions,
      xpReward: lesson.xpReward,
      isHeartRefill: false,
      isUnitFinal,
      isReviewExam: isReview,
    });
  };

  const handleStartPhonicsLesson = (lesson: PhonicsLessonNode) => {
    if (!isPhonicsLessonUnlocked(lesson.id, hasFull)) {
      setPaywallTarget(lesson.title);
      return;
    }
    if (getPhonicsSequentialLockReason(lesson.id, progress.readingProgress?.completedLessons)) {
      return;
    }
    setPhonicsSession(lesson);
  };

  const handleStartIqroLesson = (lesson: IqroLessonNode) => {
    if (!isIqroLessonUnlocked(lesson.id, hasFull)) {
      setPaywallTarget(lesson.title);
      return;
    }
    if (getIqroSequentialLockReason(lesson.id, progress.iqroProgress?.completedLessons)) {
      return;
    }
    setIqroSession(lesson);
  };

  const handleLaunchPractice = (mode: QuickPracticeMode, title: string) => {
    const questions = generateQuickPractice(progress.activeTrack, mode);
    setSession({
      lessonId: null,
      title,
      trackId: progress.activeTrack,
      questions,
      xpReward: 15,
      isHeartRefill: false,
    });
  };

  const handleStartHeartRefill = () => {
    const questions = generateQuickPractice(progress.activeTrack, 'counting').slice(0, 3);
    setSession({
      lessonId: null,
      title: 'Latihan Isi Nyawa',
      trackId: progress.activeTrack,
      questions,
      xpReward: 15,
      isHeartRefill: true,
    });
  };

  const handleLoseHeart = () => {
    setProgress((prev) => ({
      ...prev,
      hearts: Math.max(0, prev.hearts - 1),
    }));
  };

  const handleSessionComplete = (result: {
    xpEarned: number;
    accuracy: number;
    perfect: boolean;
    stars: 1 | 2 | 3;
  }) => {
    setProgress((prev) => {
      const today = getTodayKey();
      const nextCompleted = { ...prev.completedLessons };
      if (session?.lessonId) {
        const existing = nextCompleted[session.lessonId];
        nextCompleted[session.lessonId] = {
          stars: existing ? (Math.max(existing.stars, result.stars) as 1 | 2 | 3) : result.stars,
          bestAccuracy: existing ? Math.max(existing.bestAccuracy, result.accuracy) : result.accuracy,
          completedCount: (existing?.completedCount ?? 0) + 1,
          lastCompletedAt: new Date().toISOString(),
        };
      }
      return {
        ...prev,
        xp: prev.xp + result.xpEarned,
        dailyXp: (prev.lastActiveDate === today ? prev.dailyXp : 0) + result.xpEarned,
        lastActiveDate: today,
        hearts: session?.isHeartRefill ? prev.maxHearts : prev.hearts,
        perfectLessons: prev.perfectLessons + (result.perfect ? 1 : 0),
        completedLessons: nextCompleted,
      };
    });
  };

  const handleToggleSound = () => {
    setProgress((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  };

  const handleToggleVoice = () => {
    setProgress((prev) => ({ ...prev, voiceEnabled: !prev.voiceEnabled }));
  };

  const handleToggleReadingMastered = (kind: 'letter' | 'word' | 'sentence', id: string) => {
    setProgress((prev) => {
      const rp = prev.readingProgress ?? DEFAULT_READING_PROGRESS;
      const key =
        kind === 'letter'
          ? 'masteredLetters'
          : kind === 'word'
          ? 'masteredWords'
          : 'masteredSentences';
      const xpGain = kind === 'letter' ? 3 : kind === 'word' ? 4 : 5;
      const currentList = rp[key];
      const already = currentList.includes(id);
      const nextList = already ? currentList.filter((item) => item !== id) : [...currentList, id];
      const today = getTodayKey();
      return {
        ...prev,
        xp: already ? prev.xp : prev.xp + xpGain,
        dailyXp: already
          ? prev.dailyXp
          : (prev.lastActiveDate === today ? prev.dailyXp : 0) + xpGain,
        lastActiveDate: today,
        readingProgress: {
          ...rp,
          [key]: nextList,
        },
      };
    });
  };

  const handleCompleteReadingQuiz = (xpEarned: number) => {
    setProgress((prev) => {
      const rp = prev.readingProgress ?? DEFAULT_READING_PROGRESS;
      const today = getTodayKey();
      return {
        ...prev,
        xp: prev.xp + xpEarned,
        dailyXp: (prev.lastActiveDate === today ? prev.dailyXp : 0) + xpEarned,
        lastActiveDate: today,
        readingProgress: {
          ...rp,
          quizzesCompleted: rp.quizzesCompleted + 1,
        },
      };
    });
  };

  const handlePhonicsLessonComplete = (result: {
    xpEarned: number;
    accuracy: number;
    perfect: boolean;
    stars: 1 | 2 | 3;
  }) => {
    if (!phonicsSession) return;
    const lessonId = phonicsSession.id;
    setProgress((prev) => {
      const rp = prev.readingProgress ?? DEFAULT_READING_PROGRESS;
      const nextCompleted = { ...(rp.completedLessons ?? {}) };
      const existing = nextCompleted[lessonId];
      nextCompleted[lessonId] = {
        stars: existing ? (Math.max(existing.stars, result.stars) as 1 | 2 | 3) : result.stars,
        bestAccuracy: existing ? Math.max(existing.bestAccuracy, result.accuracy) : result.accuracy,
        completedCount: (existing?.completedCount ?? 0) + 1,
        lastCompletedAt: new Date().toISOString(),
      };
      const today = getTodayKey();
      return {
        ...prev,
        xp: prev.xp + result.xpEarned,
        dailyXp: (prev.lastActiveDate === today ? prev.dailyXp : 0) + result.xpEarned,
        lastActiveDate: today,
        perfectLessons: prev.perfectLessons + (result.perfect ? 1 : 0),
        readingProgress: {
          ...rp,
          completedLessons: nextCompleted,
        },
      };
    });
  };

  const handleToggleIqroMasteredLetter = (letterId: string) => {
    setProgress((prev) => {
      const ip = prev.iqroProgress ?? DEFAULT_IQRO_PROGRESS;
      const already = ip.masteredLetters.includes(letterId);
      const nextLetters = already
        ? ip.masteredLetters.filter((id) => id !== letterId)
        : [...ip.masteredLetters, letterId];
      const today = getTodayKey();
      return {
        ...prev,
        xp: already ? prev.xp : prev.xp + 3,
        dailyXp: already ? prev.dailyXp : (prev.lastActiveDate === today ? prev.dailyXp : 0) + 3,
        lastActiveDate: today,
        iqroProgress: {
          ...ip,
          masteredLetters: nextLetters,
        },
      };
    });
  };

  const handleIqroLessonComplete = (result: {
    xpEarned: number;
    accuracy: number;
    perfect: boolean;
    stars: 1 | 2 | 3;
  }) => {
    if (!iqroSession) return;
    const lessonId = iqroSession.id;
    setProgress((prev) => {
      const ip = prev.iqroProgress ?? DEFAULT_IQRO_PROGRESS;
      const nextCompleted = { ...(ip.completedLessons ?? {}) };
      const existing = nextCompleted[lessonId];
      nextCompleted[lessonId] = {
        stars: existing ? (Math.max(existing.stars, result.stars) as 1 | 2 | 3) : result.stars,
        bestAccuracy: existing ? Math.max(existing.bestAccuracy, result.accuracy) : result.accuracy,
        completedCount: (existing?.completedCount ?? 0) + 1,
        lastCompletedAt: new Date().toISOString(),
      };
      const today = getTodayKey();
      return {
        ...prev,
        xp: prev.xp + result.xpEarned,
        dailyXp: (prev.lastActiveDate === today ? prev.dailyXp : 0) + result.xpEarned,
        lastActiveDate: today,
        perfectLessons: prev.perfectLessons + (result.perfect ? 1 : 0),
        iqroProgress: {
          ...ip,
          completedLessons: nextCompleted,
        },
      };
    });
  };

  const handleConfirmReset = () => {
    setProgress({
      ...DEFAULT_PROGRESS,
      soundEnabled: progress.soundEnabled,
      voiceEnabled: progress.voiceEnabled,
      lastActiveDate: getTodayKey(),
      readingProgress: DEFAULT_READING_PROGRESS,
      iqroProgress: DEFAULT_IQRO_PROGRESS,
    });
    setConfirmReset(false);
    setActiveTab('path');
  };

  // Calm splash while restoring auth session inside installed PWA (prevents landing/login flash)
  if (isStandaloneApp && authLoading && !showLanding) {
    return (
      <div className="min-h-screen bg-[#F6F9FC] flex flex-col items-center justify-center gap-4 p-6">
        <BrandLogo variant="stacked" size="lg" label="RINTIK FONDASI" colorful showMascot showTagline />
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-sky-500" />
          <span>Menyiapkan ruang belajar...</span>
        </div>
      </div>
    );
  }

  // Dedicated Login Screen when launched as an installed PWA while logged out
  if (isStandaloneApp && !showLanding && !user) {
    return (
      <>
        <AuthModal
          variant="screen"
          onOpenLegal={(mode) => setLegalMode(mode)}
          onOpenLanding={() => {
            setShowLanding(true);
            window.scrollTo({ top: 0 });
          }}
        />
        {kickedOutNotice && (
          <div className="fixed inset-0 z-[70] bg-slate-900/55 flex items-center justify-center p-4">
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 max-w-sm w-full space-y-4 animate-pop-in text-center">
              <h2 className="font-display font-bold text-xl text-slate-900">
                Perangkat Dikeluarkan
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Sesi di perangkat ini telah dihentikan karena akun masuk dari perangkat lain atau direset oleh admin.
              </p>
              <button
                type="button"
                onClick={clearKickedOutNotice}
                className="w-full py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-display font-bold text-sm btn-tactile cursor-pointer"
              >
                Masuk Lagi
              </button>
            </div>
          </div>
        )}
        {legalMode && <LegalModal mode={legalMode} onClose={() => setLegalMode(null)} />}
        <OfflineIndicator />
      </>
    );
  }

  // Verify Email Screen inside installed PWA
  if (isStandaloneApp && !showLanding && user && !user.emailVerified) {
    return (
      <div className="min-h-screen bg-[#F6F9FC] flex flex-col items-center justify-center p-4">
        <BrandLogo variant="stacked" size="md" className="mb-4" />
        <VerifyEmailModal
          onClose={() => {
            setShowLanding(true);
          }}
          onVerified={() => {
            setShowVerifyModal(false);
            setActiveTab(pendingTabRef.current);
            setShowLanding(false);
            window.scrollTo({ top: 0 });
          }}
        />
        <OfflineIndicator />
      </div>
    );
  }

  // Landing Page shown first on regular web browsers (also serves as auth gate)
  if (showLanding || !user?.emailVerified) {
    return (
      <>
        <LandingPage
          isSignedIn={Boolean(user?.emailVerified)}
          userEmail={user?.email}
          activeChildName={activeChild?.nickname}
          onEnterApp={handleEnterApp}
          onOpenAuth={() => {
            pendingTabRef.current = 'path';
            pendingAutoEnterRef.current = true;
            if (user && !user.emailVerified) {
              setShowVerifyModal(true);
            } else {
              setShowAuthModal(true);
            }
          }}
          onOpenLegal={(mode) => setLegalMode(mode)}
          englishUrl={englishUrl}
        />
        {showAuthModal && (
          <AuthModal
            onClose={() => setShowAuthModal(false)}
            onOpenLegal={(mode) => setLegalMode(mode)}
          />
        )}
        {showVerifyModal && user && !user.emailVerified && (
          <VerifyEmailModal
            onClose={() => setShowVerifyModal(false)}
            onVerified={() => {
              setShowVerifyModal(false);
              setActiveTab(pendingTabRef.current);
              setShowLanding(false);
              window.scrollTo({ top: 0 });
            }}
          />
        )}
        {kickedOutNotice && (
          <div className="fixed inset-0 z-[70] bg-slate-900/55 flex items-center justify-center p-4">
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 max-w-sm w-full space-y-4 animate-pop-in text-center">
              <h2 className="font-display font-bold text-xl text-slate-900">
                Perangkat Dikeluarkan
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Sesi di perangkat ini telah dihentikan karena akun masuk dari perangkat lain atau direset oleh admin.
              </p>
              <button
                type="button"
                onClick={() => {
                  clearKickedOutNotice();
                  setShowAuthModal(true);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-display font-bold text-sm btn-tactile cursor-pointer"
              >
                Masuk Lagi
              </button>
              <button
                type="button"
                onClick={clearKickedOutNotice}
                className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
              >
                Kembali ke Beranda
              </button>
            </div>
          </div>
        )}
        {legalMode && <LegalModal mode={legalMode} onClose={() => setLegalMode(null)} />}
        <OfflineIndicator />
      </>
    );
  }

  // Full-focus Iqro Lesson View
  if (iqroSession) {
    const iqroUnitIdx = IQRO_UNITS.findIndex((u) => u.id === iqroSession.unitId);
    const iqroUnit = iqroUnitIdx >= 0 ? IQRO_UNITS[iqroUnitIdx] : undefined;
    const nextIqroUnit = iqroUnitIdx >= 0 ? IQRO_UNITS[iqroUnitIdx + 1] : undefined;
    const isIqroReview = isReviewLessonId(iqroSession.id);
    const isIqroUnitFinal = Boolean(iqroUnit && isLastRegularLessonInUnit(iqroUnit, iqroSession.id));
    const iqroCompleted = progress.iqroProgress?.completedLessons;

    let iqroNextLabel: string | undefined;
    let iqroNextLocked = false;
    let iqroNextAction: (() => void) | undefined;

    if (iqroUnit && !isIqroReview && !isIqroUnitFinal) {
      const lessonIdx = iqroUnit.lessons.findIndex((l) => l.id === iqroSession.id);
      const nextLesson = lessonIdx >= 0 ? iqroUnit.lessons[lessonIdx + 1] : undefined;
      if (nextLesson) {
        iqroNextLocked = !isIqroLessonUnlocked(nextLesson.id, hasFull);
        iqroNextLabel = iqroNextLocked ? 'Buka Kartu Berikutnya' : 'Lanjut ke Kartu Berikutnya';
        iqroNextAction = () => {
          if (iqroNextLocked) {
            setIqroSession(null);
            setPaywallTarget(nextLesson.title);
            return;
          }
          handleStartIqroLesson(nextLesson);
        };
      }
    } else if (iqroUnit && isIqroUnitFinal && !isReviewPassed(iqroCompleted, iqroUnit.id)) {
      const reviewLesson = buildIqroUnitReviewLesson(iqroUnit);
      const localNum =
        IQRO_UNITS.filter((u) => u.volume === iqroUnit.volume).findIndex((u) => u.id === iqroUnit.id) + 1;
      iqroNextLabel = `Lanjut ke Ujian Unit ${localNum}`;
      iqroNextAction = () => handleStartIqroLesson(reviewLesson);
    } else if (iqroUnit && (isIqroReview || isIqroUnitFinal) && nextIqroUnit?.lessons[0]) {
      const nextFirstLesson = nextIqroUnit.lessons[0];
      const nextLocalNum =
        IQRO_UNITS.filter((u) => u.volume === nextIqroUnit.volume).findIndex(
          (u) => u.id === nextIqroUnit.id
        ) + 1;
      iqroNextLocked = !isIqroLessonUnlocked(nextFirstLesson.id, hasFull);
      iqroNextLabel =
        nextIqroUnit.volume !== iqroUnit.volume
          ? iqroNextLocked
            ? `Buka Iqro ${nextIqroUnit.volume}`
            : `Lanjut ke Iqro ${nextIqroUnit.volume} · Unit ${nextLocalNum}`
          : `Lanjut ke Unit ${nextLocalNum}`;
      iqroNextAction = () => {
        if (iqroNextLocked) {
          setIqroSession(null);
          setPaywallTarget(nextFirstLesson.title);
          return;
        }
        handleStartIqroLesson(nextFirstLesson);
      };
    }

    return (
      <IqroLessonPlayer
        key={iqroSession.id}
        lesson={iqroSession}
        soundEnabled={progress.soundEnabled}
        voiceEnabled={progress.voiceEnabled}
        isUnitFinal={isIqroUnitFinal}
        isReviewExam={isIqroReview}
        nextActionLabel={iqroNextLabel}
        nextActionLocked={iqroNextLocked}
        onNextAction={iqroNextAction}
        onToggleSound={handleToggleSound}
        onComplete={handleIqroLessonComplete}
        onClose={() => setIqroSession(null)}
      />
    );
  }

  // Full-focus Phonics Lesson View
  if (phonicsSession) {
    const phUnitIdx = PHONICS_UNITS.findIndex((u) => u.id === phonicsSession.unitId);
    const phUnit = phUnitIdx >= 0 ? PHONICS_UNITS[phUnitIdx] : undefined;
    const nextPhUnit = phUnitIdx >= 0 ? PHONICS_UNITS[phUnitIdx + 1] : undefined;
    const isPhReview = isReviewLessonId(phonicsSession.id);
    const isPhUnitFinal = Boolean(phUnit && isLastRegularLessonInUnit(phUnit, phonicsSession.id));
    const phCompleted = progress.readingProgress?.completedLessons;

    let phNextLabel: string | undefined;
    let phNextLocked = false;
    let phNextAction: (() => void) | undefined;

    if (phUnit && !isPhReview && !isPhUnitFinal) {
      const lessonIdx = phUnit.lessons.findIndex((l) => l.id === phonicsSession.id);
      const nextLesson = lessonIdx >= 0 ? phUnit.lessons[lessonIdx + 1] : undefined;
      if (nextLesson) {
        phNextLocked = !isPhonicsLessonUnlocked(nextLesson.id, hasFull);
        phNextLabel = phNextLocked ? 'Buka Kartu Berikutnya' : 'Lanjut ke Kartu Berikutnya';
        phNextAction = () => {
          if (phNextLocked) {
            setPhonicsSession(null);
            setPaywallTarget(nextLesson.title);
            return;
          }
          handleStartPhonicsLesson(nextLesson);
        };
      }
    } else if (phUnit && isPhUnitFinal && !isReviewPassed(phCompleted, phUnit.id)) {
      const reviewLesson = buildPhonicsUnitReviewLesson(phUnit, phUnitIdx + 1);
      const localNum =
        PHONICS_UNITS.filter((u) => u.stage === phUnit.stage).findIndex((u) => u.id === phUnit.id) + 1;
      phNextLabel = `Lanjut ke Ujian Unit ${localNum}`;
      phNextAction = () => handleStartPhonicsLesson(reviewLesson);
    } else if (phUnit && (isPhReview || isPhUnitFinal) && nextPhUnit?.lessons[0]) {
      const nextFirstLesson = nextPhUnit.lessons[0];
      const nextLocalNum =
        PHONICS_UNITS.filter((u) => u.stage === nextPhUnit.stage).findIndex(
          (u) => u.id === nextPhUnit.id
        ) + 1;
      phNextLocked = !isPhonicsLessonUnlocked(nextFirstLesson.id, hasFull);
      phNextLabel =
        nextPhUnit.stage !== phUnit.stage
          ? phNextLocked
            ? `Buka Jilid ${nextPhUnit.stage}`
            : `Lanjut ke Jilid ${nextPhUnit.stage} · Unit ${nextLocalNum}`
          : `Lanjut ke Unit ${nextLocalNum}`;
      phNextAction = () => {
        if (phNextLocked) {
          setPhonicsSession(null);
          setPaywallTarget(nextFirstLesson.title);
          return;
        }
        handleStartPhonicsLesson(nextFirstLesson);
      };
    }

    return (
      <PhonicsLessonPlayer
        key={phonicsSession.id}
        lesson={phonicsSession}
        soundEnabled={progress.soundEnabled}
        voiceEnabled={progress.voiceEnabled}
        isUnitFinal={isPhUnitFinal}
        isReviewExam={isPhReview}
        nextActionLabel={phNextLabel}
        nextActionLocked={phNextLocked}
        onNextAction={phNextAction}
        onToggleSound={handleToggleSound}
        onComplete={handlePhonicsLessonComplete}
        onClose={() => setPhonicsSession(null)}
      />
    );
  }

  // Full-focus Duolingo / LingoDeer Lesson View
  if (session) {
    const allMathUnits = [
      ...getUnitsByTrack('tka'),
      ...getUnitsByTrack('tkb'),
      ...getUnitsByTrack('sd1'),
    ];
    const mathUnitIdx = session.unitId
      ? allMathUnits.findIndex((u) => u.id === session.unitId)
      : -1;
    const mathUnit = mathUnitIdx >= 0 ? allMathUnits[mathUnitIdx] : undefined;
    const nextMathUnit = mathUnitIdx >= 0 ? allMathUnits[mathUnitIdx + 1] : undefined;

    let mathNextLabel: string | undefined;
    let mathNextLocked = false;
    let mathNextAction: (() => void) | undefined;

    if (mathUnit && !session.isHeartRefill && session.lessonId && !session.isReviewExam && !session.isUnitFinal) {
      const lessonIdx = mathUnit.lessons.findIndex((l) => l.id === session.lessonId);
      const nextLesson = lessonIdx >= 0 ? mathUnit.lessons[lessonIdx + 1] : undefined;
      if (nextLesson) {
        mathNextLocked = !isMathUnitUnlocked(mathUnit.id, hasFull);
        mathNextLabel = mathNextLocked ? 'Buka Kartu Berikutnya' : 'Lanjut ke Kartu Berikutnya';
        mathNextAction = () => {
          if (mathNextLocked) {
            setSession(null);
            setPaywallTarget(nextLesson.title);
            return;
          }
          handleStartLesson(nextLesson);
        };
      }
    } else if (mathUnit && session.isUnitFinal && !isReviewPassed(progress.completedLessons, mathUnit.id)) {
      const reviewLesson = buildMathUnitReviewLesson(mathUnit);
      mathNextLabel = `Lanjut ke Ujian Unit ${mathUnit.order}`;
      mathNextAction = () => handleStartLesson(reviewLesson);
    } else if (mathUnit && (session.isReviewExam || session.isUnitFinal) && nextMathUnit?.lessons[0]) {
      const nextFirstLesson = nextMathUnit.lessons[0];
      mathNextLocked = !isMathUnitUnlocked(nextMathUnit.id, hasFull);
      const nextTrackLabel = nextMathUnit.id.startsWith('tkb-')
        ? 'TK B'
        : nextMathUnit.id.startsWith('sd1-')
        ? 'SD 1'
        : 'TK A';
      mathNextLabel =
        nextMathUnit.trackId !== mathUnit.trackId
          ? mathNextLocked
            ? `Buka ${nextTrackLabel} · Unit ${nextMathUnit.order}`
            : `Lanjut ke ${nextTrackLabel} · Unit ${nextMathUnit.order}`
          : `Lanjut ke Unit ${nextMathUnit.order}`;
      mathNextAction = () => {
        if (mathNextLocked) {
          setSession(null);
          setPaywallTarget(nextFirstLesson.title);
          return;
        }
        handleStartLesson(nextFirstLesson);
      };
    }

    return (
      <LessonPlayer
        key={session.lessonId ?? session.title}
        title={session.title}
        trackId={session.trackId}
        questions={session.questions}
        xpReward={session.xpReward}
        hearts={progress.hearts}
        maxHearts={progress.maxHearts}
        soundEnabled={progress.soundEnabled}
        voiceEnabled={progress.voiceEnabled}
        isHeartRefill={session.isHeartRefill}
        isUnitFinal={session.isUnitFinal}
        isReviewExam={session.isReviewExam}
        nextActionLabel={mathNextLabel}
        nextActionLocked={mathNextLocked}
        onNextAction={mathNextAction}
        onToggleSound={handleToggleSound}
        onLoseHeart={handleLoseHeart}
        onComplete={handleSessionComplete}
        onClose={() => setSession(null)}
      />
    );
  }

  const navItems: {
    id: NavTab;
    label: string;
    mobileLabel: string;
    icon: ComponentType<{ className?: string }>;
  }[] = [
    { id: 'path', label: 'Matematika', mobileLabel: 'Matematika', icon: Calculator },
    { id: 'reading', label: 'Belajar Membaca', mobileLabel: 'Membaca', icon: BookOpen },
    { id: 'iqro', label: 'Belajar Iqro', mobileLabel: 'Iqro', icon: IqroArabicIcon },
    { id: 'practice', label: 'Latihan Cepat', mobileLabel: 'Latihan', icon: Zap },
    { id: 'parent', label: 'Pantau Anak', mobileLabel: 'Pantau', icon: ClipboardCheck },
    ...(isAdmin
      ? [{ id: 'admin' as NavTab, label: 'Panel Admin', mobileLabel: 'Admin', icon: ShieldCheck }]
      : []),
  ];

  const currentReadingProgress = progress.readingProgress ?? DEFAULT_READING_PROGRESS;
  const currentIqroProgress = progress.iqroProgress ?? DEFAULT_IQRO_PROGRESS;

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F6F9FC] text-slate-800 flex flex-col lg:flex-row">
      {/* Desktop Left Rail (Duolingo / LingoDeer style) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-slate-200 px-4 py-6 z-20">
        <button
          type="button"
          onClick={() => {
            playClickSound(progress.soundEnabled);
            setActiveTab('path');
          }}
          className="px-2 mb-6 flex justify-center w-full cursor-pointer"
        >
          <BrandLogo variant="stacked" size="md" label="RINTIK FONDASI" colorful showMascot />
        </button>

        <nav className="space-y-2 flex-1" aria-label="Navigasi utama">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const isReadingItem = item.id === 'reading';
            const isIqroItem = item.id === 'iqro';
            const isAdminItem = item.id === 'admin';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playClickSound(progress.soundEnabled);
                  setActiveTab(item.id);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-display font-bold text-base transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? isAdminItem
                      ? 'bg-indigo-50 border-2 border-indigo-200 text-indigo-700'
                      : isIqroItem
                      ? 'bg-emerald-50 border-2 border-emerald-200 text-emerald-700'
                      : isReadingItem
                      ? 'bg-teal-50 border-2 border-teal-200 text-teal-700'
                      : 'bg-sky-50 border-2 border-sky-200 text-sky-700'
                    : 'border-2 border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="px-3 pt-4 border-t border-slate-100 space-y-2.5">
          <ConnectionRefreshButton variant="sidebar" />
          <PWAInstallButton variant="sidebar" />
          {englishUrl && (
            <a
              href={englishUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-indigo-700 hover:text-indigo-900 transition-colors"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Languages className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Rintik Lab B. Inggris</span>
              </span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          )}
          <button
            type="button"
            onClick={() => {
              playClickSound(progress.soundEnabled);
              setShowLanding(true);
              window.scrollTo({ top: 0 });
            }}
            className="w-full flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-sky-700 transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 shrink-0" />
            <span>Halaman Depan</span>
          </button>
          <div className="text-xs text-slate-400">
            TK A · TK B · SD 1 · Membaca · Iqro
          </div>
        </div>
      </aside>

      {/* Mobile Compact Header (frosted app bar <= 56px) */}
      <header className="lg:hidden sticky top-0 z-20 w-full max-w-full bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-2.5 sm:px-4 h-14 flex items-center justify-between gap-2 overflow-x-clip shadow-[0_1px_12px_rgba(15,23,42,0.04)]">
        <button
          type="button"
          onClick={() => {
            playClickSound(progress.soundEnabled);
            triggerHaptic('tap', progress.soundEnabled);
            setShowLanding(true);
            window.scrollTo({ top: 0 });
          }}
          className="min-w-0 shrink whitespace-nowrap cursor-pointer active:scale-95 transition-transform"
          aria-label="Rintik Fondasi"
        >
          <BrandLogo size="sm" label="RINTIK FONDASI" colorful showMascot />
        </button>
        <div className="flex items-center gap-1.5 sm:gap-2.5 text-xs sm:text-sm font-display font-bold tabular-nums shrink-0">
          <span className="hidden sm:flex items-center gap-1 text-orange-500">
            <Flame className="w-4 h-4 fill-orange-500" />
            {progress.streak}
          </span>
          <span className="flex items-center gap-0.5 sm:gap-1 text-amber-500">
            <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-amber-400" />
            {progress.xp}
          </span>
          <button
            type="button"
            onClick={handleStartHeartRefill}
            className="flex items-center gap-0.5 sm:gap-1 text-rose-500 cursor-pointer"
            aria-label="Nyawa"
            title="Nyawa untuk latihan Matematika — ketuk untuk isi ulang"
          >
            <Heart className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-rose-500" />
            {progress.hearts}
          </button>
          <div className="hidden sm:flex">
            <ConnectionRefreshButton variant="icon" />
          </div>
          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={progress.soundEnabled ? 'Matikan suara' : 'Aktifkan suara'}
            className="hidden sm:flex w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 items-center justify-center text-slate-600 cursor-pointer shrink-0"
          >
            {progress.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowMobileMenu(true)}
            aria-label="Akun & pengaturan"
            className="w-8 h-8 rounded-full bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 cursor-pointer shrink-0 overflow-hidden"
          >
            {user?.photoURL ? (
              <img src={user.photoURL} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : user ? (
              <UserIcon className="w-4 h-4" />
            ) : (
              <LogIn className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      {/* Main Content + Right Panel */}
      <div className="flex-1 lg:pl-64 pb-24 lg:pb-8">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-7 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_310px] gap-6 items-start">
          <main className="min-w-0">
            {/* Compact Mobile/Tablet Install Prompt Banner (auto-hides once installed) */}
            {!installBannerDismissed && (
              <div className="lg:hidden mb-3">
                <PWAInstallButton
                  variant="banner"
                  onDismissBanner={() => {
                    setInstallBannerDismissed(true);
                    try {
                      sessionStorage.setItem('rintiklab_hide_install_banner', '1');
                    } catch {
                      // ignore storage errors
                    }
                  }}
                />
              </div>
            )}

            {/* Compact Mobile/Tablet Active Child Switcher */}
            {user?.emailVerified && activeChild && (
              <div className="xl:hidden mb-4 flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-2xl px-3.5 py-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center font-display font-bold text-xs shrink-0 ${
                      getAvatarColorMeta(activeChild.avatarColor).bg
                    } ${getAvatarColorMeta(activeChild.avatarColor).text}`}
                  >
                    {getChildInitials(activeChild.nickname)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold text-slate-400">Belajar sebagai</div>
                    <div className="font-display font-bold text-sm text-slate-900 truncate">
                      {activeChild.nickname}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowChildrenModal(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-bold text-sky-700 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Users className="w-3.5 h-3.5" />
                  {childrenProfiles.length > 1 ? 'Ganti Anak' : '+ Anak'}
                </button>
              </div>
            )}

            <div key={activeTab} className="animate-tab-in">
              {activeTab === 'path' && (
                <LearningPath
                  activeTrack={progress.activeTrack}
                  completedLessons={progress.completedLessons}
                  soundEnabled={progress.soundEnabled}
                  hasFullAccess={hasFull}
                  childName={activeChild?.nickname}
                  onSelectTrack={handleSelectTrack}
                  onStartLesson={handleStartLesson}
                />
              )}
              {activeTab === 'reading' && (
                <ReadingPanel
                  readingProgress={currentReadingProgress}
                  soundEnabled={progress.soundEnabled}
                  voiceEnabled={progress.voiceEnabled}
                  hasFullAccess={hasFull}
                  onToggleSound={handleToggleSound}
                  onToggleVoice={handleToggleVoice}
                  onToggleMastered={handleToggleReadingMastered}
                  onCompleteQuiz={handleCompleteReadingQuiz}
                  onStartPhonicsLesson={handleStartPhonicsLesson}
                />
              )}
              {activeTab === 'iqro' && (
                <IqroPanel
                  iqroProgress={currentIqroProgress}
                  soundEnabled={progress.soundEnabled}
                  voiceEnabled={progress.voiceEnabled}
                  hasFullAccess={hasFull}
                  onToggleMasteredLetter={handleToggleIqroMasteredLetter}
                  onStartIqroLesson={handleStartIqroLesson}
                />
              )}
              {activeTab === 'practice' && (
                <PracticeHub
                  activeTrack={progress.activeTrack}
                  soundEnabled={progress.soundEnabled}
                  onLaunchPractice={handleLaunchPractice}
                />
              )}
              {activeTab === 'parent' && (
                <ParentDashboard
                  progress={progress}
                  childName={activeChild?.nickname}
                  avatarColor={activeChild?.avatarColor}
                  childrenProfiles={childrenProfiles}
                  activeChildId={activeChild?.id}
                  onSelectChild={selectChild}
                  onManageChildren={
                    user?.emailVerified
                      ? () => setShowChildrenModal(true)
                      : () => setShowAuthModal(true)
                  }
                  onStartLesson={handleStartLesson}
                  onOpenReading={() => setActiveTab('reading')}
                  onOpenIqro={() => setActiveTab('iqro')}
                  onResetProgress={() => setConfirmReset(true)}
                />
              )}
              {activeTab === 'admin' && isAdmin && <AdminPanel onLinksUpdated={applyLinks} />}
            </div>
          </main>

          <div className="hidden xl:block sticky top-7">
            <RightPanel
              progress={progress}
              activeTab={activeTab}
              onToggleSound={handleToggleSound}
              onToggleVoice={handleToggleVoice}
              onRefillHearts={handleStartHeartRefill}
              onOpenAuth={() => setShowAuthModal(true)}
              onOpenDevices={() => setShowDevicesModal(true)}
              onOpenPaywall={() => setPaywallTarget('Semua Unit & Jilid')}
              onOpenChildren={() => setShowChildrenModal(true)}
              onOpenLegal={(mode) => setLegalMode(mode)}
            />
          </div>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar (native app tab bar with active pill & safe area) */}
      <nav
        className={`lg:hidden fixed bottom-0 inset-x-0 z-20 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] pt-1.5 pb-safe grid ${
          isAdmin ? 'grid-cols-6' : 'grid-cols-5'
        }`}
        aria-label="Navigasi bawah"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const isReadingItem = item.id === 'reading';
          const isIqroItem = item.id === 'iqro';
          const activeText = isIqroItem
            ? 'text-emerald-700'
            : isReadingItem
            ? 'text-teal-700'
            : 'text-sky-700';
          const activePill = isIqroItem
            ? 'bg-emerald-100'
            : isReadingItem
            ? 'bg-teal-100'
            : 'bg-sky-100';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                playClickSound(progress.soundEnabled);
                triggerHaptic('tap', progress.soundEnabled);
                setActiveTab(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 px-0.5 cursor-pointer active:scale-90 transition-transform ${
                active ? activeText : 'text-slate-500'
              }`}
            >
              <span
                className={`px-3 py-1 rounded-full flex items-center justify-center transition-colors ${
                  active ? `${activePill} animate-nav-pop` : 'bg-transparent'
                }`}
              >
                <Icon className="w-[19px] h-[19px]" />
              </span>
              <span
                className={`text-[9.5px] sm:text-[10px] whitespace-nowrap leading-tight ${
                  active ? 'font-extrabold' : 'font-semibold'
                }`}
              >
                {item.mobileLabel}
              </span>
            </button>
          );
        })}
      </nav>

      {/* In-app Reset Confirmation Dialog (no window.confirm) */}
      {confirmReset && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 max-w-sm w-full space-y-4 animate-pop-in">
            <h2 className="font-display font-bold text-xl text-slate-900">
              Mulai Ulang Progres?
            </h2>
            <p className="text-sm text-slate-600">
              Semua bintang, XP, dan pelajaran yang sudah selesai akan dikembalikan ke awal.
            </p>
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 border-b-4 border-rose-800 text-white font-display font-bold text-sm btn-tactile cursor-pointer"
              >
                Ya, Ulangi
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Auth Modal */}
      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onOpenLegal={(mode) => setLegalMode(mode)}
        />
      )}

      {/* Blocking 3rd-device Limit Modal */}
      {deviceLimitReached && user && <DeviceLimitModal blocking />}

      {/* Manual Device Manager Modal */}
      {showDevicesModal && !deviceLimitReached && user && (
        <DeviceLimitModal
          onClose={() => setShowDevicesModal(false)}
          onOpenPaywall={() => setPaywallTarget('Semua Unit & Jilid')}
        />
      )}

      {/* Mandatory Child Nickname Onboarding after login */}
      {needsChildOnboarding && !deviceLimitReached && (
        <ChildProfileModal
          mode="onboarding"
          guestProgressToMigrate={progress}
        />
      )}

      {/* Child Switcher / Add / Edit Modal */}
      {showChildrenModal && !needsChildOnboarding && user?.emailVerified && (
        <ChildProfileModal
          mode="manage"
          onClose={() => setShowChildrenModal(false)}
        />
      )}

      {/* Paywall / Upgrade Modal */}
      {paywallTarget !== null && (
        <PaywallModal
          lockedTitle={paywallTarget}
          onClose={() => setPaywallTarget(null)}
          onOpenAuth={() => setShowAuthModal(true)}
        />
      )}

      {/* Legal Modal */}
      {legalMode && <LegalModal mode={legalMode} onClose={() => setLegalMode(null)} />}

      {/* Mobile / Tablet Account, Audio & PWA Install Sheet */}
      {showMobileMenu && (
        <MobileAccountSheet
          progress={progress}
          onClose={() => setShowMobileMenu(false)}
          onToggleSound={handleToggleSound}
          onToggleVoice={handleToggleVoice}
          onOpenAuth={() => setShowAuthModal(true)}
          onOpenDevices={() => setShowDevicesModal(true)}
          onOpenChildren={() => setShowChildrenModal(true)}
          onOpenPaywall={() => setPaywallTarget('Semua Unit & Jilid')}
          onOpenLanding={() => {
            setShowLanding(true);
            window.scrollTo({ top: 0 });
          }}
          onOpenLegal={(mode) => setLegalMode(mode)}
          englishUrl={englishUrl}
        />
      )}

      {/* Offline Status Banner */}
      <OfflineIndicator />

      {/* Kicked-out Realtime Notice */}
      {kickedOutNotice && (
        <div className="fixed inset-0 z-[70] bg-slate-900/55 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 max-w-sm w-full space-y-4 animate-pop-in text-center">
            <h2 className="font-display font-bold text-xl text-slate-900">
              Perangkat Dikeluarkan
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Sesi di perangkat ini telah dihentikan karena akun masuk dari perangkat lain atau direset oleh admin.
            </p>
            <button
              type="button"
              onClick={() => {
                clearKickedOutNotice();
                setShowAuthModal(true);
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-display font-bold text-sm btn-tactile cursor-pointer"
            >
              Masuk Lagi
            </button>
            <button
              type="button"
              onClick={() => {
                clearKickedOutNotice();
                setShowLanding(true);
                window.scrollTo({ top: 0 });
              }}
              className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
            >
              Kembali ke Beranda
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
