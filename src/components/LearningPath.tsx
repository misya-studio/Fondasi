import { useState } from 'react';
import {
  Apple,
  BookOpen,
  Check,
  Clock,
  Coins,
  Layers,
  Lock,
  Minus,
  Play,
  Plus,
  Ruler,
  Scale,
  Shapes,
  Sparkles,
  Star,
  Train,
  Trophy,
} from 'lucide-react';
import { APP_IMAGES } from '../data/assets';
import {
  estimateMathMinutes,
  getAllLessonsByTrack,
  getUnitsByTrack,
  TRACK_LIST,
  TRACK_THEMES,
} from '../data/curriculum';
import {
  LessonCompletion,
  LessonIconName,
  LessonNode,
  TrackId,
} from '../types/math';
import { isMathUnitUnlocked } from '../utils/access';
import {
  buildMathUnitReviewLesson,
  getLessonSequentialLockReason,
  getUnitReviewId,
  getUnitSequentialLockReason,
  isReviewLessonId,
  isReviewPassed,
  isUnitPassedOrSkipped,
  REVIEW_PASS_ACCURACY,
} from '../utils/progression';
import { triggerHaptic } from '../utils/haptics';
import { playClickSound } from '../utils/sound';
import { PathConnector } from './PathConnector';
import { SafeImage } from './SafeImage';

interface LearningPathProps {
  activeTrack: TrackId;
  completedLessons: Record<string, LessonCompletion>;
  soundEnabled: boolean;
  hasFullAccess: boolean;
  childName?: string;
  onSelectTrack: (track: TrackId) => void;
  onStartLesson: (lesson: LessonNode) => void;
}

