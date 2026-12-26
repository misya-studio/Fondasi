import { Award, BookOpen, Crown, Flame, Heart, Lock, RotateCcw, Star, Target, Trophy } from 'lucide-react';
import { BADGE_DEFINITIONS } from '../data/assets';
import { BadgeDefinition, UserProgress } from '../types/math';

interface BadgesViewProps {
  progress: UserProgress;
  onResetProgress?: () => void;
  embedded?: boolean;
}

function renderBadgeIcon(icon: BadgeDefinition['icon'], unlocked: boolean) {
  const cls = `w-6 h-6 ${unlocked ? 'text-white' : 'text-slate-400'}`;
  switch (icon) {
    case 'star':
      return <Star className={cls} />;
    case 'flame':
      return <Flame className={cls} />;
    case 'trophy':
      return <Trophy className={cls} />;
    case 'target':
      return <Target className={cls} />;
    case 'book':
      return <BookOpen className={cls} />;
    case 'award':
      return <Award className={cls} />;
    case 'heart':
      return <Heart className={cls} />;
    case 'crown':
      return <Crown className={cls} />;
  }
}

export function BadgesView({ progress, onResetProgress, embedded = false }: BadgesViewProps) {
  const unlockedCount = BADGE_DEFINITIONS.filter((b) => b.check(progress)).length;
  const totalLessonsCompleted = Object.keys(progress.completedLessons).filter(
    (id) => !id.endsWith('-review')
  ).length;
  const rp = progress.readingProgress;
  const phonicsDone = rp
    ? Object.keys(rp.completedLessons ?? {}).filter((id) => !id.endsWith('-review')).length
    : 0;

  if (embedded) {
    return (
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900">
              Koleksi Lencana
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {unlockedCount} dari {BADGE_DEFINITIONS.length} lencana terbuka · {totalLessonsCompleted} matematika · {phonicsDone} phonics
            </p>
          </div>
          {onResetProgress && (
            <button
              type="button"
              onClick={onResetProgress}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Mulai Ulang Progres
            </button>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          {BADGE_DEFINITIONS.map((badge) => {
            const unlocked = badge.check(progress);
            return (
              <div
                key={badge.id}
                className={`rounded-2xl p-4 border flex items-start gap-3.5 ${
                  unlocked
                    ? 'bg-white border-slate-200'
                    : 'bg-slate-50/80 border-slate-200/80'
                }`}
              >
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border-b-4"
                  style={{
                    backgroundColor: unlocked ? badge.accentHex : '#E2E8F0',
                    borderColor: unlocked ? 'rgba(0,0,0,0.2)' : '#CBD5E1',
                  }}
                >
                  {unlocked ? renderBadgeIcon(badge.icon, true) : <Lock className="w-5 h-5 text-slate-400" />}
                </div>
                <div className="min-w-0">
                  <h3 className={`font-display font-bold text-sm leading-tight ${unlocked ? 'text-slate-900' : 'text-slate-500'}`}>
                    {badge.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {badge.description}
                  </p>
                  <div className={`text-[11px] font-bold mt-1.5 ${unlocked ? 'text-emerald-700' : 'text-slate-400'}`}>
                    {unlocked ? 'Sudah Diraih' : 'Belum Terbuka'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-slate-500 tabular-nums">
            {unlockedCount} dari {BADGE_DEFINITIONS.length} lencana terbuka · {totalLessonsCompleted} matematika · {phonicsDone} phonics
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 mt-1">
            Koleksi Lencana
          </h1>
        </div>
        {onResetProgress && (
          <button
            type="button"
            onClick={onResetProgress}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Mulai Ulang Progres
          </button>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {BADGE_DEFINITIONS.map((badge) => {
          const unlocked = badge.check(progress);
          return (
            <div
              key={badge.id}
              className={`rounded-2xl p-5 border flex items-start gap-4 ${
                unlocked
                  ? 'bg-white border-slate-200'
                  : 'bg-slate-50/80 border-slate-200/80'
              }`}
            >
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border-b-4"
                style={{
                  backgroundColor: unlocked ? badge.accentHex : '#E2E8F0',
                  borderColor: unlocked ? 'rgba(0,0,0,0.2)' : '#CBD5E1',
                }}
              >
                {unlocked ? renderBadgeIcon(badge.icon, true) : <Lock className="w-6 h-6 text-slate-400" />}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className={`font-display font-bold text-base ${unlocked ? 'text-slate-900' : 'text-slate-500'}`}>
                    {badge.title}
                  </h2>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {badge.description}
                </p>
                <div className={`text-[11px] font-bold mt-2 ${unlocked ? 'text-emerald-700' : 'text-slate-400'}`}>
                  {unlocked ? 'Sudah Diraih' : 'Belum Terbuka'}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
