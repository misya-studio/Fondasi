import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Heart,
  Lightbulb,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { APP_IMAGES, COLOR_HEX_MAP, ITEM_LABELS_ID } from '../data/assets';
import { TRACK_THEMES } from '../data/curriculum';
import {
  MathQuestion,
  QuestionVisual,
  TrackId,
} from '../types/math';
import { triggerHaptic } from '../utils/haptics';
import {
  playClickSound,
  playCorrectSound,
  playFanfare,
  playTapPop,
  playWrongSound,
  speakIndonesian,
  stopSpeech,
} from '../utils/sound';
import {
  Base10Visual,
  ClockSvg,
  ItemSvg,
  RulerCompareVisual,
  RupiahCoin,
  ShapeSvg,
} from './MathVisuals';
import { SafeImage } from './SafeImage';

interface LessonPlayerProps {
  title: string;
  trackId: TrackId;
  questions: MathQuestion[];
  xpReward: number;
  hearts: number;
  maxHearts: number;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  isHeartRefill?: boolean;
  isUnitFinal?: boolean;
  isReviewExam?: boolean;
  nextActionLabel?: string;
  nextActionLocked?: boolean;
  onNextAction?: () => void;
  onToggleSound: () => void;
  onLoseHeart: () => void;
  onComplete: (result: { xpEarned: number; accuracy: number; perfect: boolean; stars: 1 | 2 | 3 }) => void;
  onClose: () => void;
}

type FeedbackState = 'idle' | 'correct' | 'wrong';

const QUIET_CORRECT_LABEL = 'Tepat!';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function shuffleQuestionOptions(q: MathQuestion): MathQuestion {
  switch (q.type) {
    case 'multiple_choice':
      return { ...q, options: shuffleArray(q.options) };
    case 'count_tap':
      return { ...q, options: shuffleArray(q.options) };
    case 'number_line':
      return { ...q, options: shuffleArray(q.options) };
    case 'fill_sequence':
      return { ...q, options: shuffleArray(q.options) };
    case 'word_problem':
      return { ...q, options: shuffleArray(q.options) };
    default:
      return q;
  }
}

function renderVisual(visual: QuestionVisual) {
  switch (visual.kind) {
    case 'objects':
      return (
        <div className="flex flex-wrap items-center justify-center gap-3 p-5 bg-white border border-slate-200 rounded-2xl max-w-lg mx-auto">
          {Array.from({ length: visual.count }).map((_, i) => (
            <ItemSvg key={i} item={visual.item} size={52} />
          ))}
        </div>
      );
    case 'groups_add':
      return (
        <div className="flex flex-wrap items-center justify-center gap-4">
          <div className="flex flex-wrap items-center justify-center gap-2 p-4 bg-white border border-slate-200 rounded-2xl min-w-[112px]">
            {Array.from({ length: visual.left }).map((_, i) => (
              <ItemSvg key={i} item={visual.item} size={42} />
            ))}
          </div>
          <span className="font-display font-bold text-3xl text-sky-600">+</span>
          <div className="flex flex-wrap items-center justify-center gap-2 p-4 bg-white border border-slate-200 rounded-2xl min-w-[112px]">
            {Array.from({ length: visual.right }).map((_, i) => (
              <ItemSvg key={i} item={visual.item} size={42} />
            ))}
          </div>
          <span className="font-display font-bold text-3xl text-slate-400">= ?</span>
        </div>
      );
    case 'groups_sub':
      return (
        <div className="flex flex-wrap items-center justify-center gap-3 p-5 bg-white border border-slate-200 rounded-2xl max-w-lg mx-auto">
          {Array.from({ length: visual.total }).map((_, i) => (
            <ItemSvg key={i} item={visual.item} size={48} crossed={i >= visual.total - visual.take} />
          ))}
        </div>
      );
    case 'shape':
      return (
        <div className="flex flex-col items-center justify-center gap-2 p-6 bg-white border border-slate-200 rounded-2xl w-fit mx-auto">
          <ShapeSvg shape={visual.shape} color={visual.color} size={108} />
          <span className="text-xs font-semibold text-slate-500">
            Warna {COLOR_HEX_MAP[visual.color].label}
          </span>
        </div>
      );
    case 'clock':
      return (
        <div className="flex justify-center py-2">
          <ClockSvg hour={visual.hour} minute={visual.minute} size={172} />
        </div>
      );
    case 'coins':
      return (
        <div className="flex flex-wrap items-center justify-center gap-4 p-5 bg-white border border-slate-200 rounded-2xl">
          {visual.values.map((val, i) => (
            <div key={i} className="flex items-center gap-3">
              <RupiahCoin value={val} />
              {i < visual.values.length - 1 && (
                <span className="font-display font-bold text-2xl text-slate-400">+</span>
              )}
            </div>
          ))}
        </div>
      );
    case 'base10':
      return (
        <div className="p-5 bg-white border border-slate-200 rounded-2xl w-fit mx-auto">
          <Base10Visual tens={visual.tens} ones={visual.ones} />
        </div>
      );
    case 'ruler':
      return (
        <RulerCompareVisual
          topLen={visual.topLen}
          bottomLen={visual.bottomLen}
          topLabel={visual.topLabel}
          bottomLabel={visual.bottomLabel}
        />
      );
    case 'equation':
      return (
        <div className="px-8 py-5 bg-white border border-slate-200 rounded-2xl w-fit mx-auto">
          <span className="font-display font-bold text-3xl sm:text-4xl text-slate-800 tabular-nums">
            {visual.text}
          </span>
        </div>
      );
  }
}

