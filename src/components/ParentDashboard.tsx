import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  Camera,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Loader2,
  Lock,
  Play,
  Plus,
  Share2,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { BadgesView } from './BadgesView';
import { BADGE_DEFINITIONS } from '../data/assets';
import {
  CURRICULUM_UNITS,
  getAllLessonsByTrack,
  getUnitsByTrackAndSemester,
  TRACK_LIST,
  TRACK_THEMES,
} from '../data/curriculum';
import {
  getAllIqroLessons,
  getIqroUnitsByVolume,
  HIJAIYAH_LETTERS,
  IQRO_VOLUMES,
} from '../data/iqroCurriculum';
import { getAllPhonicsLessons, getPhonicsUnitsByStage, PHONICS_STAGES } from '../data/phonicsCurriculum';
import { ALPHABET_ENTRIES, READING_SENTENCES, READING_WORDS } from '../data/readingData';
import { ChildAvatarColor, ChildProfile, LessonNode, TrackId, UserProgress } from '../types/math';
import { getAvatarColorMeta, getChildInitials } from '../utils/children';
import { getChildPhoto, removeChildPhoto, saveChildPhotoFromFile } from '../utils/childPhotos';
import {
  downloadReportCard,
  generateReportCardBlob,
  ReportCardData,
  ReportCardFormat,
  shareReportCard,
} from '../utils/exportReportCard';
import {
  buildMathUnitReviewLesson,
  getUnitSequentialLockReason,
  isReviewLessonId,
  isReviewPassed,
} from '../utils/progression';
import { playClickSound } from '../utils/sound';

interface ParentDashboardProps {
  progress: UserProgress;
  childName?: string;
  avatarColor?: ChildAvatarColor;
  childrenProfiles?: ChildProfile[];
  activeChildId?: string;
  onSelectChild?: (childId: string) => void;
  onManageChildren?: () => void;
  onStartLesson: (lesson: LessonNode) => void;
  onOpenReading: () => void;
  onOpenIqro: () => void;
  onResetProgress?: () => void;
}

function formatDateId(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return '';
  }
}

