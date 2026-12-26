import { Clock, Coins, Hash, Play, Plus, Scale, Shuffle } from 'lucide-react';
import { estimateMathMinutes, QuickPracticeMode, TARGET_MATH_QUESTIONS, TRACK_THEMES } from '../data/curriculum';
import { TrackId } from '../types/math';
import { playClickSound } from '../utils/sound';

interface PracticeHubProps {
  activeTrack: TrackId;
  soundEnabled: boolean;
  onLaunchPractice: (mode: QuickPracticeMode, title: string) => void;
}

const PRACTICE_CARDS: {
  mode: QuickPracticeMode;
  title: string;
  description: string;
  colorClass: string;
  icon: typeof Shuffle;
}[] = [
  {
    mode: 'mixed',
    title: 'Latihan Campuran',
    description: 'Soal acak sesuai tingkat yang sedang dipilih untuk mengasah semua kemampuan.',
    colorClass: 'bg-sky-50 border-sky-200 text-sky-700',
    icon: Shuffle,
  },
  {
    mode: 'counting',
    title: 'Ketuk & Hitung',
    description: 'Hitung buah, bintang, ikan, dan balon lucu sambil mendengarkan suaranya.',
    colorClass: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    icon: Hash,
  },
  {
    mode: 'arithmetic',
    title: 'Tambah & Kurang',
    description: 'Latihan penjumlahan dan pengurangan seru dengan bantuan garis bilangan.',
    colorClass: 'bg-orange-50 border-orange-200 text-orange-700',
    icon: Plus,
  },
  {
    mode: 'compare',
    title: 'Bandingkan Angka',
    description: 'Tentukan mana yang lebih banyak (>), lebih sedikit (<), atau sama banyak (=).',
    colorClass: 'bg-amber-50 border-amber-200 text-amber-700',
    icon: Scale,
  },
  {
    mode: 'clock_money',
    title: 'Jam & Uang Rupiah',
    description: 'Cocok untuk anak SD Kelas 1: membaca jam tepat, setengah jam, dan menghitung koin.',
    colorClass: 'bg-teal-50 border-teal-200 text-teal-700',
    icon: Clock,
  },
];

export function PracticeHub({ activeTrack, soundEnabled, onLaunchPractice }: PracticeHubProps) {
  const theme = TRACK_THEMES[activeTrack];

  return (
    <div className="space-y-6 pb-10">
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="text-xs font-semibold text-slate-500">
          Tingkat aktif · {theme.label} ({theme.ageRange})
        </div>
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 mt-1">
          Latihan Cepat
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-xl">
          Pilih jenis permainan berisi {TARGET_MATH_QUESTIONS[activeTrack]} soal (~{estimateMathMinutes(TARGET_MATH_QUESTIONS[activeTrack], activeTrack)} menit) untuk mengulang materi dan mengumpulkan bintang XP tambahan.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {PRACTICE_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.mode}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${card.colorClass}`}>
                  {card.mode === 'clock_money' ? (
                    <div className="flex items-center -space-x-1">
                      <Clock className="w-5 h-5" />
                      <Coins className="w-4 h-4" />
                    </div>
                  ) : (
                    <Icon className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <h2 className="font-display font-bold text-lg text-slate-900">{card.title}</h2>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">{card.description}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  playClickSound(soundEnabled);
                  onLaunchPractice(card.mode, card.title);
                }}
                className={`w-full py-2.5 px-4 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 btn-tactile cursor-pointer ${theme.buttonClass}`}
              >
                <Play className="w-4 h-4 fill-current" />
                Mainkan (+15 XP)
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