export function LessonPlayer({
  title,
  trackId,
  questions,
  xpReward,
  hearts,
  maxHearts,
  soundEnabled,
  voiceEnabled,
  isHeartRefill = false,
  isUnitFinal = false,
  isReviewExam = false,
  nextActionLabel,
  nextActionLocked = false,
  onNextAction,
  onToggleSound,
  onLoseHeart,
  onComplete,
  onClose,
}: LessonPlayerProps) {
  const theme = TRACK_THEMES[trackId];
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<FeedbackState>('idle');
  const [showHint, setShowHint] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const hopTimerRef = useRef<number | null>(null);
  const hopFinishTimerRef = useRef<number | null>(null);

  // Per-question interactive states
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [tappedIndices, setTappedIndices] = useState<number[]>([]);
  const [frameCount, setFrameCount] = useState<number>(0);
  const [hopProgress, setHopProgress] = useState<number>(0);
  const [isHopping, setIsHopping] = useState(false);

  const clearHopTimers = () => {
    if (hopTimerRef.current !== null) {
      window.clearInterval(hopTimerRef.current);
      hopTimerRef.current = null;
    }
    if (hopFinishTimerRef.current !== null) {
      window.clearTimeout(hopFinishTimerRef.current);
      hopFinishTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearHopTimers();
  }, []);

  const rawCurrentQ = questions[index];
  const currentQ = useMemo<MathQuestion | undefined>(() => {
    if (!rawCurrentQ) return undefined;
    return shuffleQuestionOptions(rawCurrentQ);
  }, [rawCurrentQ]);
  const progressPct = finished ? 100 : Math.round((index / questions.length) * 100);

  // Reset local interactive state when switching question
  useEffect(() => {
    clearHopTimers();
    setFeedback('idle');
    setShowHint(false);
    setSelectedChoice(null);
    setTappedIndices([]);
    setIsHopping(false);
    setHopProgress(0);
    if (currentQ?.type === 'ten_frame') {
      setFrameCount(currentQ.preset);
    } else {
      setFrameCount(0);
    }
    if (currentQ && voiceEnabled && !finished) {
      speakIndonesian(currentQ.speakText ?? currentQ.prompt, true, 0.98);
    }
    return () => {
      clearHopTimers();
      stopSpeech();
    };
  }, [index, currentQ, voiceEnabled, finished]);

  const canCheck = useMemo(() => {
    if (!currentQ) return false;
    if (currentQ.type === 'ten_frame') return true;
    return selectedChoice !== null;
  }, [currentQ, selectedChoice]);

  const handleCheck = () => {
    if (!currentQ || feedback !== 'idle' || !canCheck) return;
    let isCorrect = false;

    if (currentQ.type === 'count_tap') {
      isCorrect = Number(selectedChoice) === currentQ.answer;
    } else if (currentQ.type === 'multiple_choice') {
      isCorrect = selectedChoice === currentQ.answer;
    } else if (currentQ.type === 'ten_frame') {
      isCorrect = frameCount === currentQ.target;
    } else if (currentQ.type === 'compare') {
      isCorrect = selectedChoice === currentQ.answer;
    } else if (currentQ.type === 'number_line') {
      isCorrect = Number(selectedChoice) === currentQ.answer;
    } else if (currentQ.type === 'fill_sequence') {
      isCorrect = selectedChoice === currentQ.answerLabel;
    } else if (currentQ.type === 'word_problem') {
      isCorrect = Number(selectedChoice) === currentQ.answer;
    }

    if (isCorrect) {
      setFeedback('correct');
      setCorrectCount((c) => c + 1);
      triggerHaptic('success', soundEnabled);
      playCorrectSound(soundEnabled);
    } else {
      setFeedback('wrong');
      setWrongCount((w) => w + 1);
      if (!isHeartRefill) onLoseHeart();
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
          ? 'Selamat! Kamu lulus ujian penyegaran. Unit berikutnya sudah terbuka!'
          : 'Bagus sudah mencoba. Yuk ulangi ujian penyegaran agar nilai mencapai tujuh puluh persen.',
        true,
        0.98
      );
    } else if (isUnitFinal) {
      speakIndonesian(
        perfect
          ? 'Luar biasa! Kamu menyelesaikan seluruh materi unit ini dengan sempurna!'
          : 'Pintar sekali! Semua pelajaran di unit ini selesai. Sekarang yuk ikut ujian penyegaran!',
        true,
        0.98
      );
    }
    return () => {
      stopSpeech();
    };
  }, [finished, voiceEnabled, correctCount, wrongCount, isReviewExam, isUnitFinal]);

  const handleNext = () => {
    playClickSound(soundEnabled);
    if (index + 1 >= questions.length) {
      const totalAttempts = correctCount + wrongCount;
      const accuracy = totalAttempts > 0 ? Math.round((correctCount / totalAttempts) * 100) : 100;
      const stars: 1 | 2 | 3 = wrongCount === 0 ? 3 : wrongCount <= 1 ? 2 : 1;
      const perfect = wrongCount === 0;
      setFinished(true);
      triggerHaptic('celebrate', soundEnabled);
      playFanfare(soundEnabled);
      onComplete({
        xpEarned: isHeartRefill ? 15 : xpReward + (perfect ? 5 : 0),
        accuracy,
        perfect,
        stars,
      });
    } else {
      setIndex((i) => i + 1);
    }
  };

  const handleTapObject = (i: number) => {
    if (feedback !== 'idle') return;
    triggerHaptic('tap', soundEnabled);
    if (tappedIndices.includes(i)) {
      playTapPop(tappedIndices.indexOf(i), soundEnabled);
      return;
    }
    const next = [...tappedIndices, i];
    setTappedIndices(next);
    playTapPop(next.length - 1, soundEnabled);
    if (voiceEnabled) {
      speakIndonesian(String(next.length), true, 1.0);
    }
  };

  const handleTriggerHop = () => {
    if (!currentQ || currentQ.type !== 'number_line') return;
    clearHopTimers();
    playClickSound(soundEnabled);
    setIsHopping(true);
    setHopProgress(0);
    const steps = Math.abs(currentQ.delta);
    let step = 0;
    hopTimerRef.current = window.setInterval(() => {
      step += 1;
      setHopProgress(step);
      playTapPop(step - 1, soundEnabled);
      if (step >= steps) {
        if (hopTimerRef.current !== null) {
          window.clearInterval(hopTimerRef.current);
          hopTimerRef.current = null;
        }
        hopFinishTimerRef.current = window.setTimeout(() => {
          setIsHopping(false);
          hopFinishTimerRef.current = null;
        }, 300);
      }
    }, 360);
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
    const totalXp = isHeartRefill ? 15 : xpReward + (wrongCount === 0 ? 5 : 0);

    return (
      <div className="min-h-[100dvh] bg-[#F6F9FC] flex items-center justify-center p-4 relative overflow-hidden">
        {/* Confetti pieces */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-around overflow-hidden h-64">
          {['#FACC15', '#22C55E', '#0EA5E9', '#F97316', '#EC4899', '#A855F7', '#FACC15', '#22C55E'].map(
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
              alt="Maskot panda merah merayakan kemenangan"
              className="w-full h-full object-contain"
              fallbackLabel="Maskot"
            />
          </div>

          <h2 className="font-display text-3xl font-bold text-slate-900">
            {isHeartRefill
              ? 'Nyawa Terisi Penuh!'
              : isReviewExam
              ? accuracy >= 70
                ? 'Ujian Penyegaran Lulus!'
                : 'Hampir Lulus!'
              : 'Pelajaran Selesai!'}
          </h2>
          <p className="text-slate-600 mt-1.5 text-sm">
            {isReviewExam
              ? accuracy >= 70
                ? 'Mantap! Unit berikutnya sekarang sudah terbuka.'
                : 'Perlu minimal 70% untuk membuka unit berikutnya. Yuk coba sekali lagi!'
              : wrongCount === 0
              ? 'Semua soal kamu jawab benar tanpa kesalahan!'
              : `Kamu berhasil menyelesaikan ${title}.`}
          </p>

          {/* Stars */}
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

          {/* Summary Row */}
          <div className="grid grid-cols-2 gap-3 mb-7">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5">
              <div className="text-xs font-semibold text-amber-800">Bintang XP</div>
              <div className="font-display text-2xl font-bold text-amber-600 tabular-nums">
                +{totalXp}
              </div>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5">
              <div className="text-xs font-semibold text-emerald-800">Ketepatan</div>
              <div className="font-display text-2xl font-bold text-emerald-600 tabular-nums">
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
                    : theme.buttonClass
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
                  : `text-lg btn-tactile ${theme.buttonClass}`
              }`}
            >
              Kembali ke Jalur
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!currentQ) return null;

  return (
    <div className="min-h-[100dvh] bg-[#F6F9FC] flex flex-col">
      {/* Slim Interactive Lesson Top Bar */}
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              playClickSound(soundEnabled);
              onClose();
            }}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors shrink-0 cursor-pointer"
            aria-label="Tutup pelajaran"
          >
            <X className="w-6 h-6" />
          </button>

          {/* Progress Bar */}
          <div className="flex-1 h-4 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300 ease-out"
              style={{
                width: `${Math.max(progressPct, 6)}%`,
                backgroundColor: theme.accentHex,
              }}
            />
          </div>

          <div className="text-xs font-bold text-slate-500 tabular-nums whitespace-nowrap shrink-0 hidden sm:block">
            {index + 1} / {questions.length}
          </div>

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={onToggleSound}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
            aria-label={soundEnabled ? 'Matikan suara' : 'Nyalakan suara'}
          >
            {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>

          {/* Hearts */}
          <div className="flex items-center gap-1.5 shrink-0" aria-label={`Nyawa: ${hearts} dari ${maxHearts}`}>
            <Heart className="w-5 h-5 fill-rose-500 text-rose-500" />
            <span className="font-display font-bold text-base text-rose-600 tabular-nums">
              {hearts}
            </span>
          </div>
        </div>
      </header>

      {/* Main Question Stage */}
      <main className="flex-1 flex flex-col justify-center max-w-3xl w-full mx-auto px-4 py-6 sm:py-8">
        <div className="space-y-6 animate-pop-in" key={currentQ.id}>
          {/* Lesson context + Audio Prompt */}
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => {
                playClickSound(soundEnabled);
                speakIndonesian(currentQ.speakText ?? currentQ.prompt, true, 0.98);
              }}
              className="w-11 h-11 rounded-2xl bg-sky-100 hover:bg-sky-200 border-b-4 border-sky-300 text-sky-700 flex items-center justify-center shrink-0 btn-tactile cursor-pointer"
              aria-label="Dengarkan soal"
              title="Dengarkan soal"
            >
              <Volume2 className="w-5 h-5" />
            </button>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-slate-500 mb-0.5">
                {title} · Soal {index + 1}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 leading-snug text-balance">
                {currentQ.prompt}
              </h1>
            </div>
          </div>

          {/* Interactive Body by Question Type */}
          {currentQ.type === 'count_tap' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-3xl p-6 text-center">
                <div className="text-xs font-semibold text-slate-500 mb-4">
                  Ketuk setiap {ITEM_LABELS_ID[currentQ.item]} ({tappedIndices.length} diketuk)
                </div>
                <div className="flex flex-wrap items-center justify-center gap-4">
                  {Array.from({ length: currentQ.count }).map((_, i) => {
                    const orderNum = tappedIndices.indexOf(i) + 1;
                    const isTapped = orderNum > 0;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleTapObject(i)}
                        className={`relative w-20 h-20 rounded-2xl flex items-center justify-center border-2 transition-transform cursor-pointer ${
                          isTapped
                            ? 'bg-emerald-50 border-emerald-500 scale-105'
                            : 'bg-slate-50 border-slate-200 hover:border-sky-400 hover:scale-105'
                        }`}
                        aria-label={`${ITEM_LABELS_ID[currentQ.item]} ${isTapped ? `ke-${orderNum}` : 'belum dihitung'}`}
                      >
                        <ItemSvg item={currentQ.item} size={52} />
                        {isTapped && (
                          <span className="absolute -top-2.5 -right-2.5 w-7 h-7 rounded-full bg-emerald-600 text-white font-display font-bold text-sm flex items-center justify-center shadow-sm tabular-nums">
                            {orderNum}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
                {currentQ.options.map((opt) => {
                  const active = selectedChoice === String(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={feedback !== 'idle'}
                      onClick={() => {
                        playClickSound(soundEnabled);
                        setSelectedChoice(String(opt));
                      }}
                      className={`py-4 px-4 rounded-2xl font-display font-bold text-3xl border-2 border-b-4 tabular-nums btn-tactile cursor-pointer ${
                        active
                          ? 'bg-sky-50 border-sky-500 text-sky-700'
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {currentQ.type === 'multiple_choice' && (
            <div className="space-y-6">
              {currentQ.visual && renderVisual(currentQ.visual)}
              <div
                className={`grid gap-3 ${
                  currentQ.options.length === 4
                    ? 'grid-cols-2'
                    : currentQ.options.some((o) => o.shape || o.countVisual)
                    ? 'grid-cols-3'
                    : 'grid-cols-1 sm:grid-cols-3'
                }`}
              >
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
                      className={`p-4 rounded-2xl border-2 border-b-4 flex flex-col items-center justify-center gap-2 min-h-[68px] btn-tactile cursor-pointer ${
                        active
                          ? 'bg-sky-50 border-sky-500 text-sky-800'
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                      }`}
                    >
                      {opt.shape && (
                        <ShapeSvg shape={opt.shape.kind} color={opt.shape.color} size={64} />
                      )}
                      {opt.countVisual && (
                        <div className="flex flex-wrap items-center justify-center gap-1 py-1">
                          {Array.from({ length: opt.countVisual.count }).map((_, i) => (
                            <ItemSvg key={i} item={opt.countVisual!.item} size={34} />
                          ))}
                        </div>
                      )}
                      <span className="font-display font-bold text-xl tabular-nums">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {currentQ.type === 'ten_frame' && (
            <div className="space-y-5">
              {currentQ.expression && (
                <div className="text-center font-display font-bold text-3xl text-slate-800 tabular-nums">
                  {currentQ.expression}
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-3xl p-5 max-w-lg mx-auto">
                {/* 10-slot or 20-slot frame */}
                <div className="space-y-3">
                  {[0, ...(currentQ.maxSlots === 20 ? [10] : [])].map((offset) => (
                    <div
                      key={offset}
                      className="grid grid-cols-5 gap-2 p-2.5 bg-slate-50 border-2 border-slate-300 rounded-2xl"
                    >
                      {Array.from({ length: 10 }).map((_, idx) => {
                        const slotIndex = offset + idx;
                        const filled = slotIndex < frameCount;
                        const isPreset = slotIndex < currentQ.preset;
                        return (
                          <button
                            key={slotIndex}
                            type="button"
                            disabled={feedback !== 'idle' || isPreset}
                            onClick={() => {
                              if (isPreset) return;
                              triggerHaptic('tap', soundEnabled);
                              if (filled) {
                                setFrameCount((c) => Math.max(currentQ.preset, c - 1));
                                playTapPop(0, soundEnabled);
                              } else {
                                const nextVal = Math.min(currentQ.maxSlots, frameCount + 1);
                                setFrameCount(nextVal);
                                playTapPop(nextVal - 1, soundEnabled);
                                if (voiceEnabled) speakIndonesian(String(nextVal), true, 1.0);
                              }
                            }}
                            className={`aspect-square rounded-xl border-2 flex items-center justify-center transition-colors cursor-pointer ${
                              filled
                                ? isPreset
                                  ? 'bg-amber-50 border-amber-300'
                                  : 'bg-emerald-50 border-emerald-400'
                                : 'bg-white border-dashed border-slate-300 hover:border-sky-400'
                            }`}
                            aria-label={filled ? `Terisi ${ITEM_LABELS_ID[currentQ.item]}` : 'Kotak kosong'}
                          >
                            {filled && <ItemSvg item={currentQ.item} size={40} />}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* Tactile - / Count / + Controls */}
                <div className="flex items-center justify-center gap-5 mt-5">
                  <button
                    type="button"
                    disabled={feedback !== 'idle' || frameCount <= currentQ.preset}
                    onClick={() => {
                      const nextVal = Math.max(currentQ.preset, frameCount - 1);
                      setFrameCount(nextVal);
                      playClickSound(soundEnabled);
                    }}
                    className="w-12 h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 border-b-4 border-slate-300 text-slate-700 flex items-center justify-center btn-tactile cursor-pointer"
                    aria-label="Kurangi 1"
                  >
                    <Minus className="w-6 h-6" />
                  </button>
                  <div className="text-center min-w-[96px]">
                    <div className="font-display font-bold text-4xl text-slate-900 tabular-nums leading-none">
                      {frameCount}
                    </div>
                    <div className="text-xs font-semibold text-slate-500 mt-1">
                      {ITEM_LABELS_ID[currentQ.item]}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={feedback !== 'idle' || frameCount >= currentQ.maxSlots}
                    onClick={() => {
                      const nextVal = Math.min(currentQ.maxSlots, frameCount + 1);
                      setFrameCount(nextVal);
                      playTapPop(nextVal - 1, soundEnabled);
                      if (voiceEnabled) speakIndonesian(String(nextVal), true, 1.0);
                    }}
                    className="w-12 h-12 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 border-b-4 border-emerald-700 text-white flex items-center justify-center btn-tactile cursor-pointer"
                    aria-label="Tambah 1"
                  >
                    <Plus className="w-6 h-6" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {currentQ.type === 'compare' && (
            <div className="space-y-6">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-5">
                <div className="bg-white border border-slate-200 rounded-3xl p-5 flex flex-col items-center justify-center min-h-[140px]">
                  {currentQ.mode === 'objects' && currentQ.item ? (
                    <>
                      <div className="flex flex-wrap justify-center gap-1.5">
                        {Array.from({ length: currentQ.leftValue }).map((_, i) => (
                          <ItemSvg key={i} item={currentQ.item!} size={38} />
                        ))}
                      </div>
                      <span className="mt-3 font-display font-bold text-xl text-slate-700 tabular-nums">
                        {currentQ.leftValue}
                      </span>
                    </>
                  ) : (
                    <span className="font-display font-bold text-5xl text-slate-900 tabular-nums">
                      {currentQ.leftValue}
                    </span>
                  )}
                </div>

                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-sky-100 border-2 border-dashed border-sky-400 flex items-center justify-center font-display font-bold text-3xl text-sky-700">
                  {selectedChoice ?? '?'}
                </div>

                <div className="bg-white border border-slate-200 rounded-3xl p-5 flex flex-col items-center justify-center min-h-[140px]">
                  {currentQ.mode === 'objects' && currentQ.item ? (
                    <>
                      <div className="flex flex-wrap justify-center gap-1.5">
                        {Array.from({ length: currentQ.rightValue }).map((_, i) => (
                          <ItemSvg key={i} item={currentQ.item!} size={38} />
                        ))}
                      </div>
                      <span className="mt-3 font-display font-bold text-xl text-slate-700 tabular-nums">
                        {currentQ.rightValue}
                      </span>
                    </>
                  ) : (
                    <span className="font-display font-bold text-5xl text-slate-900 tabular-nums">
                      {currentQ.rightValue}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto">
                {[
                  { sym: '<', label: 'Lebih Sedikit' },
                  { sym: '=', label: 'Sama Banyak' },
                  { sym: '>', label: 'Lebih Banyak' },
                ].map((choice) => {
                  const active = selectedChoice === choice.sym;
                  return (
                    <button
                      key={choice.sym}
                      type="button"
                      disabled={feedback !== 'idle'}
                      onClick={() => {
                        playClickSound(soundEnabled);
                        setSelectedChoice(choice.sym);
                      }}
                      className={`py-4 px-2 rounded-2xl border-2 border-b-4 flex flex-col items-center btn-tactile cursor-pointer ${
                        active
                          ? 'bg-sky-50 border-sky-500 text-sky-800'
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                      }`}
                    >
                      <span className="font-display font-bold text-3xl leading-none">{choice.sym}</span>
                      <span className="text-xs font-semibold text-slate-600 mt-1.5 whitespace-nowrap">
                        {choice.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {currentQ.type === 'number_line' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-3xl p-5 overflow-x-auto">
                <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
                  <div className="font-display font-bold text-2xl text-slate-800 tabular-nums">
                    {currentQ.start} {currentQ.delta >= 0 ? `+ ${currentQ.delta}` : `- ${Math.abs(currentQ.delta)}`} = ?
                  </div>
                  <button
                    type="button"
                    disabled={isHopping}
                    onClick={handleTriggerHop}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Lihat Lompatan
                  </button>
                </div>

                {/* Number Line Dots */}
                <div className="flex items-end justify-between min-w-[420px] pt-8 pb-2 px-2 relative">
                  <div className="absolute left-5 right-5 bottom-[26px] h-1 bg-slate-300 rounded-full" />
                  {Array.from({ length: currentQ.max - currentQ.min + 1 }).map((_, idx) => {
                    const num = currentQ.min + idx;
                    const direction = currentQ.delta >= 0 ? 1 : -1;
                    const currentHopPos = currentQ.start + hopProgress * direction;
                    const isStart = num === currentQ.start;
                    const isMarker = num === currentHopPos && (isHopping || hopProgress > 0 || isStart);
                    const isVisited =
                      hopProgress > 0 &&
                      (direction > 0
                        ? num > currentQ.start && num <= currentHopPos
                        : num < currentQ.start && num >= currentHopPos);
                    return (
                      <div key={num} className="relative z-10 flex flex-col items-center gap-2 w-8">
                        {isMarker && (
                          <div
                            className={`absolute -top-9 w-7 h-7 rounded-full bg-emerald-500 border-2 border-emerald-700 text-white text-xs font-bold flex items-center justify-center shadow-sm ${
                              isHopping ? 'animate-hop' : ''
                            }`}
                            title="Posisi lompatan"
                          >
                            {isStart && hopProgress === 0 ? '•' : hopProgress}
                          </div>
                        )}
                        <div
                          className={`w-4 h-4 rounded-full border-2 ${
                            isStart
                              ? 'bg-sky-500 border-sky-700 scale-110'
                              : isVisited
                              ? 'bg-emerald-400 border-emerald-600'
                              : 'bg-white border-slate-400'
                          }`}
                        />
                        <span
                          className={`font-display font-bold text-sm tabular-nums ${
                            isStart ? 'text-sky-700' : 'text-slate-600'
                          }`}
                        >
                          {num}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
                {currentQ.options.map((opt) => {
                  const active = selectedChoice === String(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={feedback !== 'idle'}
                      onClick={() => {
                        playClickSound(soundEnabled);
                        setSelectedChoice(String(opt));
                      }}
                      className={`py-4 rounded-2xl font-display font-bold text-3xl border-2 border-b-4 tabular-nums btn-tactile cursor-pointer ${
                        active
                          ? 'bg-sky-50 border-sky-500 text-sky-700'
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {currentQ.type === 'fill_sequence' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-3xl p-6 flex flex-wrap items-center justify-center gap-3">
                {currentQ.tokens.map((tok, i) => {
                  const isMissing = tok === null;
                  const chosenOption = isMissing && selectedChoice
                    ? currentQ.options.find((o) => o.label === selectedChoice)
                    : null;
                  return (
                    <div
                      key={i}
                      className={`min-w-[68px] min-h-[68px] px-3 py-2 rounded-2xl flex items-center justify-center border-2 ${
                        isMissing
                          ? chosenOption
                            ? 'bg-sky-50 border-sky-500 text-sky-800'
                            : 'bg-sky-50/60 border-dashed border-sky-400 text-sky-500'
                          : 'bg-slate-50 border-slate-200 text-slate-800'
                      }`}
                    >
                      {isMissing ? (
                        chosenOption ? (
                          chosenOption.shape ? (
                            <ShapeSvg shape={chosenOption.shape.kind} color={chosenOption.shape.color} size={46} />
                          ) : (
                            <span className="font-display font-bold text-3xl tabular-nums">{chosenOption.label}</span>
                          )
                        ) : (
                          <span className="font-display font-bold text-3xl">?</span>
                        )
                      ) : tok.shape ? (
                        <ShapeSvg shape={tok.shape.kind} color={tok.shape.color} size={46} />
                      ) : (
                        <span className="font-display font-bold text-3xl tabular-nums">{tok.label}</span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
                {currentQ.options.map((opt) => {
                  const active = selectedChoice === opt.label;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      disabled={feedback !== 'idle'}
                      onClick={() => {
                        playClickSound(soundEnabled);
                        setSelectedChoice(opt.label);
                      }}
                      className={`p-4 rounded-2xl border-2 border-b-4 flex flex-col items-center justify-center gap-1.5 btn-tactile cursor-pointer ${
                        active
                          ? 'bg-sky-50 border-sky-500 text-sky-800'
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                      }`}
                    >
                      {opt.shape ? (
                        <>
                          <ShapeSvg shape={opt.shape.kind} color={opt.shape.color} size={48} />
                          <span className="text-xs font-semibold">{opt.label}</span>
                        </>
                      ) : (
                        <span className="font-display font-bold text-3xl tabular-nums">{opt.label}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {currentQ.type === 'word_problem' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
                <p className="text-lg font-medium text-slate-800 leading-relaxed text-center max-w-xl mx-auto">
                  {currentQ.story}
                </p>
                {currentQ.operator === '+' ? (
                  renderVisual({
                    kind: 'groups_add',
                    item: currentQ.item,
                    left: currentQ.startCount,
                    right: currentQ.changeCount,
                  })
                ) : (
                  renderVisual({
                    kind: 'groups_sub',
                    item: currentQ.item,
                    total: currentQ.startCount,
                    take: currentQ.changeCount,
                  })
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
                {currentQ.options.map((opt) => {
                  const active = selectedChoice === String(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={feedback !== 'idle'}
                      onClick={() => {
                        playClickSound(soundEnabled);
                        setSelectedChoice(String(opt));
                      }}
                      className={`py-4 rounded-2xl font-display font-bold text-3xl border-2 border-b-4 tabular-nums btn-tactile cursor-pointer ${
                        active
                          ? 'bg-sky-50 border-sky-500 text-sky-700'
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Optional Hint Callout */}
          {showHint && feedback === 'idle' && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex items-start gap-3 animate-pop-in">
              <Lightbulb className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-sm text-amber-900 font-medium">{currentQ.hint}</p>
            </div>
          )}
        </div>
      </main>

      {/* Bottom Interactive Feedback Dock (Duolingo/LingoDeer signature) */}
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
          className={`max-w-4xl mx-auto px-4 pt-3.5 sm:py-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 ${
            feedback !== 'idle' ? 'animate-dock-in' : ''
          }`}
        >
          {feedback === 'idle' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  playClickSound(soundEnabled);
                  setShowHint((h) => !h);
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm btn-tactile cursor-pointer"
              >
                <Lightbulb className="w-4 h-4 text-amber-600" />
                {showHint ? 'Tutup Bantuan' : 'Bantuan'}
              </button>

              <button
                type="button"
                disabled={!canCheck}
                onClick={handleCheck}
                className={`px-8 py-3.5 rounded-2xl font-display font-bold text-lg btn-tactile cursor-pointer disabled:bg-slate-200 disabled:border-slate-300 disabled:text-slate-400 disabled:cursor-not-allowed ${
                  canCheck ? theme.buttonClass : 'border-b-4'
                }`}
              >
                Periksa
              </button>
            </>
          ) : feedback === 'correct' ? (
            <>
              <div className="flex items-center gap-3 animate-pop-in">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                  <Check className="w-7 h-7 stroke-[3]" />
                </div>
                <div>
                  <div className="font-display font-bold text-xl text-emerald-800">{QUIET_CORRECT_LABEL}</div>
                  <div className="text-sm text-emerald-700 font-medium">{currentQ.explanation}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 border-b-4 border-emerald-800 text-white font-display font-bold text-lg btn-tactile cursor-pointer shrink-0"
              >
                Lanjut
                <ArrowRight className="w-5 h-5" />
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3 animate-shake">
                <div className="w-12 h-12 rounded-2xl bg-rose-500 text-white flex items-center justify-center shrink-0">
                  <X className="w-7 h-7 stroke-[3]" />
                </div>
                <div>
                  <div className="font-display font-bold text-xl text-rose-800">Hampir Benar!</div>
                  <div className="text-sm text-rose-700 font-medium">{currentQ.explanation}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-500 border-b-4 border-rose-800 text-white font-display font-bold text-lg btn-tactile cursor-pointer shrink-0"
              >
                Lanjut
                <ArrowRight className="w-5 h-5" />
              </button>
            </>
          )}
        </div>
      </footer>
    </div>
  );
}
