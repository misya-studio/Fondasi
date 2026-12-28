import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Lightbulb,
  Lock,
  MessageSquareText,
  Mic,
  Play,
  Puzzle,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Type,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { APP_IMAGES } from '../data/assets';
import {
  estimatePhonicsMinutes,
  getAllPhonicsLessons,
  getPhonicsUnitsByStage,
  PHONICS_STAGES,
  PhonicsIconName,
  PhonicsLessonNode,
  PhonicsStage,
} from '../data/phonicsCurriculum';
import {
  ALPHABET_ENTRIES,
  generateReadingQuiz,
  READING_SENTENCES,
  READING_WORDS,
  ReadingMode,
  ReadingQuizQuestion,
  SYLLABLE_ROWS,
} from '../data/readingData';
import { ReadingProgress } from '../types/math';
import { isPhonicsStageUnlocked } from '../utils/access';
import {
  buildPhonicsStageSkipLesson,
  buildPhonicsUnitReviewLesson,
  getLessonSequentialLockReason,
  getUnitReviewId,
  getUnitSequentialLockReason,
  isReviewLessonId,
  isReviewPassed,
  isUnitPassedOrSkipped,
  REVIEW_PASS_ACCURACY,
} from '../utils/progression';
import { triggerHaptic } from '../utils/haptics';
import {
  hasIndonesianVoice,
  normalizeIndonesianSyllable,
  playClickSound,
  playCorrectSound,
  playFanfare,
  playTapPop,
  playWrongSound,
  speakIndonesian,
  speakIndonesianBlend,
  speakIndonesianLetter,
  speakIndonesianSyllable,
  stopSpeech,
} from '../utils/sound';
import { PathConnector } from './PathConnector';
import { SafeImage } from './SafeImage';

interface ReadingPanelProps {
  readingProgress: ReadingProgress;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  hasFullAccess: boolean;
  onToggleSound: () => void;
  onToggleVoice: () => void;
  onToggleMastered: (kind: 'letter' | 'word' | 'sentence', id: string) => void;
  onCompleteQuiz: (xpEarned: number) => void;
  onStartPhonicsLesson: (lesson: PhonicsLessonNode) => void;
}

type ReadingPanelTab = 'path' | ReadingMode;

const READING_TABS: { id: ReadingPanelTab; label: string }[] = [
  { id: 'path', label: 'Jalur Phonics' },
  { id: 'letters', label: 'Huruf A–Z' },
  { id: 'syllables', label: 'Suku Kata' },
  { id: 'words', label: 'Baca Kata' },
  { id: 'sentences', label: 'Kalimat' },
  { id: 'quiz', label: 'Kuis Baca' },
];

const CURVE_OFFSETS = [0, -48, -62, -18, 32, 56, 18];

