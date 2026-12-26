import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import {
  ENGLISH_REVIEW_PASS_ACCURACY,
  EnglishLessonNode,
} from '../data/englishCurriculum';
import {
  playClickSound,
  playCorrectSound,
  playFanfare,
  playWrongSound,
  speakEnglish,
  speakIndonesian,
  stopSpeech,
} from '../utils/sound';

interface EnglishLessonPlayerProps {
  lesson: EnglishLessonNode;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  isUnitFinal: boolean;
  isReviewExam: boolean;
  isQuickQuiz?: boolean;
  onToggleSound: () => void;
  onComplete: (result: {
    accuracy: number;
    stars: 1 | 2 | 3;
    xpEarned: number;
    cardIds: string[];
  }) => void;
  onClose: () => void;
}

export function EnglishLessonPlayer({
  lesson,
  soundEnabled,
  voiceEnabled,
  isUnitFinal,
  isReviewExam,
  isQuickQuiz = false,
  onToggleSound,
  onComplete,
  onClose,
}: EnglishLessonPlayerProps) {
  const hasCards = lesson.cards.length > 0 && !isReviewExam && !isQuickQuiz;
  const [phase, setPhase] = useState<'cards' | 'quiz' | 'done'>(hasCards ? 'cards' : 'quiz');
  const [cardIdx, setCardIdx] = useState(0);
  const [quizIdx, setQuizIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [firstAttemptRight, setFirstAttemptRight] = useState<Record<number, boolean>>({});
  const [celebrationSpoken, setCelebrationSpoken] = useState(false);

  const currentCard = lesson.cards[cardIdx];
  const currentQuiz = lesson.quiz[quizIdx];
  const totalSteps = (hasCards ? lesson.cards.length : 0) + lesson.quiz.length;
  const completedSteps =
    phase === 'done'
      ? totalSteps
      : phase === 'cards'
      ? cardIdx
      : (hasCards ? lesson.cards.length : 0) + quizIdx;
  const progressPct = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  // Speak flashcard English word gently when moving between cards
  useEffect(() => {
    if (phase === 'cards' && currentCard && voiceEnabled) {
      speakEnglish(currentCard.word, true, 0.84);
    }
    return () => {
      stopSpeech();
    };
  }, [phase, cardIdx, currentCard, voiceEnabled]);

  // Speak listening-quiz prompt automatically when entering a listen_to_id question
  useEffect(() => {
    if (phase === 'quiz' && currentQuiz?.kind === 'listen_to_id' && currentQuiz.speakText && voiceEnabled) {
      speakEnglish(currentQuiz.speakText, true, 0.84);
    }
    return () => {
      stopSpeech();
    };
  }, [phase, quizIdx, currentQuiz, voiceEnabled]);

  const totalQuestions = Math.max(lesson.quiz.length, 1);
  const accuracy = Math.round((correctCount / totalQuestions) * 100);
  const stars: 1 | 2 | 3 = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;
  const reviewPassed = accuracy >= ENGLISH_REVIEW_PASS_ACCURACY;

  // Spoken celebration ONLY when finishing a full unit, review exam, or quick quiz
  useEffect(() => {
    if (phase !== 'done' || celebrationSpoken) return;
    setCelebrationSpoken(true);
    playFanfare(soundEnabled);
    const shouldSpeakPraise = isUnitFinal || isReviewExam || isQuickQuiz;
    if (!voiceEnabled || !shouldSpeakPraise) return;

    const timer = window.setTimeout(() => {
      if (isReviewExam && !isQuickQuiz) {
        if (reviewPassed) {
          speakIndonesian('Hebat! Kamu lulus ujian penyegaran bahasa Inggris. Unit berikutnya sudah terbuka!', true, 0.94);
        } else {
          speakIndonesian('Bagus sudah mencoba. Ulangi sekali lagi supaya nilai mencapai tujuh puluh persen ya.', true, 0.94);
        }
      } else {
        speakIndonesian('Pintar! Satu bagian bahasa Inggris sudah selesai dengan baik.', true, 0.94);
      }
    }, 320);

    return () => window.clearTimeout(timer);
  }, [phase, celebrationSpoken, soundEnabled, voiceEnabled, isUnitFinal, isReviewExam, isQuickQuiz, reviewPassed]);

  const handleSelectOption = (option: string) => {
    if (selected !== null || !currentQuiz) return;
    const ok = option === currentQuiz.answer;
    setSelected(option);
    setIsCorrect(ok);

    if (firstAttemptRight[quizIdx] === undefined) {
      setFirstAttemptRight((prev) => ({ ...prev, [quizIdx]: ok }));
      if (ok) {
        setCorrectCount((c) => c + 1);
      }
    }

    // Quiet chimes only — no spoken praise on individual questions
    if (ok) {
      playCorrectSound(soundEnabled);
    } else {
      playWrongSound(soundEnabled);
    }
  };

  const handleNextQuiz = () => {
    playClickSound(soundEnabled);
    if (quizIdx + 1 < lesson.quiz.length) {
      setQuizIdx((i) => i + 1);
      setSelected(null);
      setIsCorrect(null);
    } else {
      setPhase('done');
      onComplete({
        accuracy,
        stars,
        xpEarned: isReviewExam && !reviewPassed ? 10 : lesson.xpReward,
        cardIds: lesson.cards.map((c) => c.id),
      });
    }
  };

  const handleRestart = () => {
    playClickSound(soundEnabled);
    stopSpeech();
    setPhase(hasCards ? 'cards' : 'quiz');
    setCardIdx(0);
    setQuizIdx(0);
    setSelected(null);
    setIsCorrect(null);
    setCorrectCount(0);
    setFirstAttemptRight({});
    setCelebrationSpoken(false);
  };

  return (
    <div className="min-h-screen bg-[#F6F9FC] flex flex-col">
      {/* Compact Top Bar */}
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 h-16 flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            stopSpeech();
            onClose();
          }}
          aria-label="Tutup pelajaran"
          className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex-1 min-w-0">
          <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-1 text-[11px] font-semibold text-slate-500 truncate">
            {lesson.title}
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Matikan suara' : 'Aktifkan suara'}
          className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4 text-emerald-600" />
          ) : (
            <VolumeX className="w-4 h-4 text-slate-400" />
          )}
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        {phase === 'cards' && currentCard && (
          <div className="w-full max-w-lg space-y-6 animate-pop-in">
            <div className="text-center text-xs font-bold text-indigo-700 tracking-wide">
              Kartu Kosakata {cardIdx + 1} dari {lesson.cards.length}
            </div>

            <div className="bg-white border-2 border-slate-200 rounded-3xl p-7 sm:p-9 text-center space-y-5">
              {currentCard.colorTag && (
                <div
                  className="w-16 h-16 rounded-2xl mx-auto border border-slate-200"
                  style={{ backgroundColor: currentCard.colorTag }}
                  aria-hidden="true"
                />
              )}

              <div>
                <h2 className="font-display font-bold text-4xl sm:text-5xl text-slate-900 tracking-tight">
                  {currentCard.word}
                </h2>
                <p className="mt-2 text-sm font-semibold text-indigo-600">
                  Cara baca: {currentCard.phonetic}
                </p>
              </div>

              <div className="flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => speakEnglish(currentCard.word, true, 0.85)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 border-b-4 border-indigo-800 text-white font-display font-bold text-sm btn-tactile cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  Dengarkan
                </button>
                <button
                  type="button"
                  onClick={() => speakEnglish(currentCard.word, true, 0.65)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 border-b-4 border-slate-300 text-slate-700 font-display font-bold text-sm btn-tactile cursor-pointer"
                >
                  Pelan
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-1.5">
                <div className="text-xl font-display font-bold text-slate-800">
                  {currentCard.meaning}
                </div>
                <button
                  type="button"
                  onClick={() => speakEnglish(currentCard.exampleEn, true, 0.84)}
                  className="text-sm text-slate-600 hover:text-indigo-700 font-medium cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                  <span>&ldquo;{currentCard.exampleEn}&rdquo;</span>
                </button>
                <div className="text-xs text-slate-400">{currentCard.exampleId}</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {cardIdx > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    playClickSound(soundEnabled);
                    setCardIdx((i) => i - 1);
                  }}
                  className="px-5 py-3.5 rounded-2xl bg-white hover:bg-slate-50 border-2 border-slate-200 text-slate-700 font-display font-bold text-sm cursor-pointer"
                >
                  Sebelumnya
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  playClickSound(soundEnabled);
                  if (cardIdx + 1 < lesson.cards.length) {
                    setCardIdx((i) => i + 1);
                  } else {
                    setPhase('quiz');
                  }
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-500 border-b-4 border-indigo-800 text-white font-display font-bold text-base btn-tactile cursor-pointer"
              >
                <span>
                  {cardIdx + 1 < lesson.cards.length ? 'Kata Berikutnya' : 'Mulai Latihan'}
                </span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {phase === 'quiz' && currentQuiz && (
          <div className="w-full max-w-lg space-y-5 animate-pop-in">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span className="text-indigo-700">
                {isReviewExam ? 'Ujian Penyegaran' : isQuickQuiz ? 'Kuis Cepat' : 'Latihan'} · Soal {quizIdx + 1} dari {lesson.quiz.length}
              </span>
              <span className="tabular-nums">{correctCount} benar</span>
            </div>

            <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 sm:p-8 space-y-5">
              <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 leading-snug text-center">
                {currentQuiz.prompt}
              </h2>

              {currentQuiz.speakText && (
                <div className="flex flex-col items-center gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => speakEnglish(currentQuiz.speakText!, true, 0.85)}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-50 hover:bg-indigo-100 border-2 border-indigo-200 text-indigo-700 font-display font-bold text-sm cursor-pointer"
                    >
                      <Volume2 className="w-5 h-5" />
                      Putar Suara
                    </button>
                    <button
                      type="button"
                      onClick={() => speakEnglish(currentQuiz.speakText!, true, 0.65)}
                      className="px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-display font-bold text-xs cursor-pointer"
                    >
                      Pelan
                    </button>
                  </div>
                  {currentQuiz.subHint && (
                    <span className="text-sm font-semibold text-slate-500">
                      &ldquo;{currentQuiz.subHint}&rdquo;
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {currentQuiz.options.map((option) => {
                  const isPicked = selected === option;
                  const isRightAnswer = option === currentQuiz.answer;
                  let style =
                    'bg-slate-50 hover:bg-indigo-50 border-slate-200 hover:border-indigo-300 text-slate-800';
                  if (selected !== null) {
                    if (isRightAnswer) {
                      style = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                    } else if (isPicked && !isCorrect) {
                      style = 'bg-rose-50 border-rose-500 text-rose-900';
                    } else {
                      style = 'bg-slate-50 border-slate-200 text-slate-400';
                    }
                  }
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={selected !== null}
                      onClick={() => handleSelectOption(option)}
                      className={`px-4 py-3.5 rounded-2xl border-2 font-display font-bold text-sm sm:text-base transition-colors cursor-pointer disabled:cursor-default ${style}`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>

              {selected !== null && (
                <div
                  className={`p-4 rounded-2xl border flex items-start gap-3 ${
                    isCorrect
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div className="text-sm leading-relaxed">
                    <div className="font-display font-bold">
                      {isCorrect ? 'Tepat!' : 'Belum tepat'}
                    </div>
                    <div>{currentQuiz.explainId}</div>
                  </div>
                </div>
              )}
            </div>

            {selected !== null && (
              <button
                type="button"
                onClick={handleNextQuiz}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-500 border-b-4 border-indigo-800 text-white font-display font-bold text-base btn-tactile cursor-pointer"
              >
                <span>{quizIdx + 1 < lesson.quiz.length ? 'Lanjut' : 'Lihat Hasil'}</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            )}
          </div>
        )}

        {phase === 'done' && (
          <div className="w-full max-w-md bg-white border-2 border-slate-200 rounded-3xl p-7 text-center space-y-5 animate-pop-in">
            <div className="flex justify-center gap-2">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`w-10 h-10 ${
                    n <= stars
                      ? 'text-amber-400 fill-amber-400'
                      : 'text-slate-200 fill-slate-100'
                  }`}
                />
              ))}
            </div>

            <div>
              <h2 className="font-display font-bold text-2xl text-slate-900">
                {isReviewExam && !isQuickQuiz
                  ? reviewPassed
                    ? 'Lulus Ujian Penyegaran!'
                    : 'Ayo Coba Sekali Lagi'
                  : 'Pelajaran Selesai!'}
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                {isReviewExam && !isQuickQuiz
                  ? reviewPassed
                    ? 'Unit bahasa Inggris berikutnya sekarang sudah terbuka.'
                    : `Nilai minimal ${ENGLISH_REVIEW_PASS_ACCURACY}% diperlukan untuk membuka unit berikutnya.`
                  : 'Kerja bagus! Kamu semakin akrab dengan kosakata bahasa Inggris.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-2xl bg-indigo-50 border border-indigo-100 p-3.5">
                <div className="text-xs font-semibold text-indigo-700">Akurasi</div>
                <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-0.5">
                  {accuracy}%
                </div>
              </div>
              <div className="rounded-2xl bg-amber-50 border border-amber-100 p-3.5">
                <div className="text-xs font-semibold text-amber-700">XP Inggris</div>
                <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-0.5">
                  +{isReviewExam && !reviewPassed ? 10 : lesson.xpReward}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleRestart}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-display font-bold text-sm cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Ulangi
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  onClose();
                }}
                className="flex-1 py-3 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 border-b-4 border-indigo-800 text-white font-display font-bold text-sm btn-tactile cursor-pointer"
              >
                Kembali ke Jalur
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
