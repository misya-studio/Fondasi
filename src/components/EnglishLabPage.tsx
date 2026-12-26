import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Headphones,
  Lock,
  Map as MapIcon,
  MessageSquareText,
  Search,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  buildEnglishQuickQuiz,
  buildEnglishReviewLesson,
  DEFAULT_ENGLISH_PROGRESS,
  ENGLISH_CATEGORIES,
  ENGLISH_REVIEW_PASS_ACCURACY,
  ENGLISH_STORAGE_KEY,
  ENGLISH_UNITS,
  ENGLISH_VOCABULARY,
  EnglishCategoryId,
  EnglishLessonNode,
  EnglishProgress,
  EnglishQuickQuizMode,
  getEnglishLessonLockReason,
  getEnglishReviewLessonId,
  getEnglishUnitLockReason,
  isEnglishReviewLessonId,
  isEnglishReviewPassed,
} from '../data/englishCurriculum';
import { HOME_URL } from '../utils/basePath';
import { playClickSound, speakEnglish, stopSpeech } from '../utils/sound';
import { BrandLogo } from './BrandLogo';
import { EnglishLessonPlayer } from './EnglishLessonPlayer';
import { PathConnector } from './PathConnector';

interface EnglishLabPageProps {
  onBackToMain: () => void;
  onOpenLegal?: (mode: 'privacy' | 'terms') => void;
}

type EnglishTab = 'path' | 'dictionary' | 'quiz';

const CURVE_OFFSETS = [0, -54, 0, 54];

function loadEnglishProgress(): EnglishProgress {
  try {
    const raw = localStorage.getItem(ENGLISH_STORAGE_KEY);
    if (!raw) return DEFAULT_ENGLISH_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<EnglishProgress>;
    return {
      xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      voiceEnabled: typeof parsed.voiceEnabled === 'boolean' ? parsed.voiceEnabled : true,
      masteredWords: Array.isArray(parsed.masteredWords) ? parsed.masteredWords : [],
      quizzesCompleted: typeof parsed.quizzesCompleted === 'number' ? parsed.quizzesCompleted : 0,
      completedLessons: parsed.completedLessons ?? {},
    };
  } catch {
    return DEFAULT_ENGLISH_PROGRESS;
  }
}

