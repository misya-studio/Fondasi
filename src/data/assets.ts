import { BadgeDefinition, ItemKind, ShapeColor, ShapeKind } from '../types/math';
import { withBase } from '../utils/basePath';

export const APP_IMAGES = {
  taroCheer: withBase('src/assets/images/mascot_panda_cheer_1798363820351.jpg'),
  kokoStar: withBase('src/assets/images/mascot_panda_star_1798363818840.jpg'),
  trackTka: withBase('src/assets/images/track_tka_garden_1798129741985.jpg'),
  trackTkb: withBase('src/assets/images/track_tkb_shapes_1798129739912.jpg'),
  trackSd1: withBase('src/assets/images/track_sd1_explorer_1798129740772.jpg'),
  heroLanding: withBase('src/assets/images/hero_landing_kids_1798179810580.jpg'),
  landingReading: withBase('src/assets/images/landing_reading_preview_1798179809760.jpg'),
  landingIqro: withBase('src/assets/images/landing_iqro_preview_1798179810689.jpg'),
} as const;

export const ITEM_LABELS_ID: Record<ItemKind, string> = {
  apple: 'apel',
  orange: 'jeruk',
  star: 'bintang',
  fish: 'ikan',
  carrot: 'wortel',
  butterfly: 'kupu-kupu',
  balloon: 'balon',
  candy: 'permen',
  pencil: 'pensil',
  cookie: 'kue',
};

export const SHAPE_LABELS_ID: Record<ShapeKind, string> = {
  circle: 'Lingkaran',
  triangle: 'Segitiga',
  square: 'Persegi',
  rectangle: 'Persegi Panjang',
  diamond: 'Belah Ketupat',
  heart: 'Hati',
};

export const COLOR_HEX_MAP: Record<ShapeColor, { fill: string; stroke: string; label: string }> = {
  red: { fill: '#EF4444', stroke: '#B91C1C', label: 'Merah' },
  blue: { fill: '#0EA5E9', stroke: '#0369A1', label: 'Biru' },
  yellow: { fill: '#FACC15', stroke: '#CA8A04', label: 'Kuning' },
  green: { fill: '#22C55E', stroke: '#15803D', label: 'Hijau' },
  orange: { fill: '#F97316', stroke: '#C2410C', label: 'Oranye' },
  purple: { fill: '#A855F7', stroke: '#7E22CE', label: 'Ungu' },
};

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first_step',
    title: 'Langkah Pertama',
    description: 'Selesaikan 1 pelajaran pertama di jalur mana saja.',
    accentHex: '#16A34A',
    icon: 'star',
    check: (p) => Object.keys(p.completedLessons).length >= 1,
  },
  {
    id: 'five_lessons',
    title: 'Petualang Angka',
    description: 'Selesaikan 5 pelajaran matematika.',
    accentHex: '#0284C7',
    icon: 'book',
    check: (p) => Object.keys(p.completedLessons).length >= 5,
  },
  {
    id: 'perfect_score',
    title: 'Bintang Sempurna',
    description: 'Selesaikan 1 pelajaran dengan nilai 100% benar.',
    accentHex: '#EAB308',
    icon: 'award',
    check: (p) => p.perfectLessons >= 1,
  },
  {
    id: 'daily_goal',
    title: 'Rajin Hari Ini',
    description: 'Capai target harian 50 XP dalam sehari.',
    accentHex: '#F97316',
    icon: 'target',
    check: (p) => p.dailyXp >= p.dailyGoal,
  },
  {
    id: 'streak_3',
    title: 'Semangat 3 Hari',
    description: 'Belajar beruntun selama 3 hari.',
    accentHex: '#EA580C',
    icon: 'flame',
    check: (p) => p.streak >= 3,
  },
  {
    id: 'xp_200',
    title: 'Kolektor Bintang',
    description: 'Kumpulkan total 200 XP dari semua pelajaran.',
    accentHex: '#8B5CF6',
    icon: 'trophy',
    check: (p) => p.xp >= 200,
  },
  {
    id: 'tka_master',
    title: 'Jagoan TK A',
    description: 'Selesaikan minimal 6 pelajaran di tingkat TK A.',
    accentHex: '#15803D',
    icon: 'heart',
    check: (p) => Object.keys(p.completedLessons).filter((id) => id.startsWith('tka-')).length >= 6,
  },
  {
    id: 'tkb_master',
    title: 'Jagoan TK B',
    description: 'Selesaikan minimal 6 pelajaran di tingkat TK B.',
    accentHex: '#0284C7',
    icon: 'star',
    check: (p) => Object.keys(p.completedLessons).filter((id) => id.startsWith('tkb-')).length >= 6,
  },
  {
    id: 'sd1_master',
    title: 'Juara Kelas 1',
    description: 'Selesaikan minimal 6 pelajaran di tingkat SD Kelas 1.',
    accentHex: '#C2410C',
    icon: 'crown',
    check: (p) => Object.keys(p.completedLessons).filter((id) => id.startsWith('sd1-')).length >= 6,
  },
  {
    id: 'reading_starter',
    title: 'Bintang Pembaca',
    description: 'Selesaikan 1 pelajaran Phonics atau kuasai 5 huruf/kata membaca.',
    accentHex: '#0D9488',
    icon: 'book',
    check: (p) => {
      const rp = p.readingProgress;
      if (!rp) return false;
      const doneLessons = Object.keys(rp.completedLessons ?? {}).length;
      const total = rp.masteredLetters.length + rp.masteredWords.length + rp.masteredSentences.length;
      return doneLessons >= 1 || total >= 5 || rp.quizzesCompleted >= 1;
    },
  },
  {
    id: 'reading_hero',
    title: 'Suka Membaca',
    description: 'Selesaikan 6 pelajaran Phonics atau kuasai 15 item di panel Membaca.',
    accentHex: '#E11D48',
    icon: 'award',
    check: (p) => {
      const rp = p.readingProgress;
      if (!rp) return false;
      const doneLessons = Object.keys(rp.completedLessons ?? {}).length;
      const total = rp.masteredLetters.length + rp.masteredWords.length + rp.masteredSentences.length;
      return doneLessons >= 6 || total >= 15;
    },
  },
  {
    id: 'reading_graduate',
    title: 'Wisuda Membaca',
    description: 'Lulus Jilid 8 Phonics dengan menyelesaikan kartu Wisuda Membaca Lancar!',
    accentHex: '#0F766E',
    icon: 'crown',
    check: (p) => {
      const done = p.readingProgress?.completedLessons ?? {};
      return Boolean(done['ph-u24-l4']) || Object.keys(done).length >= 72;
    },
  },
  {
    id: 'iqro_starter',
    title: 'Sahabat Hijaiyah',
    description: 'Selesaikan 6 kartu Iqro atau kuasai 10 huruf hijaiyah!',
    accentHex: '#059669',
    icon: 'book',
    check: (p) => {
      const ip = p.iqroProgress;
      if (!ip) return false;
      return Object.keys(ip.completedLessons ?? {}).length >= 6 || ip.masteredLetters.length >= 10;
    },
  },
  {
    id: 'iqro_graduate',
    title: 'Wisuda Iqro 6',
    description: 'Tuntaskan Iqro 6 dengan menyelesaikan kartu Wisuda Iqro 6!',
    accentHex: '#0F766E',
    icon: 'crown',
    check: (p) => {
      const done = p.iqroProgress?.completedLessons ?? {};
      return Boolean(done['iq-6-3-4']) || Object.keys(done).length >= 54;
    },
  },
];