export function ParentDashboard({
  progress,
  childName,
  avatarColor = 'sky',
  childrenProfiles = [],
  activeChildId,
  onSelectChild,
  onManageChildren,
  onStartLesson,
  onOpenReading,
  onOpenIqro,
  onResetProgress,
}: ParentDashboardProps) {
  const [selectedTrack, setSelectedTrack] = useState<TrackId>(progress.activeTrack);
  const [selectedSem, setSelectedSem] = useState<1 | 2>(1);
  const [reportFormat, setReportFormat] = useState<ReportCardFormat>('feed');
  const [exporting, setExporting] = useState(false);
  const [exportMsg, setExportMsg] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const photoKey = activeChildId || 'guest';
  const [childPhoto, setChildPhoto] = useState<string | null>(() => getChildPhoto(photoKey));
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const theme = TRACK_THEMES[selectedTrack];

  useEffect(() => {
    setChildPhoto(getChildPhoto(photoKey));
  }, [photoKey]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const totalCurriculumLessons = CURRICULUM_UNITS.reduce((sum, u) => sum + u.lessons.length, 0);
  const allPhonicsLessons = getAllPhonicsLessons();
  const allIqroLessons = getAllIqroLessons();
  const ip = progress.iqroProgress ?? { masteredLetters: [], completedLessons: {} };
  const iqroDoneCount = allIqroLessons.filter((l) => Boolean(ip.completedLessons?.[l.id])).length;
  const rp = progress.readingProgress ?? {
    masteredLetters: [],
    masteredWords: [],
    masteredSentences: [],
    quizzesCompleted: 0,
    completedLessons: {},
  };
  const phonicsDoneCount = Object.keys(rp.completedLessons ?? {}).filter(
    (id) => !isReviewLessonId(id)
  ).length;
  const readingMasteredTotal =
    rp.masteredLetters.length + rp.masteredWords.length + rp.masteredSentences.length;
  const readingAvailableTotal =
    ALPHABET_ENTRIES.length + READING_WORDS.length + READING_SENTENCES.length;

  const trackUnits = getUnitsByTrackAndSemester(selectedTrack, selectedSem);
  const allTrackUnits = [
    ...getUnitsByTrackAndSemester(selectedTrack, 1),
    ...getUnitsByTrackAndSemester(selectedTrack, 2),
  ];
  const trackLessons = getAllLessonsByTrack(selectedTrack);
  const semLessons = trackUnits.flatMap((u) => u.lessons);
  const completedAll = Object.entries(progress.completedLessons).filter(
    ([id]) => !isReviewLessonId(id)
  );

  const trackCompletedEntries = trackLessons
    .map((l) => ({ lesson: l, record: progress.completedLessons[l.id] }))
    .filter((x) => Boolean(x.record));

  const avgAccuracy =
    trackCompletedEntries.length > 0
      ? Math.round(
          trackCompletedEntries.reduce((sum, x) => sum + (x.record?.bestAccuracy ?? 0), 0) /
            trackCompletedEntries.length
        )
      : null;

  const semCompletedCount = semLessons.filter((l) => progress.completedLessons[l.id]).length;
  const semPct = Math.round((semCompletedCount / Math.max(semLessons.length, 1)) * 100);

  // Build lesson lookup for recent activity
  const lessonLookup = new Map<string, { lesson: LessonNode; unitTitle: string; trackLabel: string; semester: 1 | 2 }>();
  CURRICULUM_UNITS.forEach((u) => {
    const tLabel = TRACK_THEMES[u.trackId].label;
    u.lessons.forEach((l) => {
      lessonLookup.set(l.id, { lesson: l, unitTitle: u.title, trackLabel: tLabel, semester: u.semester });
    });
  });

  const recentActivity = completedAll
    .map(([id, record]) => ({ id, record, meta: lessonLookup.get(id) }))
    .filter((item) => Boolean(item.meta))
    .sort((a, b) => new Date(b.record.lastCompletedAt).getTime() - new Date(a.record.lastCompletedAt).getTime())
    .slice(0, 6);

  const buildReportData = (overrideFormat?: ReportCardFormat): ReportCardData => {
    const earnedBadges = BADGE_DEFINITIONS.filter((b) => b.check(progress));
    const todayFormatted = new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());

    return {
      childName: childName || 'Ananda',
      avatarColor,
      photoDataUrl: childPhoto,
      trackLabel: TRACK_THEMES[progress.activeTrack].label,
      dateLabel: todayFormatted,
      xp: progress.xp,
      streak: progress.streak,
      perfectLessons: progress.perfectLessons,
      badgesEarned: earnedBadges.length,
      totalBadges: BADGE_DEFINITIONS.length,
      earnedBadgeList: earnedBadges.map((b) => ({ title: b.title, accentHex: b.accentHex })),
      mathDone: trackCompletedEntries.length,
      mathTotal: trackLessons.length,
      mathAvgAccuracy: avgAccuracy,
      readingDone: phonicsDoneCount,
      readingTotal: allPhonicsLessons.length,
      readingBoardMastered: readingMasteredTotal,
      readingBoardTotal: readingAvailableTotal,
      iqroDone: iqroDoneCount,
      iqroTotal: allIqroLessons.length,
      hijaiyahMastered: ip.masteredLetters.length,
      hijaiyahTotal: HIJAIYAH_LETTERS.length,
      format: overrideFormat ?? reportFormat,
    };
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    setExportMsg('');
    try {
      const saved = await saveChildPhotoFromFile(photoKey, file);
      setChildPhoto(saved);
      setExportMsg('Foto anak tersimpan aman di perangkat ini dan siap tampil di rapor!');
    } catch (err) {
      setExportMsg(err instanceof Error ? err.message : 'Gagal memuat foto.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePhoto = () => {
    playClickSound(progress.soundEnabled);
    removeChildPhoto(photoKey);
    setChildPhoto(null);
    setExportMsg('Foto dihapus. Rapor akan menampilkan inisial nama anak.');
  };

  const handleOpenPreview = async (fmt: ReportCardFormat = reportFormat) => {
    playClickSound(progress.soundEnabled);
    setReportFormat(fmt);
    setExporting(true);
    setExportMsg('');
    try {
      const blob = await generateReportCardBlob(buildReportData(fmt));
      const url = URL.createObjectURL(blob);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } catch {
      setExportMsg('Gagal membuat pratinjau rapor. Silakan coba lagi.');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadReport = async () => {
    playClickSound(progress.soundEnabled);
    setExporting(true);
    setExportMsg('');
    try {
      await downloadReportCard(buildReportData());
      setExportMsg(
        `Gambar rapor (${reportFormat === 'story' ? 'IG Story' : 'Feed IG'}) berhasil diunduh!`
      );
    } catch {
      setExportMsg('Gagal membuat gambar rapor. Silakan coba lagi.');
    } finally {
      setExporting(false);
    }
  };

  const handleShareReport = async () => {
    playClickSound(progress.soundEnabled);
    setExporting(true);
    setExportMsg('');
    try {
      const result = await shareReportCard(buildReportData());
      setExportMsg(
        result === 'shared'
          ? 'Rapor berhasil dibagikan!'
          : 'Browser tidak mendukung share langsung — gambar rapor telah diunduh.'
      );
    } catch {
      // User cancelled share sheet or error
    } finally {
      setExporting(false);
    }
  };

  const activeAvatarMeta = getAvatarColorMeta(avatarColor);
  const mathDonutPct = Math.round((trackCompletedEntries.length / Math.max(trackLessons.length, 1)) * 100);
  const readDonutPct = Math.round((phonicsDoneCount / Math.max(allPhonicsLessons.length, 1)) * 100);
  const iqroDonutPct = Math.round((iqroDoneCount / Math.max(allIqroLessons.length, 1)) * 100);

  return (
    <div className="space-y-6 pb-10">
      {/* Header + Instagrammable Report Card Studio */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Upload foto anak untuk rapor"
                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full ring-4 ring-amber-300/80 overflow-hidden flex items-center justify-center font-display font-bold text-xl cursor-pointer transition-transform hover:scale-105 ${activeAvatarMeta.bg} ${activeAvatarMeta.text}`}
              >
                {childPhoto ? (
                  <img
                    src={childPhoto}
                    alt={childName || 'Foto anak'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  getChildInitials(childName || 'Ananda')
                )}
              </button>
              <button
                type="button"
                disabled={photoBusy}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Ganti foto anak"
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-sky-700 hover:bg-sky-50 cursor-pointer"
              >
                {photoBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </div>

            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-500">
                Panduan Orang Tua · Rapor Instagrammable
              </div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 mt-0.5 truncate">
                {childName ? `Rapor ${childName}` : 'Pantau Perkembangan Anak'}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1 text-xs">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="font-bold text-sky-700 hover:underline cursor-pointer"
                >
                  {childPhoto ? 'Ganti foto anak' : '+ Tambah foto anak'}
                </button>
                {childPhoto && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="inline-flex items-center gap-0.5 font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Hapus
                  </button>
                )}
                <span className="text-slate-400">· Tersimpan aman di perangkat ini</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 shrink-0">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start md:self-end">
              {(
                [
                  { id: 'feed', label: 'Feed IG (4:5)' },
                  { id: 'story', label: 'IG Story (9:16)' },
                ] as { id: ReportCardFormat; label: string }[]
              ).map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => {
                    playClickSound(progress.soundEnabled);
                    setReportFormat(fmt.id);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    reportFormat === fmt.id
                      ? 'bg-white text-sky-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={exporting}
                onClick={() => handleOpenPreview(reportFormat)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-display font-bold text-xs cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5" />
                Pratinjau
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={handleDownloadReport}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-display font-bold text-xs btn-tactile cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                Unduh PNG
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={handleShareReport}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-display font-bold text-xs cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5" />
                Bagikan
              </button>
            </div>
          </div>
        </div>

        {/* 3 Mini Donut Progress Rings inside ParentDashboard */}
        <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100">
          {[
            {
              label: 'Matematika',
              sub: `${trackCompletedEntries.length}/${trackLessons.length}`,
              pct: mathDonutPct,
              color: '#0EA5E9',
              track: '#E0F2FE',
            },
            {
              label: 'Membaca',
              sub: `${phonicsDoneCount}/${allPhonicsLessons.length}`,
              pct: readDonutPct,
              color: '#0D9488',
              track: '#CCFBF1',
            },
            {
              label: 'Iqro 1–6',
              sub: `${iqroDoneCount}/${allIqroLessons.length}`,
              pct: iqroDonutPct,
              color: '#10B981',
              track: '#D1FAE5',
            },
          ].map((ring) => {
            const r = 24;
            const c = 2 * Math.PI * r;
            const offset = c - (c * Math.max(0, Math.min(100, ring.pct))) / 100;
            return (
              <div
                key={ring.label}
                className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-2xl bg-slate-50 border border-slate-200 text-center sm:text-left"
              >
                <svg className="w-14 h-14 shrink-0 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
                  <circle cx="30" cy="30" r={r} fill="none" stroke={ring.track} strokeWidth="7" />
                  <circle
                    cx="30"
                    cy="30"
                    r={r}
                    fill="none"
                    stroke={ring.color}
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={c}
                    strokeDashoffset={offset}
                  />
                </svg>
                <div className="min-w-0">
                  <div className="font-display font-bold text-sm sm:text-base text-slate-900 tabular-nums leading-tight">
                    {ring.pct}%
                  </div>
                  <div className="text-[11px] font-bold text-slate-700 truncate">{ring.label}</div>
                  <div className="text-[10px] font-semibold text-slate-400 tabular-nums">{ring.sub} kartu</div>
                </div>
              </div>
            );
          })}
        </div>

        {exportMsg && (
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
            {exportMsg}
          </div>
        )}

        {/* Child Switcher Bar */}
        {(childrenProfiles.length > 0 || onManageChildren) && (
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 mr-1">Profil anak:</span>
            {childrenProfiles.map((c) => {
              const active = c.id === activeChildId;
              const col = getAvatarColorMeta(c.avatarColor);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectChild?.(c.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border-2 text-xs font-bold cursor-pointer transition-colors ${
                    active
                      ? 'bg-sky-50 border-sky-400 text-sky-900'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-display font-bold ${col.bg} ${col.text}`}
                  >
                    {getChildInitials(c.nickname)}
                  </span>
                  {c.nickname}
                </button>
              );
            })}
            {onManageChildren && (
              <button
                type="button"
                onClick={onManageChildren}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-dashed border-slate-300 hover:border-sky-400 text-xs font-bold text-slate-600 hover:text-sky-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {childrenProfiles.length > 0 ? 'Kelola / Tambah' : 'Tambah Nama Anak'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Overview Row (real tracked metrics only) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500">Pelajaran Selesai</div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-1">
            {completedAll.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            dari {totalCurriculumLessons} pelajaran
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500">Rata-rata Nilai {theme.shortLabel}</div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-1">
            {avgAccuracy !== null ? `${avgAccuracy}%` : '—'}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {avgAccuracy === null
              ? 'Belum ada latihan'
              : avgAccuracy >= 85
              ? 'Sangat baik'
              : avgAccuracy >= 70
              ? 'Cukup baik'
              : 'Perlu pendampingan'}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500">Target Hari Ini</div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-1">
            {progress.dailyXp}/{progress.dailyGoal}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">XP terkumpul</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500">Belajar Beruntun</div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-1">
            {progress.streak} hari
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {progress.perfectLessons} nilai 100%
          </div>
        </div>
      </div>

      {/* Ringkasan Tiap Kelas (Semester 1 & Semester 2 Bars) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <h2 className="font-display font-bold text-lg text-slate-900">
          Progres per Kelas &amp; Semester
        </h2>
        <div className="grid md:grid-cols-3 gap-4">
          {TRACK_LIST.map((track) => {
            const s1 = getUnitsByTrackAndSemester(track.id, 1).flatMap((u) => u.lessons);
            const s2 = getUnitsByTrackAndSemester(track.id, 2).flatMap((u) => u.lessons);
            const s1Done = s1.filter((l) => progress.completedLessons[l.id]).length;
            const s2Done = s2.filter((l) => progress.completedLessons[l.id]).length;
            const selected = track.id === selectedTrack;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => {
                  playClickSound(progress.soundEnabled);
                  setSelectedTrack(track.id);
                }}
                className={`p-4 rounded-2xl border-2 text-left space-y-3 transition-colors cursor-pointer ${
                  selected
                    ? `${track.bgSoft} ${track.borderSoft}`
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className={`font-display font-bold text-base ${selected ? track.textClass : 'text-slate-900'}`}>
                    {track.label}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500">{track.faseLabel}</div>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <div className="flex justify-between font-semibold text-slate-700 mb-1 tabular-nums">
                      <span>Semester 1</span>
                      <span>{s1Done}/{s1.length}</span>
                    </div>
                    <div className="h-2.5 bg-white rounded-full overflow-hidden border border-slate-200">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.round((s1Done / Math.max(s1.length, 1)) * 100)}%`,
                          backgroundColor: track.accentHex,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between font-semibold text-slate-700 mb-1 tabular-nums">
                      <span>Semester 2</span>
                      <span>{s2Done}/{s2.length}</span>
                    </div>
                    <div className="h-2.5 bg-white rounded-full overflow-hidden border border-slate-200">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.round((s2Done / Math.max(s2.length, 1)) * 100)}%`,
                          backgroundColor: track.accentHex,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Progres Belajar Membaca (Di Luar Kelas) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="text-xs font-semibold text-teal-700">
              Di Luar Kelas · Metode Phonics ({PHONICS_STAGES.length} Jilid · {allPhonicsLessons.length} Kartu)
            </div>
            <h2 className="font-display font-bold text-lg text-slate-900">
              Progres Belajar Membaca
            </h2>
            <p className="text-xs text-slate-600 tabular-nums">
              {phonicsDoneCount}/{allPhonicsLessons.length} kartu Phonics · {readingMasteredTotal}/{readingAvailableTotal} papan bebas · {rp.quizzesCompleted} kuis selesai
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              playClickSound(progress.soundEnabled);
              onOpenReading();
            }}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 border-b-4 border-teal-800 text-white font-display font-bold text-xs shrink-0 cursor-pointer btn-tactile whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Buka Panel Membaca
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {PHONICS_STAGES.map((meta) => {
            const lessons = getPhonicsUnitsByStage(meta.stage).flatMap((u) => u.lessons);
            const done = lessons.filter((l) => Boolean(rp.completedLessons?.[l.id])).length;
            const pct = Math.round((done / Math.max(lessons.length, 1)) * 100);
            return (
              <div
                key={meta.stage}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-display font-bold text-slate-800 truncate">
                    {meta.shortLabel}
                  </span>
                  <span className="font-bold text-slate-600 tabular-nums shrink-0">
                    {done}/{lessons.length}
                  </span>
                </div>
                <div className="h-2 bg-white rounded-full overflow-hidden border border-slate-200">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: meta.accentHex }}
                  />
                </div>
                <div className="text-[11px] text-slate-500 leading-snug truncate">
                  {meta.unitRange} · {done === lessons.length ? 'Tuntas' : `${pct}%`}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Progres Belajar Iqro (Iqro 1–6) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="text-xs font-semibold text-emerald-700">
              Di Luar Kelas · Bahasa Arab Al-Qur&apos;an (Iqro 1–6 · {allIqroLessons.length} Kartu)
            </div>
            <h2 className="font-display font-bold text-lg text-slate-900">
              Progres Belajar Iqro
            </h2>
            <p className="text-xs text-slate-600 tabular-nums">
              {iqroDoneCount}/{allIqroLessons.length} kartu Iqro · {ip.masteredLetters.length}/{HIJAIYAH_LETTERS.length} huruf hijaiyah dikuasai
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              playClickSound(progress.soundEnabled);
              onOpenIqro();
            }}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 border-b-4 border-emerald-800 text-white font-display font-bold text-xs shrink-0 cursor-pointer btn-tactile whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Buka Panel Iqro
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {IQRO_VOLUMES.map((meta) => {
            const lessons = getIqroUnitsByVolume(meta.volume).flatMap((u) => u.lessons);
            const done = lessons.filter((l) => Boolean(ip.completedLessons?.[l.id])).length;
            const pct = Math.round((done / Math.max(lessons.length, 1)) * 100);
            return (
              <div
                key={meta.volume}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-display font-bold text-slate-800 truncate">
                    {meta.shortLabel}
                  </span>
                  <span className="font-bold text-slate-600 tabular-nums shrink-0">
                    {done}/{lessons.length}
                  </span>
                </div>
                <div className="h-2 bg-white rounded-full overflow-hidden border border-slate-200">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: meta.accentHex }}
                  />
                </div>
                <div className="text-[11px] text-slate-500 leading-snug truncate">
                  {done === lessons.length ? 'Tuntas' : `${pct}%`}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Detail Capaian Belajar per Unit (Semester 1 / Semester 2) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900">
              Rapor Capaian {theme.label} · Semester {selectedSem}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {semCompletedCount} dari {semLessons.length} pelajaran selesai ({semPct}%)
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {([1, 2] as const).map((sem) => (
              <button
                key={sem}
                type="button"
                onClick={() => {
                  playClickSound(progress.soundEnabled);
                  setSelectedSem(sem);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedSem === sem
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semester {sem}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {trackUnits.map((unit) => {
            const lessonRecords = unit.lessons.map((l) => progress.completedLessons[l.id]).filter(Boolean);
            const doneCount = lessonRecords.length;
            const unitAvg =
              doneCount > 0
                ? Math.round(lessonRecords.reduce((s, r) => s + r.bestAccuracy, 0) / doneCount)
                : null;
            const nextLesson =
              unit.lessons.find((l) => !progress.completedLessons[l.id]) ??
              (!isReviewPassed(progress.completedLessons, unit.id)
                ? buildMathUnitReviewLesson(unit)
                : unit.lessons[0]);
            const unitSeqLock = getUnitSequentialLockReason(
              allTrackUnits,
              unit.id,
              progress.completedLessons
            );
            const reviewDone = isReviewPassed(progress.completedLessons, unit.id);

            let statusLabel = 'Belum dimulai';
            let statusColor = 'text-slate-500';
            let StatusIcon = Clock;

            if (unitSeqLock) {
              statusLabel = 'Terkunci (berurutan)';
              statusColor = 'text-slate-400';
              StatusIcon = Lock;
            } else if (doneCount === unit.lessons.length && reviewDone) {
              statusLabel = 'Sudah tuntas';
              statusColor = 'text-emerald-700';
              StatusIcon = CheckCircle2;
            } else if (doneCount === unit.lessons.length && !reviewDone) {
              statusLabel = 'Perlu Ujian Penyegaran';
              statusColor = 'text-amber-700';
              StatusIcon = AlertCircle;
            } else if (unitAvg !== null && unitAvg < 75) {
              statusLabel = 'Perlu diulang';
              statusColor = 'text-rose-700';
              StatusIcon = AlertCircle;
            } else if (doneCount > 0) {
              statusLabel = 'Sedang dipelajari';
              statusColor = 'text-sky-700';
              StatusIcon = BookOpenCheck;
            }

            return (
              <div key={unit.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <h3 className="font-display font-bold text-base text-slate-900">
                      {unit.title}
                    </h3>
                    <span className={`inline-flex items-center gap-1 text-xs font-bold ${statusColor}`}>
                      <StatusIcon className="w-3.5 h-3.5" />
                      {statusLabel}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed max-w-xl">
                    {unit.capaian}
                  </p>
                  <div className="text-[11px] font-semibold text-slate-500 tabular-nums">
                    {doneCount}/{unit.lessons.length} pelajaran · Nilai rata-rata: {unitAvg !== null ? `${unitAvg}%` : '—'}
                    {reviewDone ? ' · Ujian lulus' : ''}
                  </div>
                </div>
                {unitSeqLock ? (
                  <span className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 text-slate-400 text-xs font-bold shrink-0 whitespace-nowrap">
                    <Lock className="w-3.5 h-3.5" />
                    Terkunci
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound(progress.soundEnabled);
                      onStartLesson(nextLesson);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold shrink-0 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {doneCount === unit.lessons.length && !reviewDone
                      ? 'Ujian Penyegaran'
                      : doneCount === unit.lessons.length
                      ? 'Latihan Ulang'
                      : 'Lanjutkan'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Koleksi Lencana (dipindahkan ke dalam Pantau) */}
      <BadgesView
        embedded
        progress={progress}
        onResetProgress={onResetProgress}
      />

      {/* Riwayat Latihan Terbaru */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <h2 className="font-display font-bold text-lg text-slate-900">
          Riwayat Latihan Terbaru
        </h2>
        {recentActivity.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">
            Belum ada pelajaran yang diselesaikan. Ajak anak mencoba Unit 1 untuk mulai melihat perkembangan di sini.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentActivity.map(({ id, record, meta }) => {
              if (!meta) return null;
              return (
                <div key={id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-slate-900 truncate">
                      {meta.lesson.title}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {meta.trackLabel} · Semester {meta.semester} · {formatDateId(record.lastCompletedAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= record.stars
                              ? 'fill-amber-400 text-amber-500'
                              : 'fill-slate-200 text-slate-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-bold text-slate-700 tabular-nums w-10 text-right">
                      {record.bestAccuracy}%
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playClickSound(progress.soundEnabled);
                        onStartLesson(meta.lesson);
                      }}
                      className="text-xs font-bold text-sky-600 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Ulangi
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Live Report Card Preview Modal */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-[75] bg-slate-900/70 flex items-center justify-center p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 max-w-lg w-full max-h-[92vh] flex flex-col gap-3 animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
                {(
                  [
                    { id: 'feed', label: 'Feed IG (4:5)' },
                    { id: 'story', label: 'IG Story (9:16)' },
                  ] as { id: ReportCardFormat; label: string }[]
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    disabled={exporting}
                    onClick={() => handleOpenPreview(fmt.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      reportFormat === fmt.id ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPreviewUrl(null)}
                aria-label="Tutup pratinjau"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-auto rounded-2xl bg-slate-100 p-2 flex items-center justify-center">
              <img
                src={previewUrl}
                alt={`Pratinjau rapor ${childName || 'anak'}`}
                className="max-h-[64vh] w-auto rounded-xl shadow-md object-contain"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={exporting}
                onClick={handleDownloadReport}
                className="flex-1 py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-display font-bold text-xs flex items-center justify-center gap-1.5 btn-tactile cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Unduh PNG
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={handleShareReport}
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 border-b-4 border-emerald-800 text-white font-display font-bold text-xs flex items-center justify-center gap-1.5 btn-tactile cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                Bagikan ke IG / WA
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