export function EnglishLabPage({ onBackToMain, onOpenLegal }: EnglishLabPageProps) {
  const [progress, setProgress] = useState<EnglishProgress>(loadEnglishProgress);
  const [activeTab, setActiveTab] = useState<EnglishTab>('path');
  const [activeCategory, setActiveCategory] = useState<'all' | EnglishCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<{
    lesson: EnglishLessonNode;
    isUnitFinal: boolean;
    isReviewExam: boolean;
    isQuickQuiz: boolean;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(ENGLISH_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage quota errors
    }
  }, [progress]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const filteredVocab = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ENGLISH_VOCABULARY.filter((item) => {
      const catOk = activeCategory === 'all' || item.category === activeCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.phonetic.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, searchQuery]);

  const totalRegularLessons = ENGLISH_UNITS.reduce((sum, u) => sum + u.lessons.length, 0);
  const completedRegularLessons = ENGLISH_UNITS.reduce(
    (sum, u) => sum + u.lessons.filter((l) => Boolean(progress.completedLessons[l.id])).length,
    0
  );
  const completedUnits = ENGLISH_UNITS.filter(
    (u) =>
      u.lessons.every((l) => Boolean(progress.completedLessons[l.id])) &&
      isEnglishReviewPassed(u.id, progress.completedLessons)
  ).length;

  const handleToggleSound = () => {
    setProgress((prev) => ({
      ...prev,
      soundEnabled: !prev.soundEnabled,
      voiceEnabled: !prev.soundEnabled,
    }));
  };

  const handleToggleMastered = (wordId: string) => {
    playClickSound(progress.soundEnabled);
    setProgress((prev) => {
      const has = prev.masteredWords.includes(wordId);
      return {
        ...prev,
        masteredWords: has
          ? prev.masteredWords.filter((id) => id !== wordId)
          : [...prev.masteredWords, wordId],
      };
    });
  };

  const handleStartLesson = (unitIndex: number, lessonIndex: number) => {
    const unit = ENGLISH_UNITS[unitIndex];
    const lesson = unit.lessons[lessonIndex];
    const lockReason = getEnglishLessonLockReason(unit, lessonIndex, progress.completedLessons);
    if (lockReason) {
      setLockNotice(lockReason);
      return;
    }
    setLockNotice(null);
    playClickSound(progress.soundEnabled);
    setActiveSession({
      lesson,
      isUnitFinal: lessonIndex === unit.lessons.length - 1,
      isReviewExam: false,
      isQuickQuiz: false,
    });
  };

  const handleStartReview = (unitIndex: number) => {
    const unit = ENGLISH_UNITS[unitIndex];
    const unitLock = getEnglishUnitLockReason(unitIndex, progress.completedLessons);
    if (unitLock) {
      setLockNotice(unitLock);
      return;
    }
    const allDone = unit.lessons.every((l) => Boolean(progress.completedLessons[l.id]));
    if (!allDone) {
      setLockNotice(`Selesaikan semua materi di ${unit.title} dulu sebelum mengikuti ujian penyegaran.`);
      return;
    }
    setLockNotice(null);
    playClickSound(progress.soundEnabled);
    setActiveSession({
      lesson: buildEnglishReviewLesson(unit),
      isUnitFinal: false,
      isReviewExam: true,
      isQuickQuiz: false,
    });
  };

  const handleStartQuickQuiz = (mode: EnglishQuickQuizMode) => {
    playClickSound(progress.soundEnabled);
    setActiveSession({
      lesson: buildEnglishQuickQuiz(mode),
      isUnitFinal: false,
      isReviewExam: false,
      isQuickQuiz: true,
    });
  };

  const handleCompleteSession = (result: {
    accuracy: number;
    stars: 1 | 2 | 3;
    xpEarned: number;
    cardIds: string[];
  }) => {
    if (!activeSession) return;
    const { lesson, isQuickQuiz } = activeSession;
    setProgress((prev) => {
      const nextMastered = new Set(prev.masteredWords);
      result.cardIds.forEach((id) => nextMastered.add(id));

      if (isQuickQuiz) {
        return {
          ...prev,
          xp: prev.xp + result.xpEarned,
          quizzesCompleted: prev.quizzesCompleted + 1,
          masteredWords: Array.from(nextMastered),
        };
      }

      const existing = prev.completedLessons[lesson.id];
      const nextCompleted = {
        ...prev.completedLessons,
        [lesson.id]: {
          stars: existing ? (Math.max(existing.stars, result.stars) as 1 | 2 | 3) : result.stars,
          bestAccuracy: existing ? Math.max(existing.bestAccuracy, result.accuracy) : result.accuracy,
          completedCount: (existing?.completedCount ?? 0) + 1,
          lastCompletedAt: new Date().toISOString(),
        },
      };

      return {
        ...prev,
        xp: prev.xp + result.xpEarned,
        masteredWords: Array.from(nextMastered),
        quizzesCompleted: prev.quizzesCompleted + (isEnglishReviewLessonId(lesson.id) ? 1 : 0),
        completedLessons: nextCompleted,
      };
    });
  };

  if (activeSession) {
    return (
      <EnglishLessonPlayer
        lesson={activeSession.lesson}
        soundEnabled={progress.soundEnabled}
        voiceEnabled={progress.voiceEnabled}
        isUnitFinal={activeSession.isUnitFinal}
        isReviewExam={activeSession.isReviewExam}
        isQuickQuiz={activeSession.isQuickQuiz}
        onToggleSound={handleToggleSound}
        onComplete={handleCompleteSession}
        onClose={() => setActiveSession(null)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F9FC] text-slate-800 flex flex-col">
      {/* Clean 3-Zone Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a
            href={HOME_URL}
            onClick={(e) => {
              e.preventDefault();
              stopSpeech();
              onBackToMain();
            }}
            className="inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Kembali ke Rintik Lab : Fondasi"
          >
            <BrandLogo size="sm" />
          </a>

          <nav className="hidden md:flex items-center gap-1" aria-label="Menu Bahasa Inggris">
            {(
              [
                { id: 'path', label: 'Jalur Belajar' },
                { id: 'dictionary', label: 'Kamus Suara' },
                { id: 'quiz', label: 'Kuis Cepat' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    playClickSound(progress.soundEnabled);
                    setActiveTab(tab.id);
                    setLockNotice(null);
                  }}
                  className={`px-4 py-2 rounded-xl text-sm font-display font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={progress.soundEnabled ? 'Matikan suara' : 'Aktifkan suara'}
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              {progress.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>
            <a
              href={HOME_URL}
              onClick={(e) => {
                e.preventDefault();
                stopSpeech();
                onBackToMain();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs sm:text-sm font-display font-bold text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Kembali ke Rintik Lab : Fondasi</span>
              <span className="sm:hidden">Utama</span>
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-8 pb-24 md:pb-16 space-y-8">
        {/* Focused Hero Section */}
        <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl space-y-2.5">
            <div className="text-xs font-semibold text-indigo-700">
              Bagian dari Rintik : Lab · Bahasa Inggris
            </div>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-slate-900 tracking-tight text-balance">
              Belajar Bahasa Inggris Anak dengan Suara yang Jelas
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Ruang khusus kosakata harian, cara baca sederhana untuk anak Indonesia, serta latihan berurutan dari sapaan hingga kalimat pendek.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm font-semibold text-slate-500 tabular-nums">
              <span>{completedUnits}/{ENGLISH_UNITS.length} unit tuntas</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>{progress.masteredWords.length}/{ENGLISH_VOCABULARY.length} kosakata dikuasai</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>{progress.xp} XP Inggris</span>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                playClickSound(progress.soundEnabled);
                setActiveTab('path');
                // Jump into first uncompleted unlocked lesson
                for (let uIdx = 0; uIdx < ENGLISH_UNITS.length; uIdx += 1) {
                  const unit = ENGLISH_UNITS[uIdx];
                  const uLock = getEnglishUnitLockReason(uIdx, progress.completedLessons);
                  if (uLock) break;
                  const nextIdx = unit.lessons.findIndex((l) => !progress.completedLessons[l.id]);
                  if (nextIdx !== -1) {
                    handleStartLesson(uIdx, nextIdx);
                    return;
                  }
                  if (!isEnglishReviewPassed(unit.id, progress.completedLessons)) {
                    handleStartReview(uIdx);
                    return;
                  }
                }
                handleStartLesson(0, 0);
              }}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 border-b-4 border-indigo-800 text-white font-display font-bold text-sm sm:text-base btn-tactile cursor-pointer whitespace-nowrap"
            >
              <Headphones className="w-5 h-5" />
              <span>{completedRegularLessons > 0 ? 'Lanjutkan Belajar' : 'Mulai Unit 1'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playClickSound(progress.soundEnabled);
                setActiveTab('dictionary');
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 border-b-4 border-slate-300 text-slate-700 font-display font-bold text-sm btn-tactile cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              <span>Buka Kamus Suara</span>
            </button>
          </div>
        </section>

        {/* Lock Notice Banner */}
        {lockNotice && (
          <div
            role="status"
            className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-sm text-amber-900"
          >
            <div className="flex items-center gap-2 font-semibold">
              <Lock className="w-4 h-4 text-amber-700 shrink-0" />
              <span>{lockNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setLockNotice(null)}
              className="text-xs font-bold text-amber-800 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Tutup
            </button>
          </div>
        )}

        {/* TAB 1: Sequential Learning Path */}
        {activeTab === 'path' && (
          <div className="max-w-2xl mx-auto space-y-10">
            <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-slate-500">
              <span>Progres jalur: {completedRegularLessons} dari {totalRegularLessons} materi</span>
              <span className="tabular-nums">
                {Math.round((completedRegularLessons / Math.max(totalRegularLessons, 1)) * 100)}%
              </span>
            </div>

            {ENGLISH_UNITS.map((unit, uIdx) => {
              const unitLockReason = getEnglishUnitLockReason(uIdx, progress.completedLessons);
              const unitUnlocked = !unitLockReason;
              const allUnitLessonsDone = unit.lessons.every((l) =>
                Boolean(progress.completedLessons[l.id])
              );
              const reviewId = getEnglishReviewLessonId(unit.id);
              const reviewRecord = progress.completedLessons[reviewId];
              const reviewPassed = isEnglishReviewPassed(unit.id, progress.completedLessons);

              const totalNodes = unit.lessons.length + 1;
              const offsets = Array.from(
                { length: totalNodes },
                (_, idx) => CURVE_OFFSETS[idx % CURVE_OFFSETS.length]
              );

              return (
                <section key={unit.id} className="space-y-2">
                  {/* Unit Header Card */}
                  <div
                    className={`rounded-3xl p-5 sm:p-6 border-b-4 text-white flex items-center justify-between gap-4 ${
                      unitUnlocked
                        ? `${unit.bannerBg} ${unit.bannerBorder}`
                        : 'bg-slate-400 border-slate-500'
                    }`}
                  >
                    <div className="min-w-0">
                      <h2 className="font-display font-bold text-xl sm:text-2xl tracking-tight">
                        {unit.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-white/90 mt-1">{unit.subtitle}</p>
                    </div>
                    {!unitUnlocked && <Lock className="w-6 h-6 text-white/85 shrink-0" />}
                  </div>

                  {/* Winding Path Nodes */}
                  <div className="flex flex-col items-center pt-5 pb-2">
                    {unit.lessons.map((lesson, lIdx) => {
                      const record = progress.completedLessons[lesson.id];
                      const done = Boolean(record);
                      const lessonLockReason = getEnglishLessonLockReason(
                        unit,
                        lIdx,
                        progress.completedLessons
                      );
                      const locked = Boolean(lessonLockReason);
                      const offset = offsets[lIdx];
                      const nextOffset = offsets[lIdx + 1];
                      const connectorStatus = done
                        ? 'done'
                        : !locked
                        ? 'active'
                        : 'locked';

                      return (
                        <div key={lesson.id} className="w-full flex flex-col items-center">
                          <div
                            className="flex flex-col items-center"
                            style={{ transform: `translateX(${offset}px)` }}
                          >
                            <button
                              type="button"
                              onClick={() => handleStartLesson(uIdx, lIdx)}
                              className={`w-20 h-20 rounded-3xl flex flex-col items-center justify-center gap-0.5 border-b-4 transition-transform btn-tactile cursor-pointer ${
                                done
                                  ? 'bg-amber-400 hover:bg-amber-300 border-amber-600 text-amber-950'
                                  : locked
                                  ? 'bg-slate-200 border-slate-300 text-slate-500'
                                  : `${unit.bannerBg} ${unit.bannerBorder} text-white`
                              }`}
                              aria-label={lesson.title}
                            >
                              {done ? (
                                <Check className="w-7 h-7 stroke-[3]" />
                              ) : locked ? (
                                <Lock className="w-6 h-6" />
                              ) : (
                                <Headphones className="w-7 h-7" />
                              )}
                            </button>

                            <div className="mt-2 text-center max-w-[190px]">
                              <div
                                className={`font-display font-bold text-sm leading-tight ${
                                  locked ? 'text-slate-400' : 'text-slate-800'
                                }`}
                              >
                                {lesson.title}
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                {done
                                  ? `${record.bestAccuracy}% · +${lesson.xpReward} XP`
                                  : lesson.subtitle}
                              </div>
                              {done && (
                                <div className="flex justify-center gap-0.5 mt-1">
                                  {[1, 2, 3].map((n) => (
                                    <Star
                                      key={n}
                                      className={`w-3.5 h-3.5 ${
                                        n <= record.stars
                                          ? 'text-amber-400 fill-amber-400'
                                          : 'text-slate-200 fill-slate-100'
                                      }`}
                                    />
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          <PathConnector
                            fromOffset={offset}
                            toOffset={nextOffset}
                            status={connectorStatus}
                            accentColor="#F59E0B"
                            height={52}
                          />
                        </div>
                      );
                    })}

                    {/* Unit Refreshment Exam Node */}
                    {(() => {
                      const reviewOffset = offsets[unit.lessons.length];
                      const reviewLocked = !unitUnlocked || !allUnitLessonsDone;
                      return (
                        <div
                          className="flex flex-col items-center"
                          style={{ transform: `translateX(${reviewOffset}px)` }}
                        >
                          <button
                            type="button"
                            onClick={() => handleStartReview(uIdx)}
                            className={`w-20 h-20 rounded-3xl flex flex-col items-center justify-center border-b-4 btn-tactile cursor-pointer ${
                              reviewPassed
                                ? 'bg-amber-400 hover:bg-amber-300 border-amber-600 text-amber-950'
                                : reviewLocked
                                ? 'bg-slate-200 border-slate-300 text-slate-500'
                                : 'bg-indigo-600 hover:bg-indigo-500 border-indigo-800 text-white'
                            }`}
                            aria-label={`Ujian Penyegaran ${unit.title}`}
                          >
                            {reviewLocked ? (
                              <Lock className="w-6 h-6" />
                            ) : (
                              <Trophy className="w-7 h-7" />
                            )}
                          </button>

                          <div className="mt-2 text-center max-w-[210px]">
                            <div
                              className={`font-display font-bold text-sm leading-tight ${
                                reviewLocked ? 'text-slate-400' : 'text-slate-800'
                              }`}
                            >
                              Ujian Penyegaran
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {reviewPassed
                                ? `Lulus ${reviewRecord.bestAccuracy}% · Terbuka`
                                : `Min. ${ENGLISH_REVIEW_PASS_ACCURACY}% untuk lanjut unit`}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* TAB 2: Kamus Suara (Interactive Vocabulary Dictionary) */}
        {activeTab === 'dictionary' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {ENGLISH_CATEGORIES.map((cat) => {
                  const active = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        playClickSound(progress.soundEnabled);
                        setActiveCategory(cat.id);
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-display font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-indigo-600 border-indigo-700 text-white'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              <label className="relative block w-full md:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kata Inggris atau arti..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400"
                />
              </label>
            </div>

            {filteredVocab.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
                Kata yang dicari belum ditemukan. Coba kata lain ya.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredVocab.map((item) => {
                  const mastered = progress.masteredWords.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-indigo-200 transition-colors"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              {item.colorTag && (
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-slate-200 shrink-0"
                                  style={{ backgroundColor: item.colorTag }}
                                  aria-hidden="true"
                                />
                              )}
                              <h3 className="font-display font-bold text-xl text-slate-900">
                                {item.word}
                              </h3>
                            </div>
                            <p className="text-xs font-semibold text-indigo-600 mt-0.5">
                              Cara baca: {item.phonetic}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => speakEnglish(item.word, true, 0.84)}
                            aria-label={`Dengarkan ${item.word}`}
                            className="w-10 h-10 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <Volume2 className="w-5 h-5" />
                          </button>
                        </div>

                        <div className="text-base font-bold text-slate-800">{item.meaning}</div>

                        <button
                          type="button"
                          onClick={() => speakEnglish(item.exampleEn, true, 0.84)}
                          className="text-left text-xs text-slate-600 hover:text-indigo-700 cursor-pointer block"
                        >
                          <div className="font-medium">&ldquo;{item.exampleEn}&rdquo;</div>
                          <div className="text-slate-400 mt-0.5">{item.exampleId}</div>
                        </button>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => speakEnglish(item.word, true, 0.64)}
                          className="text-xs font-semibold text-slate-500 hover:text-indigo-700 cursor-pointer"
                        >
                          Putar pelan
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleMastered(item.id)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                            mastered
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          {mastered ? 'Sudah Bisa' : 'Tandai Bisa'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Quick Practice Quiz */}
        {activeTab === 'quiz' && (
          <div className="space-y-6">
            <div className="max-w-xl">
              <h2 className="font-display font-bold text-2xl text-slate-900">
                Latihan Cepat Bahasa Inggris
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Pilih satu mode 6 soal untuk mengulang pendengaran, arti kata, dan kalimat harian.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(
                [
                  {
                    mode: 'all',
                    title: 'Kuis Campuran',
                    desc: 'Gabungan soal mendengar, arti kata, dan situasi sehari-hari.',
                    icon: Zap,
                    tone: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                  },
                  {
                    mode: 'listen',
                    title: 'Dengar & Tebak',
                    desc: 'Latih telinga anak mengenali pengucapan kata bahasa Inggris.',
                    icon: Headphones,
                    tone: 'bg-sky-50 text-sky-700 border-sky-200',
                  },
                  {
                    mode: 'translate',
                    title: 'Tebak Bahasa Inggris',
                    desc: 'Lihat arti bahasa Indonesia lalu pilih kosakata yang tepat.',
                    icon: BookOpen,
                    tone: 'bg-teal-50 text-teal-700 border-teal-200',
                  },
                  {
                    mode: 'sentences',
                    title: 'Situasi & Kalimat',
                    desc: 'Pilih ungkapan sopan dan kalimat pendek sesuai kebiasaan.',
                    icon: MessageSquareText,
                    tone: 'bg-amber-50 text-amber-700 border-amber-200',
                  },
                ] as const
              ).map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.mode}
                    type="button"
                    onClick={() => handleStartQuickQuiz(card.mode)}
                    className="bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-indigo-300 rounded-3xl p-6 text-left flex items-start gap-4 transition-colors cursor-pointer"
                  >
                    <div
                      className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${card.tone}`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <div className="font-display font-bold text-lg text-slate-900">
                        {card.title}
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">{card.desc}</p>
                      <div className="pt-1 text-xs font-bold text-indigo-700">
                        Mulai 6 soal · +25 XP
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 grid grid-cols-3 h-16"
        aria-label="Navigasi Bahasa Inggris"
      >
        {(
          [
            { id: 'path', label: 'Jalur', icon: MapIcon },
            { id: 'dictionary', label: 'Kamus', icon: BookOpen },
            { id: 'quiz', label: 'Kuis', icon: Zap },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                playClickSound(progress.soundEnabled);
                setActiveTab(item.id);
                setLockNotice(null);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                active ? 'text-indigo-600' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-bold">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Quiet Footer */}
      <footer className="hidden md:block bg-white border-t border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>Rintik Lab Bahasa Inggris</span>
          </div>
          <div className="flex items-center gap-5 font-semibold">
            <a
              href={HOME_URL}
              onClick={(e) => {
                e.preventDefault();
                stopSpeech();
                onBackToMain();
              }}
              className="hover:text-indigo-700 transition-colors cursor-pointer"
            >
              Kembali ke Rintik Lab : Fondasi
            </a>
            {onOpenLegal && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="hover:text-slate-900 cursor-pointer"
                >
                  Kebijakan Privasi
                </button>
                <button
                  type="button"
                  onClick={() => onOpenLegal('terms')}
                  className="hover:text-slate-900 cursor-pointer"
                >
                  Syarat &amp; Ketentuan
                </button>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
