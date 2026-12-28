import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Lightbulb,
  Lock,
  Play,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { APP_IMAGES } from '../data/assets';
import { PhonicsLessonNode, PhonicsQuestion } from '../data/phonicsCurriculum';
import { triggerHaptic } from '../utils/haptics';
import {
  playClickSound,
  playCorrectSound,
  playFanfare,
  playTapPop,
  playWrongSound,
  speakIndonesian,
  speakIndonesianBlend,
  speakIndonesianSyllable,
  stopSpeech,
} from '../utils/sound';
import { SafeImage } from './SafeImage';

interface PhonicsLessonPlayerProps {
  lesson: PhonicsLessonNode;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  isUnitFinal?: boolean;
  isReviewExam?: boolean;
  nextActionLabel?: string;
  nextActionLocked?: boolean;
  onNextAction?: () => void;
  onToggleSound: () => void;
  onComplete: (result: {
    xpEarned: number;
    accuracy: number;
    perfect: boolean;
    stars: 1 | 2 | 3;
  }) => void;
  onClose: () => void;
}

type FeedbackState = 'idle' | 'correct' | 'wrong';

const QUIET_CORRECT_LABEL = 'Tepat!';

const TILE_STYLES = [
  'bg-teal-50 border-teal-300 text-teal-800 hover:bg-teal-100',
  'bg-rose-50 border-rose-300 text-rose-800 hover:bg-rose-100',
  'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100',
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function speakPhonicsQuestion(q: PhonicsQuestion, enabled: boolean, rate?: number): void {
  if (!enabled) return;
  if (q.type === 'sound_match') {
    speakIndonesianSyllable(q.soundLabel, true, rate ?? 0.84);
    return;
  }
  if (q.type === 'blend_word') {
    speakIndonesianBlend(q.parts, q.fullWord, true, rate ?? 0.86);
    return;
  }
  speakIndonesian(q.speakText, true, rate ?? 0.86);
}

export function PhonicsLessonPlayer({
  lesson,
  soundEnabled,
  voiceEnabled,
  isUnitFinal = false,
  isReviewExam = false,
  nextActionLabel,
  nextActionLocked = false,
  onNextAction,
  onToggleSound,
  onComplete,
  onClose,
}: PhonicsLessonPlayerProps) {
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<FeedbackState>('idle');
  const [showHint, setShowHint] = useState(false);
  const [showSyllableSentence, setShowSyllableSentence] = useState(true);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [finished, setFinished] = useState(false);

  // Per-question interactive state
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [builtIndices, setBuiltIndices] = useState<number[]>([]);
  const [blendingIdx, setBlendingIdx] = useState<number | null>(null);

  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      stopSpeech();
    };
  }, []);

  const rawCurrentQ: PhonicsQuestion | undefined = lesson.questions[index];
  const currentQ: PhonicsQuestion | undefined = useMemo(() => {
    if (!rawCurrentQ) return undefined;
    if (rawCurrentQ.type === 'build_word') {
      return {
        ...rawCurrentQ,
        bank: shuffleArray(rawCurrentQ.bank),
      };
    }
    return {
      ...rawCurrentQ,
      options: shuffleArray(rawCurrentQ.options),
    };
  }, [rawCurrentQ]);

  const progressPct = finished ? 100 : Math.round((index / lesson.questions.length) * 100);

  useEffect(() => {
    clearTimers();
    setFeedback('idle');
    setShowHint(false);
    setSelectedChoice(null);
    setBuiltIndices([]);
    setBlendingIdx(null);
    if (currentQ && voiceEnabled && !finished) {
      const rate = currentQ.type === 'sound_match' ? 0.84 : 0.86;
      speakPhonicsQuestion(currentQ, true, rate);
    }
    return () => {
      clearTimers();
      stopSpeech();
    };
  }, [index, currentQ, voiceEnabled, finished]);

  const canCheck = useMemo(() => {
    if (!currentQ) return false;
    if (currentQ.type === 'build_word') {
      return builtIndices.length === currentQ.targetParts.length;
    }
    return selectedChoice !== null;
  }, [currentQ, selectedChoice, builtIndices]);

  const handleCheck = () => {
    if (!currentQ || feedback !== 'idle' || !canCheck) return;
    let isCorrect = false;

    if (currentQ.type === 'build_word') {
      const builtWord = builtIndices.map((i) => currentQ.bank[i]).join('');
      isCorrect = builtWord === currentQ.targetParts.join('');
    } else {
      isCorrect = selectedChoice === currentQ.answer;
    }

    if (isCorrect) {
      setFeedback('correct');
      setCorrectCount((c) => c + 1);
      triggerHaptic('success', soundEnabled);
      playCorrectSound(soundEnabled);
    } else {
      setFeedback('wrong');
      setWrongCount((w) => w + 1);
      triggerHaptic('error', soundEnabled);
      playWrongSound(soundEnabled);
    }
  };

  useEffect(() => {
    if (!finished || !voiceEnabled) return;
    const totalAttempts = correctCount + wrongCount;
    const accuracy = totalAttempts > 0 ? Math.round((correctCount / totalAttempts) * 100) : 100;
    const perfect = wrongCount === 0;
    if (isReviewExam) {
      speakIndonesian(
        accuracy >= 70
          ? 'Selamat! Kamu lulus ujian penyegaran membaca. Unit berikutnya sudah terbuka!'
          : 'Bagus sudah mencoba. Yuk ulangi ujian penyegaran agar nilai mencapai tujuh puluh persen.',
        true
      );
    } else if (isUnitFinal) {
      speakIndonesian(
        perfect
          ? 'Luar biasa! Kamu menyelesaikan seluruh kartu membaca di unit ini dengan sempurna!'
          : 'Pintar sekali! Semua kartu membaca di unit ini selesai. Yuk ikut ujian penyegaran!',
        true
      );
    }
    return () => {
      stopSpeech();
    };
  }, [finished, voiceEnabled, correctCount, wrongCount, isReviewExam, isUnitFinal]);

  const handleNext = () => {
    playClickSound(soundEnabled);
    if (index + 1 >= lesson.questions.length) {
      const totalAttempts = correctCount + wrongCount;
      const accuracy = totalAttempts > 0 ? Math.round((correctCount / totalAttempts) * 100) : 100;
      const stars: 1 | 2 | 3 = wrongCount === 0 ? 3 : wrongCount <= 1 ? 2 : 1;
      const perfect = wrongCount === 0;
      setFinished(true);
      triggerHaptic('celebrate', soundEnabled);
      playFanfare(soundEnabled);
      onComplete({
        xpEarned: lesson.xpReward + (perfect ? 5 : 0),
        accuracy,
        perfect,
        stars,
      });
    } else {
      setIndex((i) => i + 1);
    }
  };

  const handlePlayBlend = (parts: string[], fullWord: string) => {
    clearTimers();
    parts.forEach((p, idx) => {
      const t = window.setTimeout(() => {
        setBlendingIdx(idx);
        playTapPop(idx, soundEnabled);
        speakIndonesianSyllable(p, true, 0.82);
      }, idx * 580);
      timersRef.current.push(t);
    });
    const endT = window.setTimeout(() => {
      setBlendingIdx(null);
      speakIndonesian(fullWord.toLowerCase(), true, 0.88);
    }, parts.length * 580 + 220);
    timersRef.current.push(endT);
  };

  // Keyboard support: Enter checks or continues
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (finished) return;
      if (e.key === 'Enter') {
        if (feedback === 'idle' && canCheck) handleCheck();
        else if (feedback !== 'idle') handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (finished) {
    const totalAttempts = correctCount + wrongCount;
    const accuracy = totalAttempts > 0 ? Math.round((correctCount / totalAttempts) * 100) : 100;
    const earnedStars: 1 | 2 | 3 = wrongCount === 0 ? 3 : wrongCount <= 1 ? 2 : 1;
    const totalXp = lesson.xpReward + (wrongCount === 0 ? 5 : 0);

    return (
      <div className="min-h-[100dvh] bg-[#F6F9FC] flex items-center justify-center p-4 relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-around overflow-hidden h-64">
          {['#14B8A6', '#F43F5E', '#FACC15', '#0EA5E9', '#22C55E', '#F97316', '#14B8A6', '#F43F5E'].map(
            (color, i) => (
              <div
                key={i}
                className="w-3.5 h-3.5 rounded-sm animate-confetti"
                style={{
                  backgroundColor: color,
                  animationDelay: `${i * 110}ms`,
                }}
              />
            )
          )}
        </div>

        <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-sm animate-pop-in">
          <div className="w-36 h-36 mx-auto mb-3 animate-float-gentle">
            <SafeImage
              src={APP_IMAGES.kokoStar}
              alt="Maskot panda merah merayakan pelajaran Phonics selesai"
              className="w-full h-full object-contain"
              fallbackLabel="Phonics"
            />
          </div>

          <h2 className="font-display text-3xl font-bold text-slate-900">
            {isReviewExam
              ? accuracy >= 70
                ? 'Ujian Penyegaran Lulus!'
                : 'Hampir Lulus!'
              : 'Pelajaran Selesai!'}
          </h2>
          <p className="text-slate-600 mt-1.5 text-sm">
            {isReviewExam
              ? accuracy >= 70
                ? 'Mantap! Unit membaca berikutnya sekarang sudah terbuka.'
                : 'Perlu minimal 70% untuk membuka unit berikutnya. Yuk ulangi!'
              : wrongCount === 0
              ? 'Semua bunyi dan kata kamu baca sempurna!'
              : `Kamu telah menyelesaikan ${lesson.title}.`}
          </p>

          <div className="flex items-center justify-center gap-2 my-6">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`w-10 h-10 ${
                  s <= earnedStars
                    ? 'fill-amber-400 text-amber-500'
                    : 'fill-slate-100 text-slate-300'
                }`}
              />
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 mb-7">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5">
              <div className="text-xs font-semibold text-amber-800">Bintang XP</div>
              <div className="font-display text-2xl font-bold text-amber-600 tabular-nums">
                +{totalXp}
              </div>
            </div>
            <div className="bg-teal-50 border border-teal-200 rounded-2xl p-3.5">
              <div className="text-xs font-semibold text-teal-800">Ketepatan</div>
              <div className="font-display text-2xl font-bold text-teal-600 tabular-nums">
                {accuracy}%
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {onNextAction && nextActionLabel && (!isReviewExam || accuracy >= 70) && (
              <button
                type="button"
                onClick={() => {
                  playClickSound(soundEnabled);
                  onNextAction();
                }}
                className={`w-full py-3.5 px-6 rounded-2xl font-display font-bold text-lg btn-tactile cursor-pointer inline-flex items-center justify-center gap-2 ${
                  nextActionLocked
                    ? 'bg-amber-400 hover:bg-amber-300 border-b-4 border-amber-600 text-amber-950'
                    : 'bg-teal-600 hover:bg-teal-500 border-b-4 border-teal-800 text-white'
                }`}
              >
                {nextActionLocked ? (
                  <Lock className="w-5 h-5 shrink-0" />
                ) : (
                  <ArrowRight className="w-5 h-5 shrink-0" />
                )}
                <span>{nextActionLabel}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playClickSound(soundEnabled);
                onClose();
              }}
              className={`w-full py-3 px-6 rounded-2xl font-display font-bold cursor-pointer transition-colors ${
                onNextAction && nextActionLabel && (!isReviewExam || accuracy >= 70)
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 text-base'
                  : 'py-3.5 bg-teal-600 hover:bg-teal-500 border-b-4 border-teal-800 text-white text-lg btn-tactile'
              }`}
            >
              Kembali ke Jalur Phonics
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#F6F9FC] flex flex-col">
      {/* Slim Compact Top Bar */}
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-3 sm:px-4 h-13 sm:h-16 flex items-center gap-2 sm:gap-3.5">
          <button
            type="button"
            onClick={() => {
              clearTimers();
              stopSpeech();
              playClickSound(soundEnabled);
              onClose();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors shrink-0 cursor-pointer"
            aria-label="Tutup pelajaran membaca"
          >
            <X className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          <div className="flex-1 h-2.5 sm:h-3.5 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-teal-600 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${Math.max(progressPct, 6)}%` }}
            />
          </div>

          <div className="text-[11px] sm:text-xs font-bold text-slate-500 tabular-nums whitespace-nowrap shrink-0">
            {index + 1}/{lesson.questions.length}
          </div>

          <button
            type="button"
            disabled={feedback !== 'idle'}
            onClick={() => {
              playClickSound(soundEnabled);
              setShowHint((h) => !h);
            }}
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              showHint
                ? 'bg-amber-100 border border-amber-300 text-amber-700'
                : 'text-amber-500 hover:bg-amber-50'
            }`}
            aria-label={showHint ? 'Tutup bantuan' : 'Bantuan'}
            title={showHint ? 'Tutup bantuan' : 'Bantuan'}
          >
            <Lightbulb className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
            aria-label={soundEnabled ? 'Matikan suara' : 'Nyalakan suara'}
            title={soundEnabled ? 'Matikan suara' : 'Nyalakan suara'}
          >
            {soundEnabled ? <Volume2 className="w-4.5 h-4.5 sm:w-5 sm:h-5" /> : <VolumeX className="w-4.5 h-4.5 sm:w-5 sm:h-5" />}
          </button>
        </div>

        {/* Compact Hint Strip below top bar */}
        {showHint && feedback === 'idle' && currentQ && (
          <div className="border-t border-amber-200 bg-amber-50 px-3 sm:px-4 py-2">
            <div className="max-w-3xl mx-auto flex items-start gap-2 text-xs text-amber-900">
              <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <span className="flex-1 leading-snug">{currentQ.hint}</span>
              <button
                type="button"
                onClick={() => setShowHint(false)}
                aria-label="Tutup petunjuk"
                className="text-amber-700 hover:text-amber-900 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Question Stage */}
      <main className="flex-1 flex flex-col justify-center max-w-3xl w-full mx-auto px-3.5 sm:px-4 py-3 sm:py-7">
        {currentQ && (
          <div className="space-y-3 sm:space-y-6 animate-pop-in" key={currentQ.id}>
            {/* Prompt Row */}
            <div className="flex items-start gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  playClickSound(soundEnabled);
                  speakPhonicsQuestion(currentQ, true, 0.84);
                }}
                className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-teal-100 hover:bg-teal-200 border-b-2 sm:border-b-4 border-teal-300 text-teal-700 flex items-center justify-center shrink-0 btn-tactile cursor-pointer"
                aria-label="Dengarkan soal"
                title="Dengarkan soal"
              >
                <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <div className="flex-1 min-w-0">
                <div className="text-[11px] sm:text-xs font-semibold text-teal-700 truncate">
                  {lesson.title} · Soal {index + 1}
                </div>
                <h1 className="font-display text-lg sm:text-2xl lg:text-3xl font-bold text-slate-900 leading-tight sm:leading-snug text-balance">
                  {currentQ.prompt}
                </h1>
              </div>
            </div>

            {/* TYPE 1: SOUND MATCH */}
            {currentQ.type === 'sound_match' && (
              <div className="space-y-3.5 sm:space-y-6">
                <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-4 sm:p-8 flex flex-col items-center gap-2 sm:gap-3 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      playTapPop(0, soundEnabled);
                      speakIndonesianSyllable(currentQ.soundLabel, true, 0.82);
                    }}
                    className="w-16 h-16 sm:w-24 sm:h-24 rounded-2xl sm:rounded-3xl bg-teal-600 hover:bg-teal-500 border-b-4 sm:border-b-[6px] border-teal-800 text-white flex items-center justify-center btn-tactile cursor-pointer"
                    aria-label="Putar bunyi"
                  >
                    <Volume2 className="w-8 h-8 sm:w-11 sm:h-11" />
                  </button>
                  <div className="text-xs sm:text-sm font-bold text-slate-700">
                    Ketuk speaker untuk mendengar bunyi
                  </div>
                  {currentQ.phonemeCue && (
                    <div className="text-[11px] sm:text-xs font-semibold text-teal-700">
                      Petunjuk bunyi: {currentQ.phonemeCue}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 sm:gap-3 max-w-md mx-auto">
                  {currentQ.options.map((opt) => {
                    const active = selectedChoice === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={feedback !== 'idle'}
                        onClick={() => {
                          playTapPop(0, soundEnabled);
                          setSelectedChoice(opt.value);
                          if (voiceEnabled) speakIndonesianSyllable(opt.label, true, 0.84);
                        }}
                        className={`py-3 sm:py-5 px-2 sm:px-3 rounded-2xl border-2 border-b-4 font-display font-bold text-2xl sm:text-3xl btn-tactile cursor-pointer ${
                          active
                            ? 'bg-teal-50 border-teal-500 text-teal-800'
                            : 'bg-white border-slate-200 hover:border-teal-300 text-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TYPE 2: BLEND WORD (Synthetic Phonics) */}
            {currentQ.type === 'blend_word' && (() => {
              const allShort = currentQ.options.every((o) => o.label.length <= 10);
              return (
                <div className="space-y-3.5 sm:space-y-6">
                  <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 text-center space-y-3 sm:space-y-5">
                    <div className="text-[11px] sm:text-xs font-semibold text-slate-500">
                      Ketuk tiap kepingan bunyi, lalu tekan Gabung Bunyi
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                      {currentQ.parts.map((part, idx) => {
                        const isLit = blendingIdx === idx;
                        return (
                          <div key={`${part}-${idx}`} className="flex items-center gap-1.5 sm:gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setBlendingIdx(idx);
                                playTapPop(idx, soundEnabled);
                                speakIndonesianSyllable(part, true, 0.82);
                                const t = window.setTimeout(() => setBlendingIdx(null), 480);
                                timersRef.current.push(t);
                              }}
                              className={`min-w-[50px] sm:min-w-[82px] px-3 sm:px-5 py-2 sm:py-4 rounded-xl sm:rounded-2xl border-2 border-b-4 sm:border-b-[6px] font-display font-bold text-xl sm:text-4xl transition-transform btn-tactile cursor-pointer ${
                                isLit
                                  ? 'bg-teal-600 border-teal-800 text-white scale-105'
                                  : TILE_STYLES[idx % TILE_STYLES.length]
                              }`}
                            >
                              {part}
                            </button>
                            {idx < currentQ.parts.length - 1 && (
                              <span className="font-display font-bold text-lg sm:text-2xl text-slate-300">+</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePlayBlend(currentQ.parts, currentQ.fullWord)}
                      className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-[11px] sm:text-xs font-bold cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
                      Gabung Bunyi
                    </button>
                  </div>

                  <div className={allShort ? 'grid grid-cols-3 gap-2 sm:gap-3' : 'grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3'}>
                    {currentQ.options.map((opt) => {
                      const active = selectedChoice === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={feedback !== 'idle'}
                          onClick={() => {
                            playClickSound(soundEnabled);
                            setSelectedChoice(opt.value);
                            if (voiceEnabled) speakIndonesian(opt.label.toLowerCase(), true, 0.88);
                          }}
                          className={`py-2.5 px-2.5 sm:py-4 sm:px-4 rounded-2xl border-2 border-b-4 font-display font-bold text-base sm:text-2xl btn-tactile cursor-pointer leading-snug ${
                            active
                              ? 'bg-teal-50 border-teal-500 text-teal-800'
                              : 'bg-white border-slate-200 hover:border-teal-300 text-slate-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* TYPE 3: BUILD WORD (Tile Builder) */}
            {currentQ.type === 'build_word' && (
              <div className="space-y-3 sm:space-y-6">
                <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 space-y-3 sm:space-y-5 text-center">
                  <div className="text-[11px] sm:text-xs font-semibold text-slate-500">
                    Ketuk kepingan sesuai urutan untuk merangkai kata
                  </div>

                  {/* Answer Tray */}
                  <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-3 min-h-[50px] sm:min-h-[72px]">
                    {currentQ.targetParts.map((_, slotIdx) => {
                      const bankIdx = builtIndices[slotIdx];
                      const filledText = bankIdx !== undefined ? currentQ.bank[bankIdx] : null;
                      return (
                        <button
                          key={slotIdx}
                          type="button"
                          disabled={feedback !== 'idle' || filledText === null}
                          onClick={() => {
                            if (filledText === null) return;
                            playClickSound(soundEnabled);
                            setBuiltIndices((prev) => prev.filter((__, i) => i !== slotIdx));
                          }}
                          className={`min-w-[48px] sm:min-w-[80px] h-11 sm:h-16 px-2.5 sm:px-5 rounded-xl sm:rounded-2xl border-2 font-display font-bold text-lg sm:text-3xl transition-colors cursor-pointer ${
                            filledText !== null
                              ? 'bg-teal-50 border-teal-500 text-teal-800 border-b-4'
                              : 'bg-slate-50 border-dashed border-slate-300 text-slate-300 cursor-default'
                          }`}
                        >
                          {filledText ?? '?'}
                        </button>
                      );
                    })}
                  </div>

                  {/* Tile Bank */}
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2.5 border-t border-slate-100">
                    {currentQ.bank.map((chip, bankIdx) => {
                      const used = builtIndices.includes(bankIdx);
                      return (
                        <button
                          key={`${chip}-${bankIdx}`}
                          type="button"
                          disabled={feedback !== 'idle' || used}
                          onClick={() => {
                            if (used || builtIndices.length >= currentQ.targetParts.length) return;
                            playTapPop(builtIndices.length, soundEnabled);
                            if (voiceEnabled) speakIndonesianSyllable(chip, true, 0.82);
                            setBuiltIndices((prev) => [...prev, bankIdx]);
                          }}
                          className={`min-w-[50px] sm:min-w-[80px] px-3 sm:px-5 py-2 sm:py-3.5 rounded-xl sm:rounded-2xl border-2 border-b-4 font-display font-bold text-base sm:text-2xl transition-all btn-tactile cursor-pointer ${
                            used
                              ? 'bg-slate-100 border-slate-200 text-slate-300 cursor-not-allowed'
                              : TILE_STYLES[bankIdx % TILE_STYLES.length]
                          }`}
                        >
                          {chip}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TYPE 4: MISSING PART */}
            {currentQ.type === 'missing_part' && (
              <div className="space-y-3.5 sm:space-y-6">
                <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-4 sm:p-6 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                  {currentQ.displayParts.map((part, idx) => {
                    const isMissing = part === null;
                    return (
                      <div key={idx} className="flex items-center gap-1.5 sm:gap-3">
                        <div
                          className={`min-w-[52px] sm:min-w-[84px] h-12 sm:h-16 px-3 sm:px-5 rounded-xl sm:rounded-2xl border-2 flex items-center justify-center font-display font-bold text-xl sm:text-4xl ${
                            isMissing
                              ? selectedChoice
                                ? 'bg-rose-50 border-rose-400 text-rose-800 border-b-4'
                                : 'bg-rose-50/60 border-dashed border-rose-300 text-rose-400'
                              : 'bg-teal-50 border-teal-300 text-teal-800'
                          }`}
                        >
                          {isMissing ? selectedChoice ?? '?' : part}
                        </div>
                        {idx < currentQ.displayParts.length - 1 && (
                          <span className="font-display font-bold text-lg sm:text-2xl text-slate-300">-</span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-2 sm:gap-3 max-w-md mx-auto">
                  {currentQ.options.map((opt) => {
                    const active = selectedChoice === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={feedback !== 'idle'}
                        onClick={() => {
                          playTapPop(0, soundEnabled);
                          setSelectedChoice(opt.value);
                          if (voiceEnabled) speakIndonesianSyllable(opt.label, true, 0.84);
                        }}
                        className={`py-2.5 sm:py-4 px-2 sm:px-3 rounded-2xl border-2 border-b-4 font-display font-bold text-xl sm:text-3xl btn-tactile cursor-pointer ${
                          active
                            ? 'bg-teal-50 border-teal-500 text-teal-800'
                            : 'bg-white border-slate-200 hover:border-teal-300 text-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TYPE 5: READ SENTENCE / SHORT STORY */}
            {currentQ.type === 'read_sentence' && (() => {
              const isStoryPassage = currentQ.sentence.length > 65;
              const allShort = currentQ.options.every((o) => o.label.length <= 12);
              return (
                <div className="space-y-3 sm:space-y-6">
                  <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 space-y-2.5 sm:space-y-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[11px] sm:text-xs font-semibold text-slate-500">
                        {isStoryPassage ? 'Baca cerita pendek dengan teliti' : 'Baca kalimat berikut'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playClickSound(soundEnabled);
                          setShowSyllableSentence((v) => !v);
                        }}
                        className="text-[11px] sm:text-xs font-bold text-teal-700 hover:underline cursor-pointer whitespace-nowrap"
                      >
                        {showSyllableSentence ? 'Sembunyikan Suku Kata' : 'Tampilkan Suku Kata'}
                      </button>
                    </div>

                    {isStoryPassage ? (
                      <div className="space-y-2">
                        <p className="text-left text-sm sm:text-xl leading-relaxed font-semibold text-slate-800 bg-teal-50/50 border border-teal-100 rounded-xl sm:rounded-2xl p-3 sm:p-5">
                          {currentQ.sentence}
                        </p>
                        {showSyllableSentence && (
                          <p className="text-left text-[11px] sm:text-sm leading-relaxed font-medium text-teal-700 px-1">
                            {currentQ.syllableSentence}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="text-center space-y-1.5 sm:space-y-2.5">
                        <p className="font-display font-bold text-lg sm:text-3xl text-slate-900 leading-snug sm:leading-relaxed">
                          {currentQ.sentence}
                        </p>
                        {showSyllableSentence && (
                          <p className="text-xs sm:text-base font-semibold text-teal-700">
                            {currentQ.syllableSentence}
                          </p>
                        )}
                      </div>
                    )}

                    <div className={isStoryPassage ? 'flex justify-start' : 'flex justify-center'}>
                      <button
                        type="button"
                        onClick={() => {
                          playClickSound(soundEnabled);
                          speakIndonesian(currentQ.sentence, true, isStoryPassage ? 0.85 : 0.82);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-[11px] sm:text-xs font-bold cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        {isStoryPassage ? 'Bacakan Cerita' : 'Bacakan Kalimat'}
                      </button>
                    </div>
                  </div>

                  <div className={allShort ? 'grid grid-cols-3 gap-2 sm:gap-3' : 'grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3'}>
                    {currentQ.options.map((opt) => {
                      const active = selectedChoice === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={feedback !== 'idle'}
                          onClick={() => {
                            playClickSound(soundEnabled);
                            setSelectedChoice(opt.value);
                          }}
                          className={`min-h-[44px] sm:min-h-[56px] py-2.5 px-3 sm:py-3.5 sm:px-4 rounded-2xl border-2 border-b-4 font-display font-bold text-sm sm:text-lg leading-snug btn-tactile cursor-pointer ${
                            active
                              ? 'bg-teal-50 border-teal-500 text-teal-800'
                              : 'bg-white border-slate-200 hover:border-teal-300 text-slate-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </main>

      {/* Bottom Interactive Feedback Dock */}
      <footer
        className={`sticky bottom-0 z-20 border-t transition-colors duration-200 pb-safe-dock shadow-[0_-4px_20px_rgba(15,23,42,0.06)] ${
          feedback === 'correct'
            ? 'bg-emerald-50 border-emerald-200'
            : feedback === 'wrong'
            ? 'bg-rose-50 border-rose-200'
            : 'bg-white/95 backdrop-blur-md border-slate-200'
        }`}
      >
        <div
          key={feedback}
          className={`max-w-4xl mx-auto px-3.5 sm:px-4 pt-2.5 sm:py-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-4 ${
            feedback !== 'idle' ? 'animate-dock-in' : ''
          }`}
        >
          {feedback === 'idle' ? (
            <>
              <div className="text-xs font-semibold text-slate-500 hidden sm:block">
                Pilih atau susun jawaban lalu tekan Periksa.
              </div>
              <button
                type="button"
                disabled={!canCheck}
                onClick={handleCheck}
                className="w-full sm:w-auto sm:min-w-[180px] py-2.5 sm:py-3.5 px-6 sm:px-8 rounded-2xl bg-teal-600 hover:bg-teal-500 border-b-4 border-teal-800 text-white font-display font-bold text-base sm:text-lg btn-tactile cursor-pointer disabled:bg-slate-200 disabled:border-slate-300 disabled:text-slate-400 disabled:cursor-not-allowed"
              >
                Periksa
              </button>
            </>
          ) : feedback === 'correct' ? (
            <>
              <div className="flex items-center gap-2.5 sm:gap-3 animate-pop-in min-w-0">
                <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                  <Check className="w-5 h-5 sm:w-7 sm:h-7 stroke-[3]" />
                </div>
                <div className="min-w-0">
                  <div className="font-display font-bold text-base sm:text-xl text-emerald-800">{QUIET_CORRECT_LABEL}</div>
                  <div className="text-[11px] sm:text-sm text-emerald-700 font-medium leading-snug">{currentQ?.explanation}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center justify-center gap-2 py-2.5 sm:py-3.5 px-6 sm:px-8 rounded-2xl bg-emerald-600 hover:bg-emerald-500 border-b-4 border-emerald-800 text-white font-display font-bold text-sm sm:text-lg btn-tactile cursor-pointer shrink-0"
              >
                Lanjut
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2.5 sm:gap-3 animate-shake min-w-0">
                <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-rose-500 text-white flex items-center justify-center shrink-0">
                  <X className="w-5 h-5 sm:w-7 sm:h-7 stroke-[3]" />
                </div>
                <div className="min-w-0">
                  <div className="font-display font-bold text-base sm:text-xl text-rose-800">Hampir Benar!</div>
                  <div className="text-[11px] sm:text-sm text-rose-700 font-medium leading-snug">{currentQ?.explanation}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center justify-center gap-2 py-2.5 sm:py-3.5 px-6 sm:px-8 rounded-2xl bg-rose-600 hover:bg-rose-500 border-b-4 border-rose-800 text-white font-display font-bold text-sm sm:text-lg btn-tactile cursor-pointer shrink-0"
              >
                Lanjut
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </>
          )}
        </div>
      </footer>
    </div>
  );
}
