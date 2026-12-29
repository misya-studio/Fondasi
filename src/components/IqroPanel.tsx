import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Layers,
  Lock,
  Play,
  Sparkles,
  Star,
  Trophy,
  Type,
  Volume2,
} from 'lucide-react';
import { APP_IMAGES } from '../data/assets';
import {
  estimateIqroMinutes,
  getAllIqroLessons,
  getIqroUnitsByVolume,
  HIJAIYAH_LETTERS,
  IQRO_UNITS,
  IQRO_VOLUMES,
  IqroIconName,
  IqroLessonNode,
  IqroVolume,
} from '../data/iqroCurriculum';
import { HijaiyahEntry } from '../data/iqroTypes';
import { IqroProgress } from '../types/math';
import { isIqroVolumeUnlocked } from '../utils/access';
import {
  buildIqroUnitReviewLesson,
  buildIqroVolumeSkipLesson,
  getLessonSequentialLockReason,
  getUnitReviewId,
  getUnitSequentialLockReason,
  isReviewLessonId,
  isReviewPassed,
  isUnitPassedOrSkipped,
  REVIEW_PASS_ACCURACY,
} from '../utils/progression';
import { triggerHaptic } from '../utils/haptics';
import { hasArabicVoice, playClickSound, speakArabic } from '../utils/sound';
import { PathConnector } from './PathConnector';
import { SafeImage } from './SafeImage';

interface IqroPanelProps {
  iqroProgress: IqroProgress;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  hasFullAccess: boolean;
  onToggleMasteredLetter: (letterId: string) => void;
  onStartIqroLesson: (lesson: IqroLessonNode) => void;
}

type IqroMode = 'path' | 'hijaiyah';
type HarakatMode = 'fathah' | 'kasrah' | 'dhammah';

const CURVE_OFFSETS = [0, 48, 0, -48];

function getIqroIcon(icon: IqroIconName) {
  switch (icon) {
    case 'volume':
      return Volume2;
    case 'layers':
      return Layers;
    case 'type':
      return Type;
    case 'sparkles':
      return Sparkles;
    case 'trophy':
      return Trophy;
    case 'star':
      return Star;
    default:
      return BookOpen;
  }
}