function getPhonicsIcon(icon: PhonicsIconName, className = 'w-7 h-7') {
  switch (icon) {
    case 'volume':
      return <Volume2 className={className} />;
    case 'mic':
      return <Mic className={className} />;
    case 'puzzle':
      return <Puzzle className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'type':
      return <Type className={className} />;
    case 'message':
      return <MessageSquareText className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

const SYLLABLE_STYLES = [
  'bg-teal-50 border-teal-300 text-teal-800 hover:bg-teal-100',
  'bg-rose-50 border-rose-300 text-rose-800 hover:bg-rose-100',
  'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100',
];

export function ReadingPanel({
  readingProgress,
  soundEnabled,
  voiceEnabled,
  hasFullAccess,
  onToggleSound,
  onToggleVoice,
  onToggleMastered,
  onCompleteQuiz,
  onStartPhonicsLesson,
}: ReadingPanelProps) {
  const [mode, setMode] = useState<ReadingPanelTab>('path');

  // Phonics path state
  const [selectedStage, setSelectedStage] = useState<PhonicsStage>(1);
  const [focusedLessonId, setFocusedLessonId] = useState<string | null>(null);

  // Letters state
  const [letterFilter, setLetterFilter] = useState<'all' | 'vowel' | 'consonant'>('all');
  const [selectedLetter, setSelectedLetter] = useState<string>('A');

  // Syllables state
  const [selectedConsonant, setSelectedConsonant] = useState<string>('b');
  const [activeSylIndex, setActiveSylIndex] = useState<number | null>(null);

  // Words state
  const [wordCategory, setWordCategory] = useState<'dasar' | 'lanjut'>('dasar');
  const [selectedWordId, setSelectedWordId] = useState<string>(READING_WORDS[0].id);
  const [wordActiveSyl, setWordActiveSyl] = useState<number | null>(null);

  // Sentences state
  const [sentenceIdx, setSentenceIdx] = useState<number>(0);
  const [showSyllableHelper, setShowSyllableHelper] = useState<boolean>(true);
  const [activeWordIdx, setActiveWordIdx] = useState<number | null>(null);

  // Quiz state
  const [quizQuestions, setQuizQuestions] = useState<ReadingQuizQuestion[]>(() => generateReadingQuiz(8));
  const [quizIdx, setQuizIdx] = useState<number>(0);
  const [quizChoice, setQuizChoice] = useState<string | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [quizScore, setQuizScore] = useState<number>(0);
  const [quizFinished, setQuizFinished] = useState<boolean>(false);

  const [missingIdVoice, setMissingIdVoice] = useState(false);

  const sequenceTimersRef = useRef<number[]>([]);

  const clearSequenceTimers = () => {
    sequenceTimersRef.current.forEach((t) => window.clearTimeout(t));
    sequenceTimersRef.current = [];
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const checkVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        setMissingIdVoice(!hasIndonesianVoice());
      }
    };
    checkVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', checkVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', checkVoices);
      clearSequenceTimers();
      stopSpeech();
    };
  }, []);

  const completedPhonics = readingProgress.completedLessons ?? {};
  const allPhonicsLessons = getAllPhonicsLessons();
  const phonicsDoneCount = allPhonicsLessons.filter((l) => completedPhonics[l.id]).length;
  const phonicsPct = Math.round((phonicsDoneCount / Math.max(allPhonicsLessons.length, 1)) * 100);

  const stageStats = PHONICS_STAGES.map((meta) => {
    const units = getPhonicsUnitsByStage(meta.stage);
    const lessons = units.flatMap((u) => u.lessons);
    const done = lessons.filter((l) => completedPhonics[l.id]).length;
    return { meta, units, lessons, done };
  });

  const activeStageStat =
    stageStats.find((s) => s.meta.stage === selectedStage) ?? stageStats[0];
  const activeStageUnits = activeStageStat.units;
  const activeStageLessons = activeStageStat.lessons;
  const allPhonicsUnitsOrdered = PHONICS_STAGES.flatMap((s) => getPhonicsUnitsByStage(s.stage));

  let currentActivePhonicsId: string | null = null;
  let currentActivePhonicsLesson: PhonicsLessonNode | null = null;
  let currentActivePhonicsUnit: (typeof activeStageUnits)[number] | null = null;
  for (const unit of activeStageUnits) {
    if (isUnitPassedOrSkipped(allPhonicsUnitsOrdered, unit.id, completedPhonics)) continue;
    const allIdx = allPhonicsUnitsOrdered.findIndex((u) => u.id === unit.id);
    const firstIncomplete = unit.lessons.find((l) => !completedPhonics[l.id]);
    if (firstIncomplete) {
      currentActivePhonicsId = firstIncomplete.id;
      currentActivePhonicsLesson = firstIncomplete;
      currentActivePhonicsUnit = unit;
      break;
    }
    currentActivePhonicsId = getUnitReviewId(unit.id);
    currentActivePhonicsLesson = buildPhonicsUnitReviewLesson(unit, allIdx + 1);
    currentActivePhonicsUnit = unit;
    break;
  }
  const quickPhonicsIsReview = currentActivePhonicsLesson
    ? isReviewLessonId(currentActivePhonicsLesson.id)
    : false;

  const phonicsIndexMap = new Map<string, number>();
  allPhonicsLessons.forEach((l, idx) => phonicsIndexMap.set(l.id, idx));

  const visiblePhonicsUnits = activeStageUnits;

  const activeStageUnlocked = isPhonicsStageUnlocked(selectedStage, hasFullAccess);
  const firstActiveStageUnit = activeStageUnits[0];
  const isActiveStageSeqLocked = Boolean(
    firstActiveStageUnit &&
      getUnitSequentialLockReason(allPhonicsUnitsOrdered, firstActiveStageUnit.id, completedPhonics)
  );
  const prevStageUnits =
    selectedStage > 1 ? getPhonicsUnitsByStage((selectedStage - 1) as PhonicsStage) : [];
  const activeStageSkipLesson =
    activeStageUnlocked && isActiveStageSeqLocked
      ? buildPhonicsStageSkipLesson(prevStageUnits, activeStageStat.meta.shortLabel)
      : null;

  const totalMastered =
    readingProgress.masteredLetters.length +
    readingProgress.masteredWords.length +
    readingProgress.masteredSentences.length;
  const totalAvailable = ALPHABET_ENTRIES.length + READING_WORDS.length + READING_SENTENCES.length;

  const speak = (text: string, rate = 0.85) => {
    if (!voiceEnabled) return;
    speakIndonesian(text, true, rate);
  };

  // Switch tabs cleanly
  const handleChangeMode = (nextMode: ReadingPanelTab) => {
    clearSequenceTimers();
    stopSpeech();
    setActiveSylIndex(null);
    setWordActiveSyl(null);
    setActiveWordIdx(null);
    playClickSound(soundEnabled);
    setMode(nextMode);
  };

  const handleChangeStage = (stage: PhonicsStage) => {
    playClickSound(soundEnabled);
    setSelectedStage(stage);
    setFocusedLessonId(null);
  };

  // Filtered letters
  const filteredLetters = ALPHABET_ENTRIES.filter((entry) => {
    if (letterFilter === 'vowel') return entry.isVowel;
    if (letterFilter === 'consonant') return !entry.isVowel;
    return true;
  });
  const activeLetterObj =
    ALPHABET_ENTRIES.find((l) => l.letter === selectedLetter) ?? ALPHABET_ENTRIES[0];
  const isLetterMastered = readingProgress.masteredLetters.includes(activeLetterObj.letter);

  // Active syllable row
  const activeRow =
    SYLLABLE_ROWS.find((r) => r.consonant === selectedConsonant) ?? SYLLABLE_ROWS[0];

  const handlePlayAllSyllables = () => {
    clearSequenceTimers();
    activeRow.syllables.forEach((syl, idx) => {
      const timer = window.setTimeout(() => {
        setActiveSylIndex(idx);
        playTapPop(idx, soundEnabled);
        speakIndonesianSyllable(syl, voiceEnabled, 0.82);
        if (idx === activeRow.syllables.length - 1) {
          const resetTimer = window.setTimeout(() => setActiveSylIndex(null), 650);
          sequenceTimersRef.current.push(resetTimer);
        }
      }, idx * 780);
      sequenceTimersRef.current.push(timer);
    });
  };

  // Filtered words
  const visibleWords = READING_WORDS.filter((w) => w.category === wordCategory);
  const activeWord =
    READING_WORDS.find((w) => w.id === selectedWordId) ?? visibleWords[0] ?? READING_WORDS[0];
  const isWordMastered = readingProgress.masteredWords.includes(activeWord.id);

  const handleBlendWord = () => {
    clearSequenceTimers();
    activeWord.syllables.forEach((syl, idx) => {
      const t = window.setTimeout(() => {
        setWordActiveSyl(idx);
        playTapPop(idx, soundEnabled);
        speakIndonesianSyllable(syl, voiceEnabled, 0.82);
      }, idx * 620);
      sequenceTimersRef.current.push(t);
    });
    const fullTimer = window.setTimeout(() => {
      setWordActiveSyl(null);
      playCorrectSound(soundEnabled);
      speakIndonesian(activeWord.word.toLowerCase(), voiceEnabled, 0.9);
    }, activeWord.syllables.length * 620 + 250);
    sequenceTimersRef.current.push(fullTimer);
  };

  // Active sentence
  const activeSentence = READING_SENTENCES[sentenceIdx] ?? READING_SENTENCES[0];
  const isSentenceMastered = readingProgress.masteredSentences.includes(activeSentence.id);

  const handleReadSentence = () => {
    clearSequenceTimers();
    activeSentence.words.forEach((w, idx) => {
      const t = window.setTimeout(() => {
        setActiveWordIdx(idx);
        speak(w.replace(/[.,!?]/g, ''), 0.82);
        if (idx === activeSentence.words.length - 1) {
          const endT = window.setTimeout(() => setActiveWordIdx(null), 700);
          sequenceTimersRef.current.push(endT);
        }
      }, idx * 680);
      sequenceTimersRef.current.push(t);
    });
  };

  // Quiz handlers
  const currentQuizQ = quizQuestions[quizIdx];

  const getQuizSpeakText = (q: ReadingQuizQuestion): string => {
    if (q.displayMode === 'missing_syllable' && q.displayParts?.[0]) {
      const syl = q.displayParts[0];
      const spokenSyl = normalizeIndonesianSyllable(syl);
      return q.speakText.replace(`${syl}, apa ya?`, `${spokenSyl}, apa ya?`);
    }
    return q.speakText;
  };

  const handleCheckQuiz = () => {
    if (!currentQuizQ || !quizChoice || quizFeedback !== 'idle') return;
    if (quizChoice === currentQuizQ.answer) {
      setQuizFeedback('correct');
      setQuizScore((s) => s + 1);
      playCorrectSound(soundEnabled);
    } else {
      setQuizFeedback('wrong');
      playWrongSound(soundEnabled);
    }
  };

  const handleNextQuiz = () => {
    playClickSound(soundEnabled);
    if (quizIdx + 1 >= quizQuestions.length) {
      setQuizFinished(true);
      playFanfare(soundEnabled);
      speak('Hebat sekali! Kamu sudah menyelesaikan kuis membaca.', 0.92);
      onCompleteQuiz(15);
    } else {
      setQuizIdx((i) => i + 1);
      setQuizChoice(null);
      setQuizFeedback('idle');
    }
  };

  const handleRestartQuiz = () => {
    playClickSound(soundEnabled);
    setQuizQuestions(generateReadingQuiz(8));
    setQuizIdx(0);
    setQuizChoice(null);
    setQuizFeedback('idle');
    setQuizScore(0);
    setQuizFinished(false);
  };

  return (
    <div className="space-y-5 pb-10">
      {/* Header Banner (Outside Math Classes) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-teal-700">
              Di Luar Kelas · Metode Phonics Bahasa Indonesia · Tanpa Batas Nyawa
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 mt-0.5 text-balance">
              Belajar Membaca
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-xl">
              Jalur belajar bertahap {PHONICS_STAGES.length} jilid metode phonics (24 unit · {allPhonicsLessons.length} kartu): dari vokal, huruf cermin b/d/m/n, A–Z lengkap, KVK, ng/ny penuh, diftong, klaster, imbuhan, tanda baca, hingga wisuda cerita pendek.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <div className="w-40 sm:w-56 h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-teal-600 rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(phonicsPct, 4)}%` }}
                />
              </div>
              <span className="text-xs font-bold text-slate-600 tabular-nums whitespace-nowrap">
                {phonicsDoneCount}/{allPhonicsLessons.length} kartu ({phonicsPct}%) · {totalMastered}/{totalAvailable} papan bebas
              </span>
            </div>
          </div>

          <div className="hidden sm:block w-20 h-20 shrink-0">
            <SafeImage
              src={APP_IMAGES.kokoStar}
              alt="Maskot menemani belajar membaca"
              className="w-full h-full object-contain"
              fallbackLabel="Membaca"
            />
          </div>
        </div>

        {/* Compact mobile/tablet sound & voice quick toggle */}
        <div className="flex xl:hidden items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer whitespace-nowrap"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-600" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
            Suara: {soundEnabled ? 'Aktif' : 'Mati'}
          </button>
          <button
            type="button"
            onClick={onToggleVoice}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className={`w-3.5 h-3.5 ${voiceEnabled ? 'text-teal-600' : 'text-slate-400'}`} />
            Bacakan: {voiceEnabled ? 'Aktif' : 'Mati'}
          </button>
        </div>
        {voiceEnabled && missingIdVoice && (
          <p className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">
            Suara Bahasa Indonesia belum aktif di perangkat ini. Aktifkan paket Bahasa Indonesia di pengaturan Text-to-Speech HP agar pelafalan akurat.
          </p>
        )}

        {/* 1-Tap Quick Start Card for Mobile & Instant Play */}
        {mode === 'path' && currentActivePhonicsLesson && currentActivePhonicsUnit && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap', soundEnabled);
              playClickSound(soundEnabled);
              onStartPhonicsLesson(currentActivePhonicsLesson);
            }}
            className={`w-full rounded-2xl p-3.5 sm:p-4 border-2 border-b-4 flex items-center justify-between gap-3 text-left btn-tactile cursor-pointer ${
              !activeStageUnlocked
                ? 'bg-amber-50 border-amber-300 border-b-amber-400'
                : quickPhonicsIsReview
                ? 'bg-violet-50 border-violet-300 border-b-violet-400'
                : 'bg-teal-50 border-teal-300 border-b-teal-400'
            }`}
          >
            <div className="min-w-0">
              <div
                className={`text-[11px] font-bold uppercase tracking-wide ${
                  !activeStageUnlocked
                    ? 'text-amber-700'
                    : quickPhonicsIsReview
                    ? 'text-violet-700'
                    : 'text-teal-700'
                }`}
              >
                {!activeStageUnlocked
                  ? `${activeStageStat.meta.shortLabel} · Akses Penuh`
                  : quickPhonicsIsReview
                  ? `${activeStageStat.meta.shortLabel} · Ujian Lanjut`
                  : `Lanjut Belajar · ${activeStageStat.meta.shortLabel}`}
              </div>
              <div className="font-display font-bold text-base sm:text-lg text-slate-900 leading-tight truncate mt-0.5">
                {currentActivePhonicsLesson.title}
              </div>
              <div className="text-xs font-medium text-slate-600 mt-0.5 tabular-nums">
                {currentActivePhonicsLesson.questions.length} soal · ~{estimatePhonicsMinutes(currentActivePhonicsLesson.questions.length, selectedStage)} mnt · +{currentActivePhonicsLesson.xpReward} XP
              </div>
            </div>
            <span
              className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-display font-bold text-sm border-b-4 ${
                !activeStageUnlocked
                  ? 'bg-amber-400 border-amber-600 text-amber-950'
                  : quickPhonicsIsReview
                  ? 'bg-violet-600 border-violet-800 text-white'
                  : 'bg-teal-600 border-teal-800 text-white'
              }`}
            >
              {!activeStageUnlocked ? (
                <>
                  <Lock className="w-4 h-4" />
                  Buka
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  Mulai
                </>
              )}
            </span>
          </button>
        )}

        {/* Mode Segmented Navigation */}
        <div
          className="flex gap-1.5 p-1.5 bg-slate-100 rounded-2xl overflow-x-auto"
          role="tablist"
          aria-label="Mode belajar membaca"
        >
          {READING_TABS.map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleChangeMode(tab.id)}
                className={`flex-1 min-w-[92px] py-2 px-3 rounded-xl font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white text-teal-700 shadow-sm border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* ==================== MODE 0: JALUR PHONICS (PER UNIT) ==================== */}
      {mode === 'path' && (
        <div className="space-y-5">
          {/* 7-Jilid Selector → di bawahnya Unit → isinya Kartu */}
          <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-display font-bold text-sm text-slate-800">
                Pilih Jilid Belajar ({PHONICS_STAGES.length} Jilid)
              </span>
              <span className="text-xs font-semibold text-slate-500 tabular-nums">
                {phonicsDoneCount}/{allPhonicsLessons.length} kartu selesai
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {stageStats.map(({ meta, units, lessons, done }) => {
                const active = selectedStage === meta.stage;
                const stageUnlocked = isPhonicsStageUnlocked(meta.stage, hasFullAccess);
                const stageComplete =
                  (done === lessons.length && lessons.length > 0) ||
                  (units.length > 0 &&
                    isUnitPassedOrSkipped(
                      allPhonicsUnitsOrdered,
                      units[units.length - 1].id,
                      completedPhonics
                    ));
                const stageSeqLocked = Boolean(
                  units[0] &&
                    getUnitSequentialLockReason(allPhonicsUnitsOrdered, units[0].id, completedPhonics)
                );
                const pct = stageComplete
                  ? 100
                  : Math.round((done / Math.max(lessons.length, 1)) * 100);
                return (
                  <button
                    key={meta.stage}
                    type="button"
                    onClick={() => handleChangeStage(meta.stage)}
                    title={meta.description}
                    className={`p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer min-w-0 space-y-1 ${
                      active
                        ? 'bg-teal-50 border-teal-500 shadow-sm'
                        : stageComplete
                        ? 'bg-amber-50 border-amber-300'
                        : 'bg-slate-50 border-slate-200 hover:border-teal-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`font-display font-bold text-xs truncate flex items-center gap-1 ${
                          active ? 'text-teal-800' : 'text-slate-800'
                        }`}
                      >
                        {(!stageUnlocked || stageSeqLocked) && (
                          <Lock
                            className={`w-3 h-3 shrink-0 ${
                              !stageUnlocked ? 'text-amber-600' : 'text-slate-400'
                            }`}
                          />
                        )}
                        {meta.shortLabel}
                      </span>
                      <span className="text-[11px] font-bold text-slate-500 tabular-nums shrink-0">
                        {stageComplete
                          ? 'Lulus'
                          : !stageUnlocked
                          ? 'Pro'
                          : stageSeqLocked
                          ? 'Tes'
                          : `${done}/${lessons.length}`}
                      </span>
                    </div>
                    <div className="text-[10px] font-medium text-slate-500 truncate">
                      {units.length} unit · {lessons.length} kartu
                    </div>
                    <div className="h-1.5 bg-white rounded-full overflow-hidden border border-slate-200">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: meta.accentHex }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
              <p className="text-xs text-slate-600">
                <span className="font-bold text-teal-700">
                  {activeStageStat.meta.label} ({activeStageUnits.length} unit · {activeStageLessons.length} kartu):
                </span>{' '}
                {activeStageStat.meta.description}
              </p>
              {activeStageSkipLesson && (
                <button
                  type="button"
                  onClick={() => {
                    playClickSound(soundEnabled);
                    onStartPhonicsLesson(activeStageSkipLesson);
                  }}
                  className="py-2 px-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 border-b-4 border-violet-800 text-white font-display font-bold text-xs flex items-center justify-center gap-1.5 btn-tactile cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  Tes Loncat ke {activeStageStat.meta.shortLabel}
                </button>
              )}
            </div>
          </section>

          {/* Winding Phonics Unit Path */}
          <div className="space-y-8">
            {visiblePhonicsUnits.map((unit, unitIdx) => {
              const allUnitIdx = allPhonicsUnitsOrdered.findIndex((u) => u.id === unit.id);
              const displayUnitNum = allUnitIdx + 1;
              const prevUnit = allUnitIdx > 0 ? allPhonicsUnitsOrdered[allUnitIdx - 1] : null;
              const unitStageUnlocked = isPhonicsStageUnlocked(unit.stage, hasFullAccess);
              const unitSeqLock = getUnitSequentialLockReason(
                allPhonicsUnitsOrdered,
                unit.id,
                completedPhonics
              );
              const reviewLesson = buildPhonicsUnitReviewLesson(unit, displayUnitNum);
              const skipToThisUnitLesson =
                prevUnit && unitStageUnlocked
                  ? {
                      ...buildPhonicsUnitReviewLesson(prevUnit, allUnitIdx),
                      title: `Tes Loncat ke Unit ${unitIdx + 1}`,
                      subtitle: `Lulus min. ${REVIEW_PASS_ACCURACY}% untuk langsung membuka ${unit.title}`,
                    }
                  : null;
              const unitNodes: PhonicsLessonNode[] = [...unit.lessons, reviewLesson];
              const unitDoneCount = unit.lessons.filter((l) => completedPhonics[l.id]).length;
              const unitReviewPassed = isReviewPassed(completedPhonics, unit.id);
              const unitPassedOrSkipped = isUnitPassedOrSkipped(
                allPhonicsUnitsOrdered,
                unit.id,
                completedPhonics
              );

              return (
                <section key={unit.id} id={unit.id} className="space-y-6">
                  <div
                    className={`${
                      unitSeqLock ? 'bg-slate-500 border-slate-700' : `${unit.accentBg} ${unit.accentBorder}`
                    } border-b-4 rounded-2xl p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white/85 mb-0.5 flex items-center gap-1.5">
                        {unitSeqLock && <Lock className="w-3.5 h-3.5 shrink-0" />}
                        <span>
                          Jilid {unit.stage} · Unit {unitIdx + 1} · {unit.focusTag} · {unit.lessons.length} kartu + ujian
                        </span>
                      </div>
                      <h2 className="font-display font-bold text-xl sm:text-2xl leading-tight">
                        {unit.title}
                      </h2>
                      <p className="text-white/95 text-sm mt-1 max-w-xl">
                        {unitSeqLock ?? unit.capaian}
                      </p>
                    </div>
                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 text-right">
                      <div className="hidden sm:block">
                        <div className="text-xs font-semibold text-white/80">
                          {unitPassedOrSkipped ? 'Lulus' : 'Kartu'}
                        </div>
                        <div className="font-display font-bold text-xl tabular-nums">
                          {unitDoneCount}/{unit.lessons.length}
                        </div>
                      </div>
                      {unitStageUnlocked && unitSeqLock && skipToThisUnitLesson ? (
                        <button
                          type="button"
                          onClick={() => {
                            playClickSound(soundEnabled);
                            onStartPhonicsLesson(skipToThisUnitLesson);
                          }}
                          className="py-2 px-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 border-b-4 border-violet-800 text-white font-display font-bold text-xs flex items-center gap-1.5 btn-tactile cursor-pointer whitespace-nowrap"
                        >
                          <Trophy className="w-3.5 h-3.5" />
                          Tes Loncat Unit
                        </button>
                      ) : unitStageUnlocked && !unitReviewPassed && !unitPassedOrSkipped ? (
                        <button
                          type="button"
                          onClick={() => {
                            playClickSound(soundEnabled);
                            onStartPhonicsLesson(reviewLesson);
                          }}
                          className="py-2 px-3.5 rounded-xl bg-white/20 hover:bg-white/30 border border-white/35 text-white font-display font-bold text-xs flex items-center gap-1.5 btn-tactile cursor-pointer whitespace-nowrap"
                        >
                          <Trophy className="w-3.5 h-3.5" />
                          Tes Loncat Unit
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {/* S-Curve Nodes with dashed connectors */}
                  <div className="relative py-4 flex flex-col items-center overflow-x-clip">
                    {unitNodes.map((lesson, lIdx) => {
                      const isReview = isReviewLessonId(lesson.id);
                      const globalIdx = isReview
                        ? (phonicsIndexMap.get(unit.lessons[unit.lessons.length - 1]?.id ?? '') ?? 0) + 1
                        : phonicsIndexMap.get(lesson.id) ?? 0;
                      const prevLesson = lIdx > 0 ? unitNodes[lIdx - 1] : null;
                      const prevGlobalIdx =
                        prevLesson !== null
                          ? phonicsIndexMap.get(prevLesson.id) ?? Math.max(0, globalIdx - 1)
                          : 0;
                      const offset = CURVE_OFFSETS[(globalIdx + unitIdx) % CURVE_OFFSETS.length];
                      const prevOffset =
                        prevLesson !== null
                          ? CURVE_OFFSETS[(prevGlobalIdx + unitIdx) % CURVE_OFFSETS.length]
                          : offset;

                      const completion = completedPhonics[lesson.id];
                      const isCompleted = isReview
                        ? isReviewPassed(completedPhonics, unit.id)
                        : Boolean(completion);
                      const isPrevCompleted = prevLesson ? Boolean(completedPhonics[prevLesson.id]) : false;
                      const isStageUnlocked = isPhonicsStageUnlocked(unit.stage, hasFullAccess);
                      const seqLockReason = getLessonSequentialLockReason(
                        allPhonicsUnitsOrdered,
                        lesson.id,
                        completedPhonics
                      );
                      const isUnlocked = isStageUnlocked && !seqLockReason;
                      const isCurrent = isUnlocked && lesson.id === currentActivePhonicsId;
                      const isFocused =
                        focusedLessonId === lesson.id ||
                        (focusedLessonId === null && isCurrent);
                      const connectorStatus = isPrevCompleted
                        ? 'done'
                        : isCurrent
                        ? 'active'
                        : 'locked';

                      return (
                        <div
                          key={lesson.id}
                          className="relative flex flex-col items-center w-full max-w-md"
                        >
                          {lIdx > 0 && (
                            <PathConnector
                              fromOffset={prevOffset}
                              toOffset={offset}
                              status={connectorStatus}
                              accentColor="#F59E0B"
                            />
                          )}

                          {lIdx === 1 && (
                            <div
                              className={`hidden md:block absolute top-14 w-24 h-24 pointer-events-none select-none ${
                                offset <= 0 ? 'right-6' : 'left-6'
                              }`}
                            >
                              <SafeImage
                                src={unitIdx % 2 === 0 ? APP_IMAGES.taroCheer : APP_IMAGES.kokoStar}
                                alt="Maskot pendamping phonics"
                                className="w-full h-full object-contain animate-float-gentle mix-blend-multiply"
                              />
                            </div>
                          )}

                          <div
                            className="flex flex-col items-center transition-transform relative z-10"
                            style={{ transform: `translateX(${offset}px)` }}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic('tap', soundEnabled);
                                playClickSound(soundEnabled);
                                setFocusedLessonId(focusedLessonId === lesson.id ? null : lesson.id);
                              }}
                              aria-label={`${lesson.title}${!isUnlocked ? ', terkunci' : isCompleted ? ', selesai' : ', siap dimulai'}`}
                              className={`relative w-20 h-20 rounded-full flex items-center justify-center border-b-[6px] btn-tactile cursor-pointer ${
                                !isStageUnlocked
                                  ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-400 border-2'
                                  : seqLockReason
                                  ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-400 border-2'
                                  : isCompleted
                                  ? 'bg-amber-400 hover:bg-amber-300 border-amber-600 text-amber-950'
                                  : isReview
                                  ? 'bg-violet-600 hover:bg-violet-500 border-violet-800 text-white ring-4 ring-violet-200'
                                  : isCurrent
                                  ? 'bg-teal-600 hover:bg-teal-500 border-teal-800 text-white ring-4 ring-teal-200 animate-active-node'
                                  : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-600 border-2'
                              }`}
                            >
                              {!isUnlocked ? (
                                <Lock className="w-7 h-7" />
                              ) : isCompleted ? (
                                isReview ? (
                                  <Trophy className="w-8 h-8" />
                                ) : (
                                  <Check className="w-9 h-9 stroke-[3]" />
                                )
                              ) : isReview ? (
                                <Trophy className="w-8 h-8" />
                              ) : (
                                getPhonicsIcon(lesson.icon, 'w-8 h-8')
                              )}
                            </button>

                            {completion && (
                              <div
                                className="flex items-center gap-0.5 mt-2"
                                aria-label={`${completion.stars} dari 3 bintang`}
                              >
                                {[1, 2, 3].map((s) => (
                                  <Star
                                    key={s}
                                    className={`w-4 h-4 ${
                                      s <= completion.stars
                                        ? 'fill-amber-400 text-amber-500'
                                        : 'fill-slate-200 text-slate-300'
                                    }`}
                                  />
                                ))}
                              </div>
                            )}

                            <div className="mt-1.5 text-center max-w-[185px]">
                              <div
                                className={`font-display font-bold text-sm leading-tight ${
                                  isReview
                                    ? isUnlocked
                                      ? 'text-violet-800'
                                      : 'text-slate-400'
                                    : isCompleted || isCurrent
                                    ? 'text-slate-900'
                                    : isUnlocked
                                    ? 'text-slate-700'
                                    : 'text-slate-400'
                                }`}
                              >
                                {lesson.title}
                              </div>
                              {isReview && (
                                <div className="text-[10px] font-bold text-slate-500 mt-0.5">
                                  Wajib lulus min. {REVIEW_PASS_ACCURACY}%
                                </div>
                              )}
                            </div>
                          </div>

                          {isFocused && (
                            <div className="mt-3 w-full max-w-xs bg-white border-2 border-slate-200 rounded-2xl p-4 shadow-sm animate-pop-in relative z-10">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="font-display font-bold text-base text-slate-900">
                                    {lesson.title}
                                  </div>
                                  <div className="text-xs text-slate-500 mt-0.5">
                                    {lesson.subtitle} · +{lesson.xpReward} XP
                                  </div>
                                </div>
                                <span className="text-xs font-bold text-slate-500 tabular-nums shrink-0 text-right">
                                  {lesson.questions.length} soal · ~{estimatePhonicsMinutes(lesson.questions.length, selectedStage)} mnt
                                </span>
                              </div>
                              {completion && (
                                <div className="mt-2 text-xs font-semibold text-slate-600 tabular-nums">
                                  Nilai terbaik: {completion.bestAccuracy}% · {completion.completedCount}× dimainkan
                                  {isReview && !isCompleted && (
                                    <span className="block text-amber-700 mt-0.5">
                                      Belum mencapai {REVIEW_PASS_ACCURACY}%. Yuk ulangi agar unit berikutnya terbuka.
                                    </span>
                                  )}
                                </div>
                              )}
                              {isStageUnlocked && seqLockReason ? (
                                <div className="mt-3 space-y-2">
                                  <div className="p-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-600 flex items-start gap-2">
                                    <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                                    <span>{seqLockReason}</span>
                                  </div>
                                  {skipToThisUnitLesson && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        playClickSound(soundEnabled);
                                        onStartPhonicsLesson(skipToThisUnitLesson);
                                      }}
                                      className="w-full py-2.5 px-4 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-500 border-b-4 border-violet-800 text-white btn-tactile cursor-pointer"
                                    >
                                      <Trophy className="w-4 h-4" />
                                      Tes Loncat Unit
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    playClickSound(soundEnabled);
                                    onStartPhonicsLesson(lesson);
                                  }}
                                  className={`mt-3 w-full py-2.5 px-4 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 btn-tactile cursor-pointer ${
                                    !isStageUnlocked
                                      ? 'bg-amber-400 hover:bg-amber-300 border-b-4 border-amber-600 text-amber-950'
                                      : isCompleted
                                      ? 'bg-amber-400 hover:bg-amber-300 border-b-4 border-amber-600 text-amber-950'
                                      : isReview
                                      ? 'bg-violet-600 hover:bg-violet-500 border-b-4 border-violet-800 text-white'
                                      : 'bg-teal-600 hover:bg-teal-500 border-b-4 border-teal-800 text-white'
                                  }`}
                                >
                                  {!isStageUnlocked ? (
                                    <>
                                      <Lock className="w-4 h-4" />
                                      Buka Akses Penuh
                                    </>
                                  ) : (
                                    <>
                                      <Play className="w-4 h-4 fill-current" />
                                      {isReview
                                        ? isCompleted
                                          ? 'Ulangi Ujian'
                                          : unitDoneCount < unit.lessons.length
                                          ? 'Tes Loncat Unit'
                                          : 'Mulai Ujian Penyegaran'
                                        : isCompleted
                                        ? 'Ulangi Pelajaran'
                                        : 'Mulai Phonics'}
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== MODE 1: HURUF A-Z ==================== */}
      {mode === 'letters' && (
        <div className="space-y-4">
          {/* Spotlight Card */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
            <div className="grid sm:grid-cols-[auto_minmax(0,1fr)] gap-6 items-center">
              <button
                type="button"
                onClick={() => {
                  playTapPop(0, soundEnabled);
                  speakIndonesianLetter(
                    activeLetterObj.letter,
                    activeLetterObj.exampleWord,
                    voiceEnabled,
                    0.86,
                    false
                  );
                }}
                className={`w-36 h-36 sm:w-44 sm:h-44 mx-auto sm:mx-0 rounded-3xl border-2 border-b-[6px] flex flex-col items-center justify-center btn-tactile cursor-pointer ${activeLetterObj.accentBg} ${activeLetterObj.accentBorder}`}
                aria-label={`Dengarkan huruf ${activeLetterObj.letter}`}
              >
                <span className={`font-display font-bold text-6xl sm:text-7xl leading-none ${activeLetterObj.accentText}`}>
                  {activeLetterObj.letter}{activeLetterObj.letter.toLowerCase()}
                </span>
                <span className="text-xs font-semibold text-slate-600 mt-2">
                  {activeLetterObj.isVowel ? 'Huruf Vokal' : 'Huruf Konsonan'}
                </span>
              </button>

              <div className="space-y-3 text-center sm:text-left min-w-0">
                <div className="text-xs font-semibold text-slate-500">
                  Ketuk huruf atau suku kata untuk mendengarkan bunyinya
                </div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  {activeLetterObj.syllables.map((syl, idx) => (
                    <button
                      key={`${activeLetterObj.letter}-${idx}`}
                      type="button"
                      onClick={() => {
                        playTapPop(idx, soundEnabled);
                        speakIndonesianSyllable(syl, voiceEnabled, 0.82);
                      }}
                      className={`px-4 py-2 rounded-2xl border-2 border-b-4 font-display font-bold text-2xl sm:text-3xl btn-tactile cursor-pointer ${
                        SYLLABLE_STYLES[idx % SYLLABLE_STYLES.length]
                      }`}
                    >
                      {syl}
                    </button>
                  ))}
                  <span className="font-display font-bold text-2xl text-slate-400 mx-1">→</span>
                  <span className="font-display font-bold text-3xl sm:text-4xl text-slate-900">
                    {activeLetterObj.exampleWord}
                  </span>
                </div>
                <p className="text-sm text-slate-600">{activeLetterObj.meaningHint}</p>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound(soundEnabled);
                      speakIndonesianLetter(
                        activeLetterObj.letter,
                        activeLetterObj.exampleWord,
                        voiceEnabled,
                        0.88,
                        true
                      );
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 border-b-4 border-teal-800 text-white font-display font-bold text-sm btn-tactile cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                    Dengarkan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound(soundEnabled);
                      onToggleMastered('letter', activeLetterObj.letter);
                    }}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-display font-bold text-sm border-2 btn-tactile cursor-pointer ${
                      isLetterMastered
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {isLetterMastered ? 'Sudah Bisa' : 'Tandai Bisa (+3 XP)'}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Filter + Alphabet Grid */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display font-bold text-base text-slate-900">
                Papan Huruf A–Z ({readingProgress.masteredLetters.length}/26 dikuasai)
              </h2>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
                {[
                  { id: 'all' as const, label: 'Semua' },
                  { id: 'vowel' as const, label: 'Vokal (5)' },
                  { id: 'consonant' as const, label: 'Konsonan (21)' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      playClickSound(soundEnabled);
                      setLetterFilter(f.id);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                      letterFilter === f.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-7 md:grid-cols-9 gap-2.5">
              {filteredLetters.map((entry, idx) => {
                const selected = entry.letter === activeLetterObj.letter;
                const mastered = readingProgress.masteredLetters.includes(entry.letter);
                return (
                  <button
                    key={entry.letter}
                    type="button"
                    onClick={() => {
                      setSelectedLetter(entry.letter);
                      playTapPop(idx, soundEnabled);
                      speakIndonesianLetter(
                        entry.letter,
                        entry.exampleWord,
                        voiceEnabled,
                        0.86,
                        false
                      );
                    }}
                    className={`relative aspect-square rounded-2xl border-2 border-b-4 flex flex-col items-center justify-center btn-tactile cursor-pointer ${
                      selected
                        ? 'bg-teal-600 border-teal-800 text-white'
                        : entry.isVowel
                        ? 'bg-rose-50 border-rose-200 hover:border-rose-300 text-rose-800'
                        : 'bg-slate-50 border-slate-200 hover:border-teal-300 text-slate-800'
                    }`}
                  >
                    <span className="font-display font-bold text-2xl leading-none">
                      {entry.letter}
                    </span>
                    <span className={`text-[11px] font-semibold leading-none mt-0.5 ${selected ? 'text-white/80' : 'text-slate-500'}`}>
                      {entry.letter.toLowerCase()}
                    </span>
                    {mastered && (
                      <span
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm"
                        aria-label="Sudah dikuasai"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ==================== MODE 2: SUKU KATA (BA BI BU BE BO) ==================== */}
      {mode === 'syllables' && (
        <div className="space-y-4">
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-bold text-base text-slate-900">
                Pilih Huruf Awal
              </h2>
              <span className="text-xs font-semibold text-slate-500">
                Gabungan dengan vokal A, I, U, E, O
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {SYLLABLE_ROWS.map((row) => {
                const active = row.consonant === activeRow.consonant;
                return (
                  <button
                    key={row.consonant}
                    type="button"
                    onClick={() => {
                      clearSequenceTimers();
                      setActiveSylIndex(null);
                      setSelectedConsonant(row.consonant);
                      playClickSound(soundEnabled);
                    }}
                    className={`w-12 h-12 rounded-2xl border-2 border-b-4 font-display font-bold text-xl btn-tactile cursor-pointer ${
                      active
                        ? 'bg-teal-600 border-teal-800 text-white'
                        : 'bg-slate-50 border-slate-200 hover:border-teal-300 text-slate-800'
                    }`}
                  >
                    {row.label}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-xl text-slate-900">
                  Suku Kata {activeRow.label} ({activeRow.syllables.join(' · ')})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ketuk setiap kotak untuk mendengar bunyi suku katanya.
                </p>
              </div>
              <button
                type="button"
                onClick={handlePlayAllSyllables}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 border-b-4 border-teal-800 text-white font-display font-bold text-sm btn-tactile cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                Baca Semua
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2.5 sm:gap-3.5">
              {activeRow.syllables.map((syl, idx) => {
                const isLit = activeSylIndex === idx;
                return (
                  <button
                    key={syl}
                    type="button"
                    onClick={() => {
                      setActiveSylIndex(idx);
                      playTapPop(idx, soundEnabled);
                      speakIndonesianSyllable(syl, voiceEnabled, 0.82);
                      const t = window.setTimeout(() => setActiveSylIndex(null), 500);
                      sequenceTimersRef.current.push(t);
                    }}
                    className={`aspect-square rounded-2xl border-2 border-b-[6px] flex flex-col items-center justify-center transition-transform btn-tactile cursor-pointer ${
                      isLit
                        ? 'bg-teal-600 border-teal-800 text-white scale-105'
                        : SYLLABLE_STYLES[idx % SYLLABLE_STYLES.length]
                    }`}
                  >
                    <span className="font-display font-bold text-2xl sm:text-4xl leading-none">
                      {syl}
                    </span>
                    <span className={`text-[11px] font-semibold mt-1.5 ${isLit ? 'text-white/80' : 'text-slate-500'}`}>
                      {activeRow.consonant} + {syl[1]}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Contoh Kata dari Baris Suku Kata Ini */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="text-xs font-semibold text-slate-500">
                Contoh kata dengan awalan {activeRow.label}:
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {activeRow.sampleWords.map((item) => (
                  <button
                    key={item.word}
                    type="button"
                    onClick={() => {
                      playClickSound(soundEnabled);
                      speakIndonesianBlend(item.syllables, item.word, voiceEnabled, 0.86);
                    }}
                    className="p-3 rounded-xl bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-center transition-colors cursor-pointer"
                  >
                    <div className="font-display font-bold text-lg leading-tight">
                      <span className="text-teal-700">{item.syllables[0]}</span>
                      <span className="text-slate-300">-</span>
                      <span className="text-rose-600">{item.syllables[1]}</span>
                    </div>
                    <div className="text-xs font-semibold text-slate-500 mt-1 flex items-center justify-center gap-1">
                      <Volume2 className="w-3 h-3" />
                      {item.word}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ==================== MODE 3: BACA KATA ==================== */}
      {mode === 'words' && (
        <div className="space-y-4">
          {/* Interactive Word Stage */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-5">
            <div className="text-xs font-semibold text-slate-500">
              Ketuk setiap potongan suku kata, lalu tekan Gabung &amp; Baca
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              {activeWord.syllables.map((syl, idx) => {
                const isLit = wordActiveSyl === idx;
                return (
                  <div key={`${activeWord.id}-${idx}`} className="flex items-center gap-3 sm:gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        setWordActiveSyl(idx);
                        playTapPop(idx, soundEnabled);
                        speakIndonesianSyllable(syl, voiceEnabled, 0.82);
                        const t = window.setTimeout(() => setWordActiveSyl(null), 480);
                        sequenceTimersRef.current.push(t);
                      }}
                      className={`min-w-[88px] sm:min-w-[116px] px-5 py-5 sm:py-6 rounded-3xl border-2 border-b-[6px] font-display font-bold text-4xl sm:text-5xl transition-transform btn-tactile cursor-pointer ${
                        isLit
                          ? 'bg-teal-600 border-teal-800 text-white scale-105'
                          : SYLLABLE_STYLES[idx % SYLLABLE_STYLES.length]
                      }`}
                    >
                      {syl}
                    </button>
                    {idx < activeWord.syllables.length - 1 && (
                      <span className="font-display font-bold text-2xl text-slate-300">-</span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="space-y-1">
              <div className="font-display font-bold text-3xl text-slate-900">
                {activeWord.word}
              </div>
              <p className="text-sm text-slate-600">{activeWord.hint}</p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleBlendWord}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-teal-600 hover:bg-teal-500 border-b-4 border-teal-800 text-white font-display font-bold text-base btn-tactile cursor-pointer"
              >
                <Volume2 className="w-5 h-5" />
                Gabung &amp; Baca
              </button>
              <button
                type="button"
                onClick={() => {
                  playClickSound(soundEnabled);
                  onToggleMastered('word', activeWord.id);
                }}
                className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl border-2 font-display font-bold text-base btn-tactile cursor-pointer ${
                  isWordMastered
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <CheckCircle2 className="w-5 h-5" />
                {isWordMastered ? 'Sudah Lancar' : 'Sudah Bisa (+4 XP)'}
              </button>
            </div>
          </section>

          {/* Word Picker List */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display font-bold text-base text-slate-900">
                Daftar Kata ({readingProgress.masteredWords.length}/{READING_WORDS.length} dikuasai)
              </h2>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
                {[
                  { id: 'dasar' as const, label: 'Dasar (16)' },
                  { id: 'lanjut' as const, label: 'Lanjut (12)' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      playClickSound(soundEnabled);
                      setWordCategory(cat.id);
                      const first = READING_WORDS.find((w) => w.category === cat.id);
                      if (first) setSelectedWordId(first.id);
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                      wordCategory === cat.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {visibleWords.map((w) => {
                const selected = w.id === activeWord.id;
                const mastered = readingProgress.masteredWords.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      clearSequenceTimers();
                      setWordActiveSyl(null);
                      setSelectedWordId(w.id);
                      playClickSound(soundEnabled);
                      speak(w.word, 0.85);
                    }}
                    className={`relative p-3 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-teal-50 border-teal-400 text-teal-900'
                        : 'bg-slate-50 border-slate-200 hover:border-teal-300 text-slate-800'
                    }`}
                  >
                    <div className="font-display font-bold text-base leading-tight">{w.word}</div>
                    <div className="text-xs font-medium text-slate-500 mt-0.5">
                      {w.syllables.join('-')}
                    </div>
                    {mastered && (
                      <CheckCircle2 className="absolute top-2.5 right-2.5 w-4 h-4 text-emerald-600" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ==================== MODE 4: BACA KALIMAT ==================== */}
      {mode === 'sentences' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-semibold text-slate-500 tabular-nums">
              Kalimat {sentenceIdx + 1} dari {READING_SENTENCES.length} · Level {activeSentence.level}
            </div>
            <button
              type="button"
              onClick={() => {
                playClickSound(soundEnabled);
                setShowSyllableHelper((v) => !v);
              }}
              className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                showSyllableHelper
                  ? 'bg-teal-50 border-teal-300 text-teal-800'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              Bantu Suku Kata: {showSyllableHelper ? 'Nyala' : 'Mati'}
            </button>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 sm:p-8 text-center space-y-4">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {activeSentence.words.map((word, idx) => {
                const isLit = activeWordIdx === idx;
                return (
                  <button
                    key={`${activeSentence.id}-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveWordIdx(idx);
                      playTapPop(idx, soundEnabled);
                      speak(word.replace(/[.,!?]/g, ''), 0.8);
                      const t = window.setTimeout(() => setActiveWordIdx(null), 550);
                      sequenceTimersRef.current.push(t);
                    }}
                    className={`px-3.5 py-2 rounded-2xl font-display font-bold text-2xl sm:text-4xl transition-colors cursor-pointer ${
                      isLit
                        ? 'bg-teal-600 text-white'
                        : 'bg-white border border-slate-200 hover:border-teal-300 text-slate-900'
                    }`}
                  >
                    {word}
                  </button>
                );
              })}
            </div>

            {showSyllableHelper && (
              <div className="text-base sm:text-lg font-semibold text-teal-700">
                {activeSentence.syllableText}
              </div>
            )}

            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {activeSentence.tip}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  clearSequenceTimers();
                  setActiveWordIdx(null);
                  playClickSound(soundEnabled);
                  setSentenceIdx((i) => (i - 1 + READING_SENTENCES.length) % READING_SENTENCES.length);
                }}
                className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
                aria-label="Kalimat sebelumnya"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  clearSequenceTimers();
                  setActiveWordIdx(null);
                  playClickSound(soundEnabled);
                  setSentenceIdx((i) => (i + 1) % READING_SENTENCES.length);
                }}
                className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
                aria-label="Kalimat berikutnya"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleReadSentence}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 border-b-4 border-teal-800 text-white font-display font-bold text-sm btn-tactile cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                Bacakan Kalimat
              </button>
              <button
                type="button"
                onClick={() => {
                  playClickSound(soundEnabled);
                  onToggleMastered('sentence', activeSentence.id);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 font-display font-bold text-sm btn-tactile cursor-pointer ${
                  isSentenceMastered
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {isSentenceMastered ? 'Sudah Lancar' : 'Tandai Lancar (+5 XP)'}
              </button>
            </div>
          </div>

          {/* Quick Jump Dots */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 border-t border-slate-100">
            {READING_SENTENCES.map((s, idx) => {
              const active = idx === sentenceIdx;
              const done = readingProgress.masteredSentences.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    clearSequenceTimers();
                    setActiveWordIdx(null);
                    playClickSound(soundEnabled);
                    setSentenceIdx(idx);
                  }}
                  className={`w-9 h-9 rounded-xl font-display font-bold text-xs tabular-nums cursor-pointer border-2 transition-colors ${
                    active
                      ? 'bg-teal-600 border-teal-800 text-white'
                      : done
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-teal-300'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* ==================== MODE 5: KUIS MEMBACA ==================== */}
      {mode === 'quiz' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          {quizFinished ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-24 h-24 mx-auto">
                <SafeImage
                  src={APP_IMAGES.taroCheer}
                  alt="Maskot mengucapkan selamat"
                  className="w-full h-full object-contain"
                />
              </div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900">
                Kuis Membaca Selesai!
              </h2>
              <p className="text-sm text-slate-600">
                Kamu menjawab benar <span className="font-bold text-teal-700 tabular-nums">{quizScore}</span> dari <span className="tabular-nums">{quizQuestions.length}</span> soal dan mendapat <span className="font-bold text-amber-600">+15 XP</span>!
              </p>
              <button
                type="button"
                onClick={handleRestartQuiz}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-teal-600 hover:bg-teal-500 border-b-4 border-teal-800 text-white font-display font-bold text-base btn-tactile cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Main Kuis Lagi
              </button>
            </div>
          ) : currentQuizQ ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  Soal {quizIdx + 1} dari {quizQuestions.length} · Benar: {quizScore}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playClickSound(soundEnabled);
                    speakIndonesian(getQuizSpeakText(currentQuizQ), true, 0.84);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-xs font-bold cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  Putar Suara
                </button>
              </div>

              <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-teal-600 rounded-full transition-all duration-300"
                  style={{ width: `${Math.round(((quizIdx + (quizFeedback !== 'idle' ? 1 : 0)) / quizQuestions.length) * 100)}%` }}
                />
              </div>

              <div className="text-center space-y-4 py-2">
                <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 text-balance">
                  {currentQuizQ.prompt}
                </h2>

                {currentQuizQ.displayMode === 'missing_syllable' && currentQuizQ.displayParts && (
                  <div className="flex items-center justify-center gap-3">
                    <div className="px-6 py-4 rounded-2xl bg-teal-50 border-2 border-teal-300 font-display font-bold text-3xl text-teal-800">
                      {currentQuizQ.displayParts[0]}
                    </div>
                    <span className="font-display font-bold text-2xl text-slate-300">+</span>
                    <div className="min-w-[76px] px-6 py-4 rounded-2xl bg-rose-50 border-2 border-dashed border-rose-300 font-display font-bold text-3xl text-rose-700">
                      {quizChoice ?? '?'}
                    </div>
                  </div>
                )}

                {currentQuizQ.displayMode === 'match_word' && (
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound(soundEnabled);
                      speakIndonesian(getQuizSpeakText(currentQuizQ), true, 0.84);
                    }}
                    className="mx-auto inline-flex items-center gap-3 px-6 py-4 rounded-2xl bg-sky-50 hover:bg-sky-100 border-2 border-b-4 border-sky-300 text-sky-800 font-display font-bold text-lg btn-tactile cursor-pointer"
                  >
                    <Volume2 className="w-6 h-6" />
                    Dengarkan Katanya
                  </button>
                )}

                {currentQuizQ.displayMode === 'initial_letter' && currentQuizQ.displayParts && (
                  <div className="inline-block px-7 py-4 rounded-2xl bg-amber-50 border-2 border-amber-300 font-display font-bold text-4xl text-amber-900">
                    {currentQuizQ.displayParts[0]}
                  </div>
                )}

                <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-slate-500">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                  Petunjuk: {currentQuizQ.hint}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
                {currentQuizQ.options.map((opt) => {
                  const active = quizChoice === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={quizFeedback !== 'idle'}
                      onClick={() => {
                        playClickSound(soundEnabled);
                        setQuizChoice(opt.value);
                      }}
                      className={`py-4 px-3 rounded-2xl border-2 border-b-4 font-display font-bold text-2xl btn-tactile cursor-pointer ${
                        active
                          ? 'bg-teal-50 border-teal-500 text-teal-800'
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {quizFeedback === 'idle' ? (
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={!quizChoice}
                    onClick={handleCheckQuiz}
                    className="px-7 py-3 rounded-2xl bg-teal-600 hover:bg-teal-500 border-b-4 border-teal-800 text-white font-display font-bold text-base btn-tactile cursor-pointer disabled:bg-slate-200 disabled:border-slate-300 disabled:text-slate-400 disabled:cursor-not-allowed"
                  >
                    Periksa Jawaban
                  </button>
                </div>
              ) : (
                <div
                  className={`rounded-2xl p-4 border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 animate-pop-in ${
                    quizFeedback === 'correct'
                      ? 'bg-emerald-50 border-emerald-200'
                      : 'bg-rose-50 border-rose-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 ${
                        quizFeedback === 'correct' ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    >
                      {quizFeedback === 'correct' ? <Check className="w-6 h-6 stroke-[3]" /> : <X className="w-6 h-6 stroke-[3]" />}
                    </div>
                    <div>
                      <div className={`font-display font-bold text-base ${quizFeedback === 'correct' ? 'text-emerald-800' : 'text-rose-800'}`}>
                        {quizFeedback === 'correct' ? 'Hebat! Jawaban Benar!' : 'Belum Tepat'}
                      </div>
                      <div className={`text-xs font-medium ${quizFeedback === 'correct' ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {currentQuizQ.explanation}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleNextQuiz}
                    className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-display font-bold text-sm text-white border-b-4 btn-tactile cursor-pointer shrink-0 ${
                      quizFeedback === 'correct'
                        ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-800'
                        : 'bg-rose-600 hover:bg-rose-500 border-rose-800'
                    }`}
                  >
                    {quizIdx + 1 >= quizQuestions.length ? 'Lihat Hasil' : 'Lanjut'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center justify-center gap-2 py-8 text-slate-500 text-sm">
              <BookOpen className="w-5 h-5" />
              Memuat soal membaca...
            </div>
          )}
        </section>
      )}
    </div>
  );
}
