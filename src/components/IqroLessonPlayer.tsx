import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lightbulb,
  Lock,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { APP_IMAGES } from '../data/assets';
import { IqroLessonNode, IqroQuestion } from '../data/iqroCurriculum';
import { triggerHaptic } from '../utils/haptics';
import {
  hasArabicVoice,
  playClickSound,
  playCorrectSound,
  playFanfare,
  playWrongSound,
  speakArabic,
  speakIndonesian,
  stopSpeech,
} from '../utils/sound';
import { SafeImage } from './SafeImage';

interface IqroLessonPlayerProps {
  lesson: IqroLessonNode;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  isUnitFinal?: boolean;
  isReviewExam?: boolean;
  nextActionLabel?: string;
  nextActionLocked?: boolean;
  onNextAction?: () => void;
  onToggleSound: () => void;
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

export function IqroLessonPlayer({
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
}: IqroLessonPlayerProps) {
  const [index, setIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState>('idle');
  const [showHint, setShowHint] = useState(false);
  const [showLatin, setShowLatin] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [missingArVoice, setMissingArVoice] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const checkVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        setMissingArVoice(!hasArabicVoice());
      }
    };
    checkVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', checkVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', checkVoices);
    };
  }, []);

  const rawQ: IqroQuestion | undefined = lesson.questions[index];
  const currentQ = useMemo<IqroQuestion | undefined>(() => {
    if (!rawQ) return undefined;
    return { ...rawQ, options: shuffleArray(rawQ.options) };
  }, [rawQ]);

  const progressPct = finished ? 100 : Math.round((index / lesson.questions.length) * 100);

  const playQuestionAudio = (q: IqroQuestion, force = false) => {
    if (!force && !voiceEnabled) return;
    if (q.type === 'pick_latin') {
      speakArabic(q.arabic, true);
    } else if (q.type === 'pick_arabic') {
      speakArabic(q.speakArabic, true);
    } else if (q.type === 'identify_rule') {
      speakArabic(q.arabic, true);
    } else {
      speakArabic(q.isolatedLetter, true);
    }
  };

  useEffect(() => {
    setSelectedChoice(null);
    setFeedback('idle');
    setShowHint(false);
    setShowLatin(false);
    if (currentQ && voiceEnabled && !finished) {
      playQuestionAudio(currentQ);
    }
    return () => {
      stopSpeech();
    };
  }, [index, currentQ, voiceEnabled, finished]);

  const handleCheck = () => {
    if (!currentQ || feedback !== 'idle' || selectedChoice === null) return;
    const isCorrect = selectedChoice === currentQ.answer;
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
    const totalAttempts = Math.max(1, correctCount + wrongCount);
    const accuracy = Math.round((correctCount / totalAttempts) * 100);
    const perfect = wrongCount === 0;
    if (isReviewExam) {
      speakIndonesian(
        accuracy >= 70
          ? 'MasyaAllah, selamat! Kamu lulus ujian penyegaran Iqro. Unit berikutnya sudah terbuka!'
          : 'Semangat! Yuk ulangi ujian penyegaran agar nilai mencapai tujuh puluh persen.',
        true
      );
    } else if (isUnitFinal) {
      speakIndonesian(
        perfect
          ? 'MasyaAllah, luar biasa! Semua kartu Iqro di unit ini selesai dengan sempurna!'
          : 'Alhamdulillah, pintar sekali! Unit Iqro ini selesai. Sekarang yuk ikut ujian penyegaran!',
        true
      );
    }
    return () => {
      stopSpeech();
    };
  }, [finished, voiceEnabled, correctCount, wrongCount, isReviewExam, isUnitFinal]);

  const handleNext = () => {
    stopSpeech();
    playClickSound(soundEnabled);
    if (index + 1 >= lesson.questions.length) {
      const totalAttempts = Math.max(1, correctCount + wrongCount);
      const accuracy = Math.round((correctCount / totalAttempts) * 100);
      const perfect = wrongCount === 0;
      const stars: 1 | 2 | 3 = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;
      const xpEarned = lesson.xpReward + (perfect ? 5 : 0);
      setFinished(true);
      triggerHaptic('celebrate', soundEnabled);
      playFanfare(soundEnabled);
      onComplete({ xpEarned, accuracy, perfect, stars });
    } else {
      setIndex((i) => i + 1);
    }
  };

  if (finished) {
    const totalAttempts = Math.max(1, correctCount + wrongCount);
    const accuracy = Math.round((correctCount / totalAttempts) * 100);
    const perfect = wrongCount === 0;
    const stars: 1 | 2 | 3 = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;
    const xpEarned = lesson.xpReward + (perfect ? 5 : 0);

    return (
      <div className="min-h-[100dvh] bg-[#F6F9FC] flex items-center justify-center p-4">
        <div className="relative overflow-hidden bg-white border-2 border-emerald-200 rounded-3xl p-8 max-w-md w-full text-center space-y-5 shadow-sm animate-pop-in">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-32 flex justify-around">
            {['#10B981', '#F59E0B', '#0D9488', '#38BDF8', '#34D399', '#FBBF24'].map((color, idx) => (
              <span
                key={idx}
                className="w-2.5 h-2.5 rounded-sm animate-confetti"
                style={{
                  backgroundColor: color,
                  animationDelay: `${idx * 100}ms`,
                }}
              />
            ))}
          </div>

          <div className="w-28 h-28 mx-auto">
            <SafeImage
              src={APP_IMAGES.kokoStar}
              alt="Maskot merayakan keberhasilan Iqro"
              className="w-full h-full object-contain animate-float-gentle"
            />
          </div>

          <div>
            <div className="text-xs font-bold text-emerald-700 uppercase tracking-wide">
              {isReviewExam ? 'Ujian Penyegaran Iqro' : 'Kartu Iqro Selesai'}
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 mt-1">
              {isReviewExam
                ? accuracy >= 70
                  ? 'MasyaAllah, Lulus!'
                  : 'Hampir Lulus!'
                : perfect
                ? 'MasyaAllah, Sempurna!'
                : 'Alhamdulillah, Selesai!'}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {isReviewExam
                ? accuracy >= 70
                  ? 'Unit Iqro berikutnya sekarang sudah terbuka.'
                  : 'Perlu minimal 70% untuk membuka unit berikutnya. Yuk ulangi!'
                : lesson.title}
            </p>
          </div>

          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`w-10 h-10 ${
                  s <= stars ? 'fill-amber-400 text-amber-500' : 'fill-slate-200 text-slate-300'
                }`}
              />
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3">
              <div className="text-xs font-semibold text-emerald-700">XP Diperoleh</div>
              <div className="font-display font-bold text-2xl text-emerald-800 tabular-nums">
                +{xpEarned}
              </div>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3">
              <div className="text-xs font-semibold text-amber-700">Ketepatan</div>
              <div className="font-display font-bold text-2xl text-amber-800 tabular-nums">
                {accuracy}%
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            {onNextAction && nextActionLabel && (!isReviewExam || accuracy >= 70) && (
              <button
                type="button"
                onClick={() => {
                  playClickSound(soundEnabled);
                  onNextAction();
                }}
                className={`w-full py-3.5 px-6 rounded-2xl font-display font-bold text-base btn-tactile cursor-pointer inline-flex items-center justify-center gap-2 ${
                  nextActionLocked
                    ? 'bg-amber-400 hover:bg-amber-300 border-b-4 border-amber-600 text-amber-950'
                    : 'bg-emerald-600 hover:bg-emerald-500 border-b-4 border-emerald-800 text-white'
                }`}
              >
                {nextActionLocked ? (
                  <Lock className="w-4.5 h-4.5 shrink-0" />
                ) : (
                  <ArrowRight className="w-4.5 h-4.5 shrink-0" />
                )}
                <span>{nextActionLabel}</span>
              </button>
            )}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  playClickSound(soundEnabled);
                  setIndex(0);
                  setCorrectCount(0);
                  setWrongCount(0);
                  setFinished(false);
                }}
                className="py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-display font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Ulangi
              </button>
              <button
                type="button"
                onClick={() => {
                  playClickSound(soundEnabled);
                  onClose();
                }}
                className={`flex-1 py-3 px-6 rounded-2xl font-display font-bold text-base cursor-pointer transition-colors ${
                  onNextAction && nextActionLabel && (!isReviewExam || accuracy >= 70)
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    : 'bg-emerald-600 hover:bg-emerald-500 border-b-4 border-emerald-800 text-white btn-tactile'
                }`}
              >
                Kembali ke Iqro
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!currentQ) return null;

  return (
    <div className="min-h-[100dvh] bg-[#F6F9FC] flex flex-col">
      {/* Compact Top Bar */}
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-3 sm:px-4 h-13 sm:h-16 flex items-center gap-2 sm:gap-3.5">
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              playClickSound(soundEnabled);
              onClose();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors shrink-0 cursor-pointer"
            aria-label="Tutup kartu Iqro"
          >
            <X className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          <div className="flex-1 h-2.5 sm:h-3.5 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all duration-300 ease-out"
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
        {showHint && feedback === 'idle' && (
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
        <div className="space-y-3 sm:space-y-6 animate-pop-in" key={currentQ.id}>
          {/* Header & Audio Button */}
          <div className="flex items-start gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap', soundEnabled);
                playQuestionAudio(currentQ, true);
              }}
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-emerald-100 hover:bg-emerald-200 border-b-2 sm:border-b-4 border-emerald-300 text-emerald-800 flex items-center justify-center shrink-0 btn-tactile cursor-pointer"
              aria-label="Dengarkan bacaan Arab"
              title="Dengarkan bacaan Arab"
            >
              <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <div className="flex-1 min-w-0">
              <div className="text-[11px] sm:text-xs font-semibold text-emerald-700 truncate">
                {lesson.title} · Soal {index + 1}
              </div>
              <h1 className="font-display text-lg sm:text-2xl lg:text-3xl font-bold text-slate-900 leading-tight sm:leading-snug text-balance">
                {currentQ.prompt}
              </h1>
            </div>
          </div>

          {missingArVoice && currentQ.type !== 'pick_arabic' && (
            <p className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">
              Suara Arab belum terpasang di perangkat ini. Aktifkan paket Bahasa Arab di pengaturan Text-to-Speech perangkat agar suara terdengar.
            </p>
          )}

          {/* Arabic / Clue Card */}
          {(currentQ.type === 'pick_latin' || currentQ.type === 'identify_rule') && (
            <div className="bg-white border-2 border-emerald-200 rounded-2xl sm:rounded-3xl px-4 py-4 sm:px-6 sm:py-8 text-center space-y-1.5 sm:space-y-3 shadow-sm">
              <div
                dir="rtl"
                lang="ar"
                className="font-arabic font-bold text-slate-900 text-4xl sm:text-6xl leading-[1.45] sm:leading-relaxed tracking-normal select-none break-words"
              >
                {currentQ.arabic}
              </div>
              {currentQ.type === 'identify_rule' && (
                <div className="flex items-center justify-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setShowLatin((s) => !s)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[11px] sm:text-xs font-bold text-slate-600 cursor-pointer"
                  >
                    {showLatin ? <EyeOff className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
                    {showLatin ? currentQ.transliteration : 'Bantu baca Latin'}
                  </button>
                </div>
              )}
              <div className="text-[11px] sm:text-xs font-medium text-slate-400">
                Baca dari kanan ke kiri (←)
              </div>
            </div>
          )}

          {currentQ.type === 'pick_arabic' && (
            <div className="bg-white border-2 border-emerald-200 rounded-2xl sm:rounded-3xl px-4 py-4 sm:px-6 sm:py-7 text-center space-y-1.5 sm:space-y-2 shadow-sm">
              <div className="text-[10px] sm:text-xs font-bold text-emerald-700 uppercase tracking-wide">
                Bacaan
              </div>
              <div className="font-display font-bold text-2xl sm:text-4xl text-slate-900 leading-tight">
                “{currentQ.latinClue}”
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap', soundEnabled);
                  playQuestionAudio(currentQ, true);
                }}
                className="inline-flex items-center gap-1.5 mt-0.5 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[11px] sm:text-xs font-bold text-emerald-700 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Putar suara Arab
              </button>
              {missingArVoice && (
                <p className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5 mt-2">
                  Suara Arab belum terpasang di perangkat ini. Aktifkan paket Bahasa Arab di pengaturan Text-to-Speech perangkat agar suara terdengar.
                </p>
              )}
            </div>
          )}

          {currentQ.type === 'match_form' && (
            <div className="bg-white border-2 border-emerald-200 rounded-2xl sm:rounded-3xl px-4 py-4 sm:px-6 sm:py-7 text-center space-y-1 sm:space-y-2 shadow-sm">
              <div className="text-[11px] sm:text-xs font-bold text-emerald-700 uppercase tracking-wide">
                Huruf {currentQ.letterName} (Posisi {currentQ.positionLabel})
              </div>
              <div
                dir="rtl"
                lang="ar"
                className="font-arabic font-bold text-slate-900 text-5xl sm:text-7xl leading-tight select-none"
              >
                {currentQ.isolatedLetter}
              </div>
            </div>
          )}

          {/* Answer Options */}
          {(() => {
            const isArabicOption =
              currentQ.type === 'pick_arabic' || currentQ.type === 'match_form';
            const allShort = currentQ.options.every((o) => o.label.length <= 12);
            const gridClass =
              isArabicOption || allShort
                ? 'grid grid-cols-3 gap-2 sm:gap-3'
                : 'grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3';

            return (
              <div className={gridClass}>
                {currentQ.options.map((opt) => {
                  const isSelected = selectedChoice === opt.value;
                  const isCorrectChoice = feedback !== 'idle' && opt.value === currentQ.answer;
                  const isWrongSelected = feedback === 'wrong' && isSelected && opt.value !== currentQ.answer;

                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={feedback !== 'idle'}
                      onClick={() => {
                        triggerHaptic('tap', soundEnabled);
                        playClickSound(soundEnabled);
                        setSelectedChoice(opt.value);
                        if (isArabicOption && voiceEnabled) {
                          speakArabic(opt.value, true);
                        }
                      }}
                      dir={isArabicOption ? 'rtl' : 'ltr'}
                      lang={isArabicOption ? 'ar' : 'id'}
                      className={`px-2.5 py-2.5 sm:p-5 rounded-2xl border-2 border-b-4 transition-all btn-tactile cursor-pointer flex items-center justify-center leading-snug ${
                        isArabicOption
                          ? 'min-h-[60px] sm:min-h-[84px] font-arabic font-bold text-2xl sm:text-4xl'
                          : 'min-h-[48px] sm:min-h-[84px] font-display font-bold text-sm sm:text-xl'
                      } ${
                        isCorrectChoice
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                          : isWrongSelected
                          ? 'bg-rose-50 border-rose-500 text-rose-800 animate-shake'
                          : isSelected
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                          : 'bg-white border-slate-200 hover:border-emerald-300 text-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            );
          })()}
        </div>
      </main>

      {/* Bottom Action & Feedback Dock */}
      <footer
        className={`sticky bottom-0 z-20 border-t transition-colors duration-200 pb-safe-dock shadow-[0_-4px_20px_rgba(15,23,42,0.06)] ${
          feedback === 'correct'
            ? 'bg-emerald-50 border-emerald-200'
            : feedback === 'wrong'
            ? 'bg-amber-50 border-amber-200'
            : 'bg-white/95 backdrop-blur-md border-slate-200'
        }`}
      >
        <div
          key={feedback}
          className={`max-w-3xl mx-auto px-3.5 sm:px-4 pt-2.5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 ${
            feedback !== 'idle' ? 'animate-dock-in' : ''
          }`}
        >
          {feedback === 'idle' ? (
            <>
              <div className="text-xs font-semibold text-slate-500 hidden sm:block">
                Pilih satu jawaban lalu tekan Periksa.
              </div>
              <button
                type="button"
                disabled={selectedChoice === null}
                onClick={handleCheck}
                className={`w-full sm:w-auto sm:min-w-[180px] py-2.5 sm:py-3.5 px-6 sm:px-7 rounded-2xl font-display font-bold text-base btn-tactile ${
                  selectedChoice !== null
                    ? 'bg-emerald-600 hover:bg-emerald-500 border-b-4 border-emerald-800 text-white cursor-pointer'
                    : 'bg-slate-200 border-b-4 border-slate-300 text-slate-400 cursor-not-allowed'
                }`}
              >
                Periksa
              </button>
            </>
          ) : (
            <>
              <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
                <div
                  className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0 text-white ${
                    feedback === 'correct' ? 'bg-emerald-600' : 'bg-amber-500'
                  }`}
                >
                  {feedback === 'correct' ? <Check className="w-5 h-5 sm:w-6 sm:h-6" /> : <Lightbulb className="w-4 h-4 sm:w-5 sm:h-5" />}
                </div>
                <div className="min-w-0">
                  <div
                    className={`font-display font-bold text-sm sm:text-base ${
                      feedback === 'correct' ? 'text-emerald-800' : 'text-amber-900'
                    }`}
                  >
                    {feedback === 'correct' ? QUIET_CORRECT_LABEL : 'Yuk coba pahami bersama!'}
                  </div>
                  <div
                    className={`text-[11px] sm:text-sm leading-snug ${
                      feedback === 'correct' ? 'text-emerald-700' : 'text-amber-800'
                    }`}
                  >
                    {currentQ.explanation}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleNext}
                className={`w-full sm:w-auto sm:min-w-[170px] py-2.5 sm:py-3.5 px-6 rounded-2xl font-display font-bold text-sm sm:text-base flex items-center justify-center gap-2 btn-tactile cursor-pointer shrink-0 ${
                  feedback === 'correct'
                    ? 'bg-emerald-600 hover:bg-emerald-500 border-b-4 border-emerald-800 text-white'
                    : 'bg-amber-500 hover:bg-amber-400 border-b-4 border-amber-700 text-white'
                }`}
              >
                {index + 1 >= lesson.questions.length ? 'Selesai' : 'Lanjut'}
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </>
          )}
        </div>
      </footer>
    </div>
  );
}