export function IqroPanel({
  iqroProgress,
  soundEnabled,
  voiceEnabled,
  hasFullAccess,
  onToggleMasteredLetter,
  onStartIqroLesson,
}: IqroPanelProps) {
  const [mode, setMode] = useState<IqroMode>('path');
  const [selectedVolume, setSelectedVolume] = useState<IqroVolume>(1);
  const [focusedLessonId, setFocusedLessonId] = useState<string | null>(null);
  const [harakat, setHarakat] = useState<HarakatMode>('fathah');
  const [activeLetter, setActiveLetter] = useState<HijaiyahEntry>(HIJAIYAH_LETTERS[0]);
  const [speakingLetterId, setSpeakingLetterId] = useState<string | null>(null);
  const [missingArVoice, setMissingArVoice] = useState(false);
  const speakPulseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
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
        if (speakPulseTimerRef.current !== null) {
          window.clearTimeout(speakPulseTimerRef.current);
        }
      };
    }
    return () => {
      if (speakPulseTimerRef.current !== null) {
        window.clearTimeout(speakPulseTimerRef.current);
      }
    };
  }, []);

  const completedIqro = iqroProgress.completedLessons ?? {};
  const allIqroLessons = getAllIqroLessons();
  const iqroDoneCount = allIqroLessons.filter((l) => Boolean(completedIqro[l.id])).length;
  const iqroPct = Math.round((iqroDoneCount / Math.max(allIqroLessons.length, 1)) * 100);
  const masteredCount = iqroProgress.masteredLetters.length;

  const volumeStats = IQRO_VOLUMES.map((meta) => {
    const units = getIqroUnitsByVolume(meta.volume);
    const lessons = units.flatMap((u) => u.lessons);
    const done = lessons.filter((l) => Boolean(completedIqro[l.id])).length;
    return { meta, units, lessons, done };
  });

  const activeVolumeStat =
    volumeStats.find((s) => s.meta.volume === selectedVolume) ?? volumeStats[0];
  const visibleUnits = activeVolumeStat.units;
  const activeLessons = activeVolumeStat.lessons;
  let currentActiveId: string | null = null;
  let currentActiveIqroLesson: IqroLessonNode | null = null;
  let currentActiveIqroUnit: (typeof visibleUnits)[number] | null = null;
  for (const unit of visibleUnits) {
    if (isUnitPassedOrSkipped(IQRO_UNITS, unit.id, completedIqro)) continue;
    const firstIncomplete = unit.lessons.find((l) => !completedIqro[l.id]);
    if (firstIncomplete) {
      currentActiveId = firstIncomplete.id;
      currentActiveIqroLesson = firstIncomplete;
      currentActiveIqroUnit = unit;
      break;
    }
    currentActiveId = getUnitReviewId(unit.id);
    currentActiveIqroLesson = buildIqroUnitReviewLesson(unit);
    currentActiveIqroUnit = unit;
    break;
  }
  const quickIqroIsReview = currentActiveIqroLesson
    ? isReviewLessonId(currentActiveIqroLesson.id)
    : false;

  const activeVolumeUnlocked = isIqroVolumeUnlocked(selectedVolume, hasFullAccess);
  const firstActiveVolumeUnit = visibleUnits[0];
  const isActiveVolumeSeqLocked = Boolean(
    firstActiveVolumeUnit &&
      getUnitSequentialLockReason(IQRO_UNITS, firstActiveVolumeUnit.id, completedIqro)
  );
  const prevVolumeUnits =
    selectedVolume > 1 ? getIqroUnitsByVolume((selectedVolume - 1) as IqroVolume) : [];
  const activeVolumeSkipLesson =
    activeVolumeUnlocked && isActiveVolumeSeqLocked
      ? buildIqroVolumeSkipLesson(prevVolumeUnits, activeVolumeStat.meta.shortLabel)
      : null;

  const lessonIndexMap = new Map<string, number>();
  activeLessons.forEach((l, i) => lessonIndexMap.set(l.id, i));

  const getHarakatDisplay = (entry: HijaiyahEntry, modeOverride: HarakatMode = harakat) => {
    if (modeOverride === 'kasrah') return { ar: entry.kasrah, lat: entry.kasrahLatin };
    if (modeOverride === 'dhammah') return { ar: entry.dhammah, lat: entry.dhammahLatin };
    return { ar: entry.fathah, lat: entry.fathahLatin };
  };

  const playHijaiyahLetter = (entry: HijaiyahEntry, modeOverride: HarakatMode = harakat) => {
    const hd = getHarakatDisplay(entry, modeOverride);
    triggerHaptic('tap', soundEnabled);
    setSpeakingLetterId(entry.id);
    if (speakPulseTimerRef.current !== null) {
      window.clearTimeout(speakPulseTimerRef.current);
    }
    speakPulseTimerRef.current = window.setTimeout(() => {
      setSpeakingLetterId(null);
      speakPulseTimerRef.current = null;
    }, 650);
    // Always speak immediately on direct letter tap so users on mobile
    // never need to scroll back up to press the speaker button.
    speakArabic(hd.ar, true);
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header Banner */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-emerald-700">
              Di Luar Kelas · Belajar Mengaji Bertahap · Tanpa Batas Nyawa
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 mt-0.5 text-balance">
              Belajar Iqro (1–6)
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-xl">
              Jalur belajar bahasa Arab Al-Qur&apos;an dari Iqro 1 hingga Iqro 6 (18 unit · {allIqroLessons.length} kartu): mulai huruf hijaiyah tunggal, huruf sambung, harakat, tanwin, sukun, tasydid, hingga tajwid praktis &amp; ayat pendek.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <div className="w-40 sm:w-56 h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(iqroPct, 4)}%` }}
                />
              </div>
              <span className="text-xs font-bold text-slate-600 tabular-nums whitespace-nowrap">
                {iqroDoneCount}/{allIqroLessons.length} kartu ({iqroPct}%) · {masteredCount}/{HIJAIYAH_LETTERS.length} huruf dikuasai
              </span>
            </div>
          </div>
          <div className="hidden sm:block w-24 h-24 shrink-0">
            <SafeImage
              src={APP_IMAGES.kokoStar}
              alt="Maskot belajar Iqro"
              className="w-full h-full object-contain animate-float-gentle"
            />
          </div>
        </div>

        {/* 1-Tap Quick Start Card for Mobile & Instant Play */}
        {mode === 'path' && currentActiveIqroLesson && currentActiveIqroUnit && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap', soundEnabled);
              playClickSound(soundEnabled);
              onStartIqroLesson(currentActiveIqroLesson);
            }}
            className={`w-full rounded-2xl p-3.5 sm:p-4 border-2 border-b-4 flex items-center justify-between gap-3 text-left btn-tactile cursor-pointer ${
              !activeVolumeUnlocked
                ? 'bg-amber-50 border-amber-300 border-b-amber-400'
                : quickIqroIsReview
                ? 'bg-violet-50 border-violet-300 border-b-violet-400'
                : 'bg-emerald-50 border-emerald-300 border-b-emerald-400'
            }`}
          >
            <div className="min-w-0">
              <div
                className={`text-[11px] font-bold uppercase tracking-wide ${
                  !activeVolumeUnlocked
                    ? 'text-amber-700'
                    : quickIqroIsReview
                    ? 'text-violet-700'
                    : 'text-emerald-700'
                }`}
              >
                {!activeVolumeUnlocked
                  ? `${activeVolumeStat.meta.shortLabel} · Akses Penuh`
                  : quickIqroIsReview
                  ? `${activeVolumeStat.meta.shortLabel} · Ujian Lanjut`
                  : `Lanjut Mengaji · ${activeVolumeStat.meta.shortLabel}`}
              </div>
              <div className="font-display font-bold text-base sm:text-lg text-slate-900 leading-tight truncate mt-0.5">
                {currentActiveIqroLesson.title}
              </div>
              <div className="text-xs font-medium text-slate-600 mt-0.5 tabular-nums">
                {currentActiveIqroLesson.questions.length} soal · ~{estimateIqroMinutes(currentActiveIqroLesson.questions.length, currentActiveIqroUnit.volume)} mnt · +{currentActiveIqroLesson.xpReward} XP
              </div>
            </div>
            <span
              className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-display font-bold text-sm border-b-4 ${
                !activeVolumeUnlocked
                  ? 'bg-amber-400 border-amber-600 text-amber-950'
                  : quickIqroIsReview
                  ? 'bg-violet-600 border-violet-800 text-white'
                  : 'bg-emerald-600 border-emerald-800 text-white'
              }`}
            >
              {!activeVolumeUnlocked ? (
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

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              playClickSound(soundEnabled);
              setMode('path');
            }}
            className={`py-2.5 px-4 rounded-xl border-2 font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors ${
              mode === 'path'
                ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-emerald-300'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            Jalur Iqro 1–6
          </button>
          <button
            type="button"
            onClick={() => {
              playClickSound(soundEnabled);
              setMode('hijaiyah');
            }}
            className={`py-2.5 px-4 rounded-xl border-2 font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors ${
              mode === 'hijaiyah'
                ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-emerald-300'
            }`}
          >
            <Layers className="w-4 h-4 shrink-0" />
            Papan Hijaiyah (28)
          </button>
        </div>
      </section>

      {/* ==================== MODE 1: JALUR IQRO 1-6 ==================== */}
      {mode === 'path' && (
        <div className="space-y-5">
          {/* Iqro 1–6 Volume Selector */}
          <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-display font-bold text-sm text-slate-800">
                Pilih Jilid Iqro (Iqro 1–6)
              </span>
              <span className="text-xs font-semibold text-slate-500 tabular-nums">
                {iqroDoneCount}/{allIqroLessons.length} kartu selesai
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {volumeStats.map(({ meta, units, lessons, done }) => {
                const active = selectedVolume === meta.volume;
                const volUnlocked = isIqroVolumeUnlocked(meta.volume, hasFullAccess);
                const complete =
                  (done === lessons.length && lessons.length > 0) ||
                  (units.length > 0 &&
                    isUnitPassedOrSkipped(
                      IQRO_UNITS,
                      units[units.length - 1].id,
                      completedIqro
                    ));
                const volSeqLocked = Boolean(
                  units[0] && getUnitSequentialLockReason(IQRO_UNITS, units[0].id, completedIqro)
                );
                const pct = complete ? 100 : Math.round((done / Math.max(lessons.length, 1)) * 100);
                return (
                  <button
                    key={meta.volume}
                    type="button"
                    onClick={() => {
                      playClickSound(soundEnabled);
                      setSelectedVolume(meta.volume);
                      setFocusedLessonId(null);
                    }}
                    className={`p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer min-w-0 space-y-1 ${
                      active
                        ? 'bg-emerald-50 border-emerald-500 shadow-sm'
                        : complete
                        ? 'bg-amber-50 border-amber-300'
                        : 'bg-slate-50 border-slate-200 hover:border-emerald-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`font-display font-bold text-xs truncate flex items-center gap-1 ${
                          active ? 'text-emerald-800' : 'text-slate-800'
                        }`}
                      >
                        {(!volUnlocked || volSeqLocked) && (
                          <Lock
                            className={`w-3 h-3 shrink-0 ${
                              !volUnlocked ? 'text-amber-600' : 'text-slate-400'
                            }`}
                          />
                        )}
                        {meta.shortLabel}
                      </span>
                      <span className="text-[10px] font-bold text-slate-500 tabular-nums shrink-0">
                        {complete
                          ? 'Lulus'
                          : !volUnlocked
                          ? 'Pro'
                          : volSeqLocked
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
                <span className="font-bold text-emerald-700">
                  {activeVolumeStat.meta.label}:
                </span>{' '}
                {activeVolumeStat.meta.description}
              </p>
              {activeVolumeSkipLesson && (
                <button
                  type="button"
                  onClick={() => {
                    playClickSound(soundEnabled);
                    onStartIqroLesson(activeVolumeSkipLesson);
                  }}
                  className="py-2 px-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 border-b-4 border-violet-800 text-white font-display font-bold text-xs flex items-center justify-center gap-1.5 btn-tactile cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  Tes Loncat ke {activeVolumeStat.meta.shortLabel}
                </button>
              )}
            </div>
          </section>

          {/* Winding Unit Path inside selected Iqro Volume */}
          <div className="space-y-8">
            {visibleUnits.map((unit, unitIdx) => {
              const allUnitIdx = IQRO_UNITS.findIndex((u) => u.id === unit.id);
              const prevUnit = allUnitIdx > 0 ? IQRO_UNITS[allUnitIdx - 1] : null;
              const unitVolUnlocked = isIqroVolumeUnlocked(unit.volume, hasFullAccess);
              const unitSeqLock = getUnitSequentialLockReason(
                IQRO_UNITS,
                unit.id,
                completedIqro
              );
              const reviewLesson = buildIqroUnitReviewLesson(unit);
              const skipToThisUnitLesson =
                prevUnit && unitVolUnlocked
                  ? {
                      ...buildIqroUnitReviewLesson(prevUnit),
                      title: `Tes Loncat ke Unit ${unitIdx + 1}`,
                      subtitle: `Lulus min. ${REVIEW_PASS_ACCURACY}% untuk langsung membuka ${unit.title}`,
                    }
                  : null;
              const unitNodes: IqroLessonNode[] = [...unit.lessons, reviewLesson];
              const unitDoneCount = unit.lessons.filter((l) => completedIqro[l.id]).length;
              const unitReviewPassed = isReviewPassed(completedIqro, unit.id);
              const unitPassedOrSkipped = isUnitPassedOrSkipped(
                IQRO_UNITS,
                unit.id,
                completedIqro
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
                          Iqro {unit.volume} · Unit {unitIdx + 1} · {unit.lessons.length} kartu + ujian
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
                      {unitVolUnlocked && unitSeqLock && skipToThisUnitLesson ? (
                        <button
                          type="button"
                          onClick={() => {
                            playClickSound(soundEnabled);
                            onStartIqroLesson(skipToThisUnitLesson);
                          }}
                          className="py-2 px-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 border-b-4 border-violet-800 text-white font-display font-bold text-xs flex items-center gap-1.5 btn-tactile cursor-pointer whitespace-nowrap"
                        >
                          <Trophy className="w-3.5 h-3.5" />
                          Tes Loncat Unit
                        </button>
                      ) : unitVolUnlocked && !unitReviewPassed && !unitPassedOrSkipped ? (
                        <button
                          type="button"
                          onClick={() => {
                            playClickSound(soundEnabled);
                            onStartIqroLesson(reviewLesson);
                          }}
                          className="py-2 px-3.5 rounded-xl bg-white/20 hover:bg-white/30 border border-white/35 text-white font-display font-bold text-xs flex items-center gap-1.5 btn-tactile cursor-pointer whitespace-nowrap"
                        >
                          <Trophy className="w-3.5 h-3.5" />
                          Tes Loncat Unit
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {/* S-Curve Cards with dashed connectors */}
                  <div className="relative py-4 flex flex-col items-center overflow-x-clip">
                    {unitNodes.map((lesson, lIdx) => {
                      const isReview = isReviewLessonId(lesson.id);
                      const globalIdx = isReview
                        ? (lessonIndexMap.get(unit.lessons[unit.lessons.length - 1]?.id ?? '') ?? 0) + 1
                        : lessonIndexMap.get(lesson.id) ?? 0;
                      const prevLesson = lIdx > 0 ? unitNodes[lIdx - 1] : null;
                      const prevGlobalIdx =
                        prevLesson !== null
                          ? lessonIndexMap.get(prevLesson.id) ?? Math.max(0, globalIdx - 1)
                          : 0;
                      const offset = CURVE_OFFSETS[(globalIdx + unitIdx) % CURVE_OFFSETS.length];
                      const prevOffset =
                        prevLesson !== null
                          ? CURVE_OFFSETS[(prevGlobalIdx + unitIdx) % CURVE_OFFSETS.length]
                          : offset;

                      const completion = completedIqro[lesson.id];
                      const isCompleted = isReview
                        ? isReviewPassed(completedIqro, unit.id)
                        : Boolean(completion);
                      const isPrevCompleted = prevLesson ? Boolean(completedIqro[prevLesson.id]) : false;
                      const isVolUnlocked = isIqroVolumeUnlocked(unit.volume, hasFullAccess);
                      const seqLockReason = getLessonSequentialLockReason(
                        IQRO_UNITS,
                        lesson.id,
                        completedIqro
                      );
                      const isUnlocked = isVolUnlocked && !seqLockReason;
                      const isCurrent = isUnlocked && lesson.id === currentActiveId;
                      const isFocused =
                        focusedLessonId === lesson.id ||
                        (focusedLessonId === null && isCurrent);
                      const connectorStatus = isPrevCompleted
                        ? 'done'
                        : isCurrent
                        ? 'active'
                        : 'locked';
                      const Icon = getIqroIcon(lesson.icon);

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
                              aria-label={`${lesson.title}${!isUnlocked ? ' (Terkunci)' : isCompleted ? ' (Selesai)' : ''}`}
                              className={`relative w-20 h-20 rounded-full flex items-center justify-center border-b-[6px] btn-tactile cursor-pointer ${
                                !isUnlocked
                                  ? 'bg-slate-100 border-slate-300 text-slate-400 hover:bg-slate-200 border-2'
                                  : isCompleted
                                  ? 'bg-amber-400 border-amber-600 text-amber-950 hover:bg-amber-300'
                                  : isReview
                                  ? 'bg-violet-600 border-violet-800 text-white ring-4 ring-violet-200'
                                  : isCurrent
                                  ? `${unit.accentBg} ${unit.accentBorder} text-white ring-8 ring-emerald-100 animate-active-node`
                                  : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50 border-2'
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
                                <Icon className="w-8 h-8" />
                              )}
                            </button>

                            {completion && (
                              <div className="mt-2 flex items-center gap-1">
                                {[1, 2, 3].map((s) => (
                                  <Star
                                    key={s}
                                    className={`w-4 h-4 ${
                                      s <= completion.stars
                                        ? 'fill-amber-400 text-amber-500'
                                        : 'fill-slate-200 text-slate-200'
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
                                <div className="min-w-0">
                                  <div className="font-display font-bold text-base text-slate-900">
                                    {lesson.title}
                                  </div>
                                  <div className="text-xs text-slate-500 mt-0.5">
                                    {lesson.subtitle} · +{lesson.xpReward} XP
                                  </div>
                                </div>
                                <span className="text-xs font-bold text-slate-500 tabular-nums shrink-0 text-right">
                                  {lesson.questions.length} soal · ~{estimateIqroMinutes(lesson.questions.length, unit.volume)} mnt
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
                              {isVolUnlocked && seqLockReason ? (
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
                                        onStartIqroLesson(skipToThisUnitLesson);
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
                                    onStartIqroLesson(lesson);
                                  }}
                                  className={`mt-3 w-full py-2.5 px-4 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 btn-tactile cursor-pointer ${
                                    !isVolUnlocked
                                      ? 'bg-amber-400 hover:bg-amber-300 border-b-4 border-amber-600 text-amber-950'
                                      : isCompleted
                                      ? 'bg-amber-400 hover:bg-amber-300 border-b-4 border-amber-600 text-amber-950'
                                      : isReview
                                      ? 'bg-violet-600 hover:bg-violet-500 border-b-4 border-violet-800 text-white'
                                      : `${unit.accentBg} hover:opacity-95 border-b-4 ${unit.accentBorder} text-white`
                                  }`}
                                >
                                  {!isVolUnlocked ? (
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
                                        ? 'Ulangi Kartu'
                                        : 'Mulai Kartu'}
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

      {/* ==================== MODE 2: PAPAN HIJAIYAH 28 HURUF ==================== */}
      {mode === 'hijaiyah' && (
        <div className="space-y-5">
          {/* Active Letter Detail Card */}
          <section className="bg-white border-2 border-emerald-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <button
                  type="button"
                  onClick={() => playHijaiyahLetter(activeLetter)}
                  className={`w-24 h-24 rounded-2xl bg-emerald-50 border-2 flex items-center justify-center shrink-0 btn-tactile cursor-pointer transition-all ${
                    speakingLetterId === activeLetter.id
                      ? 'border-emerald-500 ring-4 ring-emerald-200 scale-[1.03]'
                      : 'border-emerald-300'
                  }`}
                  aria-label={`Dengarkan huruf ${activeLetter.name}`}
                >
                  <span dir="rtl" lang="ar" className="font-arabic font-bold text-5xl text-emerald-900">
                    {getHarakatDisplay(activeLetter).ar}
                  </span>
                </button>
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-bold text-emerald-700">
                    {activeLetter.name} · dibaca “{getHarakatDisplay(activeLetter).lat}”
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {activeLetter.tip}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => playHijaiyahLetter(activeLetter)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-xs font-bold text-emerald-800 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Dengarkan
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playClickSound(soundEnabled);
                        onToggleMasteredLetter(activeLetter.id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                        iqroProgress.masteredLetters.includes(activeLetter.id)
                          ? 'bg-amber-400 text-amber-950'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {iqroProgress.masteredLetters.includes(activeLetter.id) ? 'Sudah Bisa!' : 'Tandai Bisa'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Joined forms preview */}
            <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100 text-center">
              {[
                { label: 'Tunggal', glyph: activeLetter.isolated },
                { label: 'Awal', glyph: activeLetter.initial },
                { label: 'Tengah', glyph: activeLetter.medial },
                { label: 'Akhir', glyph: activeLetter.final },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => playHijaiyahLetter(activeLetter)}
                  className="bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl p-2 cursor-pointer transition-colors btn-tactile"
                  aria-label={`Dengarkan bentuk ${item.label.toLowerCase()} huruf ${activeLetter.name}`}
                >
                  <div dir="rtl" lang="ar" className="font-arabic font-bold text-2xl sm:text-3xl text-slate-800">
                    {item.glyph}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500">{item.label}</div>
                </button>
              ))}
            </div>
          </section>

          {missingArVoice && (
            <p className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">
              Suara Arab belum terpasang di perangkat ini. Aktifkan paket Bahasa Arab di pengaturan Text-to-Speech perangkat agar suara huruf hijaiyah terdengar.
            </p>
          )}

          {/* Harakat Switcher */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <span className="font-display font-bold text-sm text-slate-800 block">
                Pilih Harakat Papan
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                Ketuk huruf mana saja untuk langsung mendengar bunyinya
              </span>
            </div>
            <div className="flex gap-2">
              {(
                [
                  { id: 'fathah', label: 'Fathah (a)' },
                  { id: 'kasrah', label: 'Kasrah (i)' },
                  { id: 'dhammah', label: 'Dhammah (u)' },
                ] as { id: HarakatMode; label: string }[]
              ).map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    setHarakat(h.id);
                    playHijaiyahLetter(activeLetter, h.id);
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    harakat === h.id
                      ? 'bg-emerald-600 border-emerald-700 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-emerald-300'
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>
          </div>

          {/* 28-Letter Hijaiyah Grid (RTL flow from Alif on the right!) */}
          <div
            dir="rtl"
            className="grid grid-cols-4 sm:grid-cols-7 gap-2.5"
          >
            {HIJAIYAH_LETTERS.map((entry) => {
              const isSelected = activeLetter.id === entry.id;
              const isSpeaking = speakingLetterId === entry.id;
              const isMastered = iqroProgress.masteredLetters.includes(entry.id);
              const hd = getHarakatDisplay(entry);
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => {
                    setActiveLetter(entry);
                    playHijaiyahLetter(entry);
                  }}
                  aria-label={`${entry.name} dibaca ${hd.lat}, ketuk untuk mendengar suara`}
                  className={`relative p-3 rounded-2xl border-2 border-b-4 transition-all btn-tactile cursor-pointer flex flex-col items-center gap-0.5 ${
                    isSpeaking
                      ? 'bg-emerald-100 border-emerald-500 text-emerald-950 ring-4 ring-emerald-200 scale-[1.03]'
                      : isSelected
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                      : isMastered
                      ? 'bg-amber-50 border-amber-300 text-slate-900'
                      : 'bg-white border-slate-200 hover:border-emerald-300 text-slate-800'
                  }`}
                >
                  <Volume2
                    className={`w-3.5 h-3.5 absolute top-1.5 right-1.5 transition-colors ${
                      isSpeaking
                        ? 'text-emerald-700'
                        : isSelected
                        ? 'text-emerald-500'
                        : 'text-slate-300'
                    }`}
                  />
                  {isMastered && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 absolute top-1.5 left-1.5" />
                  )}
                  <span lang="ar" className="font-arabic font-bold text-3xl leading-normal">
                    {hd.ar}
                  </span>
                  <span dir="ltr" className="text-[11px] font-bold text-slate-500">
                    {hd.lat}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