function getLessonIcon(icon: LessonIconName, className = 'w-7 h-7') {
  switch (icon) {
    case 'apple':
      return <Apple className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'shapes':
      return <Shapes className={className} />;
    case 'plus':
      return <Plus className={className} strokeWidth={3} />;
    case 'minus':
      return <Minus className={className} strokeWidth={3} />;
    case 'scale':
      return <Scale className={className} />;
    case 'train':
      return <Train className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'coins':
      return <Coins className={className} />;
    case 'ruler':
      return <Ruler className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

const CURVE_OFFSETS = [0, -48, -62, -18, 32, 56, 18];

export function LearningPath({
  activeTrack,
  completedLessons,
  soundEnabled,
  hasFullAccess,
  childName,
  onSelectTrack,
  onStartLesson,
}: LearningPathProps) {
  const theme = TRACK_THEMES[activeTrack];
  const allUnits = getUnitsByTrack(activeTrack);
  const allLessons = getAllLessonsByTrack(activeTrack);
  const [selectedSemester, setSelectedSemester] = useState<1 | 2>(1);
  const [selectedUnitFilter, setSelectedUnitFilter] = useState<string>('all');
  const [focusedLessonId, setFocusedLessonId] = useState<string | null>(null);

  const sem1Units = allUnits.filter((u) => u.semester === 1);
  const sem2Units = allUnits.filter((u) => u.semester === 2);
  const sem1Lessons = sem1Units.flatMap((u) => u.lessons);
  const sem2Lessons = sem2Units.flatMap((u) => u.lessons);
  const sem1Done = sem1Lessons.filter((l) => completedLessons[l.id]).length;
  const sem2Done = sem2Lessons.filter((l) => completedLessons[l.id]).length;

  const semesterUnits = selectedSemester === 1 ? sem1Units : sem2Units;
  const semesterLessons = selectedSemester === 1 ? sem1Lessons : sem2Lessons;
  const semesterDone = selectedSemester === 1 ? sem1Done : sem2Done;
  const semesterPct = Math.round((semesterDone / Math.max(semesterLessons.length, 1)) * 100);

  let currentActiveId: string | null = null;
  let currentActiveLesson: LessonNode | null = null;
  let currentActiveUnit: (typeof semesterUnits)[number] | null = null;
  for (const unit of semesterUnits) {
    if (isUnitPassedOrSkipped(allUnits, unit.id, completedLessons)) continue;
    const firstIncomplete = unit.lessons.find((l) => !completedLessons[l.id]);
    if (firstIncomplete) {
      currentActiveId = firstIncomplete.id;
      currentActiveLesson = firstIncomplete;
      currentActiveUnit = unit;
      break;
    }
    const review = buildMathUnitReviewLesson(unit);
    currentActiveId = getUnitReviewId(unit.id);
    currentActiveLesson = review;
    currentActiveUnit = unit;
    break;
  }
  const isQuickStartPaywallUnlocked = currentActiveUnit
    ? isMathUnitUnlocked(currentActiveUnit.id, hasFullAccess)
    : false;
  const quickStartIsReview = currentActiveLesson ? isReviewLessonId(currentActiveLesson.id) : false;

  const lessonIndexMap = new Map<string, number>();
  allLessons.forEach((l, idx) => lessonIndexMap.set(l.id, idx));

  const visibleUnits =
    selectedUnitFilter === 'all'
      ? semesterUnits
      : semesterUnits.filter((u) => u.id === selectedUnitFilter);

  const handleChangeSemester = (sem: 1 | 2) => {
    playClickSound(soundEnabled);
    setSelectedSemester(sem);
    setSelectedUnitFilter('all');
    setFocusedLessonId(null);
  };

  const handleJumpToUnit = (unitId: string) => {
    playClickSound(soundEnabled);
    setSelectedUnitFilter(unitId);
    setFocusedLessonId(null);
  };

  return (
    <div className="space-y-5 pb-10">
      {/* Track Picker Cards (TK A / TK B / SD Kelas 1) */}
      <section aria-label="Pilih Tingkat Belajar" className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {TRACK_LIST.map((track) => {
          const isActive = track.id === activeTrack;
          const trackLessons = getAllLessonsByTrack(track.id);
          const done = trackLessons.filter((l) => completedLessons[l.id]).length;
          return (
            <button
              key={track.id}
              type="button"
              onClick={() => {
                playClickSound(soundEnabled);
                setFocusedLessonId(null);
                setSelectedUnitFilter('all');
                onSelectTrack(track.id);
              }}
              className={`group rounded-2xl p-2.5 sm:p-3.5 border-2 border-b-4 text-left flex flex-col sm:flex-row items-center gap-2 sm:gap-3 btn-tactile cursor-pointer ${
                isActive
                  ? `${track.bgSoft} ${track.borderSoft} ring-2 ${track.ringClass}`
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden shrink-0 bg-white border border-slate-100">
                <SafeImage
                  src={track.image}
                  alt={`Ilustrasi tingkat ${track.label}`}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0 text-center sm:text-left">
                <div className={`font-display font-bold text-sm sm:text-base leading-tight truncate ${isActive ? track.textClass : 'text-slate-800'}`}>
                  {track.label}
                </div>
                <div className="text-[11px] sm:text-xs font-medium text-slate-500 mt-0.5 tabular-nums whitespace-nowrap">
                  2 sem · {done}/{trackLessons.length}
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* Active Track Summary + Semester 1 / Semester 2 Switcher */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-500">
              {childName ? `Semangat belajar, ${childName}! · ` : ''}
              {theme.faseLabel} · {theme.ageRange}
            </div>
            <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900 mt-0.5 truncate">
              {theme.label} · Semester {selectedSemester}
            </h1>
            <div className="mt-2.5 flex items-center gap-3">
              <div className="w-40 sm:w-56 h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(semesterPct, 3)}%`,
                    backgroundColor: theme.accentHex,
                  }}
                />
              </div>
              <span className="text-xs font-bold text-slate-600 tabular-nums whitespace-nowrap">
                {semesterDone}/{semesterLessons.length} ({semesterPct}%)
              </span>
            </div>
          </div>
          <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0">
            <SafeImage
              src={APP_IMAGES.taroCheer}
              alt="Maskot panda merah menyapa di jalur belajar"
              className="w-full h-full object-contain"
            />
          </div>
        </div>

        {/* 1-Tap Quick Start Card for Mobile & Instant Play */}
        {currentActiveLesson && currentActiveUnit && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap', soundEnabled);
              playClickSound(soundEnabled);
              onStartLesson(currentActiveLesson);
            }}
            className={`w-full rounded-2xl p-3.5 sm:p-4 border-2 border-b-4 flex items-center justify-between gap-3 text-left btn-tactile cursor-pointer ${
              !isQuickStartPaywallUnlocked
                ? 'bg-amber-50 border-amber-300 border-b-amber-400'
                : quickStartIsReview
                ? 'bg-violet-50 border-violet-300 border-b-violet-400'
                : `${theme.bgSoft} ${theme.borderSoft}`
            }`}
          >
            <div className="min-w-0">
              <div
                className={`text-[11px] font-bold uppercase tracking-wide ${
                  !isQuickStartPaywallUnlocked
                    ? 'text-amber-700'
                    : quickStartIsReview
                    ? 'text-violet-700'
                    : theme.textClass
                }`}
              >
                {!isQuickStartPaywallUnlocked
                  ? `Unit ${currentActiveUnit.order} · Akses Penuh`
                  : quickStartIsReview
                  ? `Unit ${currentActiveUnit.order} · Ujian Lanjut`
                  : `Lanjut Belajar · Unit ${currentActiveUnit.order}`}
              </div>
              <div className="font-display font-bold text-base sm:text-lg text-slate-900 leading-tight truncate mt-0.5">
                {currentActiveLesson.title}
              </div>
              <div className="text-xs font-medium text-slate-600 mt-0.5 tabular-nums">
                {currentActiveLesson.questions.length} soal · ~{estimateMathMinutes(currentActiveLesson.questions.length, activeTrack)} mnt · +{currentActiveLesson.xpReward} XP
              </div>
            </div>
            <span
              className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-display font-bold text-sm border-b-4 ${
                !isQuickStartPaywallUnlocked
                  ? 'bg-amber-400 border-amber-600 text-amber-950'
                  : quickStartIsReview
                  ? 'bg-violet-600 border-violet-800 text-white'
                  : theme.buttonClass
              }`}
            >
              {!isQuickStartPaywallUnlocked ? (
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

        {/* Semester 1 / Semester 2 Segmented Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 rounded-2xl">
          {[
            { sem: 1 as const, label: 'Semester 1', sub: `Unit 1–6 · ${sem1Done}/${sem1Lessons.length} selesai` },
            { sem: 2 as const, label: 'Semester 2', sub: `Unit 7–12 · ${sem2Done}/${sem2Lessons.length} selesai` },
          ].map((item) => {
            const active = selectedSemester === item.sem;
            return (
              <button
                key={item.sem}
                type="button"
                onClick={() => handleChangeSemester(item.sem)}
                className={`py-2.5 px-3 rounded-xl text-left sm:text-center transition-colors cursor-pointer ${
                  active
                    ? 'bg-white shadow-sm border border-slate-200 text-slate-900'
                    : 'text-slate-600 hover:text-slate-900 border border-transparent'
                }`}
              >
                <div className={`font-display font-bold text-sm leading-tight whitespace-nowrap ${active ? theme.textClass : ''}`}>
                  {item.label}
                </div>
                <div className="text-[11px] font-medium text-slate-500 mt-0.5 tabular-nums whitespace-nowrap truncate">
                  {item.sub}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Unit Selector (6 Units in Active Semester) */}
      <section aria-label={`Daftar Unit Semester ${selectedSemester}`} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="font-display font-bold text-sm text-slate-800">
            Unit Semester {selectedSemester} (6 Unit)
          </span>
          {selectedUnitFilter !== 'all' && (
            <button
              type="button"
              onClick={() => handleJumpToUnit('all')}
              className="text-xs font-bold text-sky-600 hover:underline cursor-pointer whitespace-nowrap"
            >
              Tampilkan Semua (6 Unit)
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {semesterUnits.map((unit) => {
            const doneCount = unit.lessons.filter((l) => completedLessons[l.id]).length;
            const unitReviewPassed = isReviewPassed(completedLessons, unit.id);
            const unitComplete =
              unitReviewPassed ||
              isUnitPassedOrSkipped(allUnits, unit.id, completedLessons);
            const isSelected = selectedUnitFilter === unit.id;
            const unitUnlocked = isMathUnitUnlocked(unit.id, hasFullAccess);
            const unitSeqLock = getUnitSequentialLockReason(allUnits, unit.id, completedLessons);
            const shortTitle = unit.title.replace(/^Unit \d+\s*·\s*/, '');
            return (
              <button
                key={unit.id}
                type="button"
                onClick={() => handleJumpToUnit(isSelected ? 'all' : unit.id)}
                title={unitSeqLock ?? unit.capaian}
                className={`p-2.5 rounded-xl border-2 text-left transition-colors cursor-pointer min-w-0 ${
                  isSelected
                    ? `${theme.bgSoft} ${theme.borderSoft} ${theme.textClass}`
                    : unitComplete
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : unitSeqLock && unitUnlocked
                    ? 'bg-slate-50 border-slate-200 text-slate-500 hover:border-violet-300'
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-display font-bold text-xs tabular-nums whitespace-nowrap flex items-center gap-1">
                    {(!unitUnlocked || unitSeqLock) && (
                      <Lock className={`w-3 h-3 shrink-0 ${!unitUnlocked ? 'text-amber-600' : 'text-slate-400'}`} />
                    )}
                    Unit {unit.order}
                  </span>
                  <span className="text-[11px] font-bold text-slate-500 tabular-nums whitespace-nowrap">
                    {unitComplete
                      ? 'Lulus'
                      : !unitUnlocked
                      ? 'Pro'
                      : unitSeqLock
                      ? 'Tes'
                      : doneCount === unit.lessons.length
                      ? 'Ujian'
                      : `${doneCount}/${unit.lessons.length}`}
                  </span>
                </div>
                <div className="text-xs font-semibold truncate mt-0.5 leading-tight">
                  {shortTitle}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Units & Winding Learning Nodes */}
      <div className="space-y-8">
        {visibleUnits.map((unit, unitIdx) => {
          const allUnitIdx = allUnits.findIndex((u) => u.id === unit.id);
          const prevUnit = allUnitIdx > 0 ? allUnits[allUnitIdx - 1] : null;
          const unitPaywallUnlocked = isMathUnitUnlocked(unit.id, hasFullAccess);
          const unitSeqLock = getUnitSequentialLockReason(allUnits, unit.id, completedLessons);
          const reviewLesson = buildMathUnitReviewLesson(unit);
          const skipToThisUnitLesson =
            prevUnit && unitPaywallUnlocked
              ? {
                  ...buildMathUnitReviewLesson(prevUnit),
                  title: `Tes Loncat ke Unit ${unit.order}`,
                  subtitle: `Uji materi Unit ${prevUnit.order} (lulus min. ${REVIEW_PASS_ACCURACY}%) untuk langsung membuka Unit ${unit.order}`,
                }
              : null;
          const unitNodes: LessonNode[] = [...unit.lessons, reviewLesson];
          const unitDoneCount = unit.lessons.filter((l) => completedLessons[l.id]).length;
          const unitReviewPassed = isReviewPassed(completedLessons, unit.id);
          const unitPassedOrSkipped = isUnitPassedOrSkipped(allUnits, unit.id, completedLessons);

          return (
            <section key={unit.id} id={unit.id} className="space-y-6">
              {/* Unit Banner with Capaian Belajar */}
              <div
                className={`${
                  unitSeqLock ? 'bg-slate-500 border-slate-700' : `${unit.accentBg} ${unit.accentBorder}`
                } border-b-4 rounded-2xl p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white/85 mb-0.5 flex items-center gap-1.5">
                    {unitSeqLock && <Lock className="w-3.5 h-3.5 shrink-0" />}
                    <span>
                      Semester {unit.semester} · {unit.lessons.length} pelajaran + ujian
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
                      {unitPassedOrSkipped ? 'Lulus' : 'Selesai'}
                    </div>
                    <div className="font-display font-bold text-xl tabular-nums">
                      {unitDoneCount}/{unit.lessons.length}
                    </div>
                  </div>
                  {unitPaywallUnlocked && unitSeqLock && skipToThisUnitLesson ? (
                    <button
                      type="button"
                      onClick={() => {
                        playClickSound(soundEnabled);
                        onStartLesson(skipToThisUnitLesson);
                      }}
                      className="py-2 px-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 border-b-4 border-violet-800 text-white font-display font-bold text-xs flex items-center gap-1.5 btn-tactile cursor-pointer whitespace-nowrap"
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      Tes Loncat ke Unit {unit.order}
                    </button>
                  ) : unitPaywallUnlocked && !unitReviewPassed && !unitPassedOrSkipped ? (
                    <button
                      type="button"
                      onClick={() => {
                        playClickSound(soundEnabled);
                        onStartLesson(reviewLesson);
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

                  const completion = completedLessons[lesson.id];
                  const isCompleted = isReview
                    ? isReviewPassed(completedLessons, unit.id)
                    : Boolean(completion);
                  const isPrevCompleted = prevLesson ? Boolean(completedLessons[prevLesson.id]) : false;
                  const isPaywallUnlocked = isMathUnitUnlocked(unit.id, hasFullAccess);
                  const seqLockReason = getLessonSequentialLockReason(
                    allUnits,
                    lesson.id,
                    completedLessons
                  );
                  const isLessonUnlocked = isPaywallUnlocked && !seqLockReason;
                  const isCurrent = isLessonUnlocked && lesson.id === currentActiveId;
                  const isFocused =
                    focusedLessonId === lesson.id ||
                    (focusedLessonId === null &&
                      (isCurrent || (selectedUnitFilter !== 'all' && lIdx === 0 && !isCompleted && isLessonUnlocked)));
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
                            src={unitIdx % 2 === 0 ? APP_IMAGES.kokoStar : APP_IMAGES.taroCheer}
                            alt="Maskot pendamping belajar"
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
                          aria-label={`${lesson.title}${!isLessonUnlocked ? ', terkunci' : isCompleted ? ', selesai' : ', siap dimulai'}`}
                          className={`relative w-20 h-20 rounded-full flex items-center justify-center border-b-[6px] btn-tactile cursor-pointer ${
                            !isLessonUnlocked
                              ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-400 border-2'
                              : isCompleted
                              ? 'bg-amber-400 hover:bg-amber-300 border-amber-600 text-amber-950'
                              : isReview
                              ? 'bg-violet-600 hover:bg-violet-500 border-violet-800 text-white ring-4 ring-violet-200'
                              : isCurrent
                              ? `${theme.buttonClass} ring-4 ${theme.ringClass} animate-active-node`
                              : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-600 border-2'
                          }`}
                        >
                          {!isLessonUnlocked ? (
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
                            getLessonIcon(lesson.icon, 'w-8 h-8')
                          )}
                        </button>

                        {completion && (
                          <div className="flex items-center gap-0.5 mt-2" aria-label={`${completion.stars} dari 3 bintang`}>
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
                                ? isLessonUnlocked
                                  ? 'text-violet-800'
                                  : 'text-slate-400'
                                : isCompleted || isCurrent
                                ? 'text-slate-900'
                                : isLessonUnlocked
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
                              {lesson.questions.length} soal · ~{estimateMathMinutes(lesson.questions.length, activeTrack)} mnt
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
                          {isPaywallUnlocked && seqLockReason ? (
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
                                    onStartLesson(skipToThisUnitLesson);
                                  }}
                                  className="w-full py-2.5 px-4 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-500 border-b-4 border-violet-800 text-white btn-tactile cursor-pointer"
                                >
                                  <Trophy className="w-4 h-4" />
                                  Tes Loncat ke Unit {unit.order}
                                </button>
                              )}
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                playClickSound(soundEnabled);
                                onStartLesson(lesson);
                              }}
                              className={`mt-3 w-full py-2.5 px-4 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 btn-tactile cursor-pointer ${
                                !isPaywallUnlocked
                                  ? 'bg-amber-400 hover:bg-amber-300 border-b-4 border-amber-600 text-amber-950'
                                  : isCompleted
                                  ? 'bg-amber-400 hover:bg-amber-300 border-b-4 border-amber-600 text-amber-950'
                                  : isReview
                                  ? 'bg-violet-600 hover:bg-violet-500 border-b-4 border-violet-800 text-white'
                                  : theme.buttonClass
                              }`}
                            >
                              {!isPaywallUnlocked ? (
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
                                    : 'Mulai Belajar'}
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
  );
}
