export type IqroVolume = 1 | 2 | 3 | 4 | 5 | 6;

export type IqroIconName =
  | 'book'
  | 'sparkles'
  | 'volume'
  | 'layers'
  | 'type'
  | 'trophy'
  | 'star';

export interface HijaiyahEntry {
  id: string;
  isolated: string;
  initial: string;
  medial: string;
  final: string;
  name: string;
  fathah: string;
  fathahLatin: string;
  kasrah: string;
  kasrahLatin: string;
  dhammah: string;
  dhammahLatin: string;
  tip: string;
  joinsNext: boolean;
}

export type IqroQuestion =
  | {
      id: string;
      type: 'pick_latin';
      prompt: string;
      arabic: string;
      transliteration: string;
      speakText: string;
      options: { value: string; label: string }[];
      answer: string;
      hint: string;
      explanation: string;
    }
  | {
      id: string;
      type: 'pick_arabic';
      prompt: string;
      latinClue: string;
      speakArabic: string;
      options: { value: string; label: string }[];
      answer: string;
      hint: string;
      explanation: string;
    }
  | {
      id: string;
      type: 'identify_rule';
      prompt: string;
      arabic: string;
      transliteration: string;
      speakArabic: string;
      options: { value: string; label: string }[];
      answer: string;
      hint: string;
      explanation: string;
    }
  | {
      id: string;
      type: 'match_form';
      prompt: string;
      isolatedLetter: string;
      letterName: string;
      positionLabel: 'awal' | 'tengah' | 'akhir';
      speakArabic: string;
      options: { value: string; label: string }[];
      answer: string;
      hint: string;
      explanation: string;
    };

export interface IqroLessonNode {
  id: string;
  unitId: string;
  title: string;
  subtitle: string;
  xpReward: number;
  icon: IqroIconName;
  questions: IqroQuestion[];
}

export interface IqroUnitDefinition {
  id: string;
  volume: IqroVolume;
  order: number;
  title: string;
  focusTag: string;
  capaian: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  lessons: IqroLessonNode[];
}

export interface IqroVolumeMeta {
  volume: IqroVolume;
  label: string;
  shortLabel: string;
  subtitle: string;
  description: string;
  accentHex: string;
}

export const IQRO_VOLUMES: IqroVolumeMeta[] = [
  {
    volume: 1,
    label: 'Iqro 1 · Huruf Hijaiyah (Fathah)',
    shortLabel: 'Iqro 1',
    subtitle: 'أَ – يَ',
    description: 'Mengenal 28 huruf hijaiyah tunggal berharakat fathah (bunyi "a") dengan bacaan pendek dan tegas.',
    accentHex: '#059669',
  },
  {
    volume: 2,
    label: 'Iqro 2 · Huruf Sambung & Mad',
    shortLabel: 'Iqro 2',
    subtitle: 'بَتَ – بَا',
    description: 'Bentuk huruf sambung (awal, tengah, akhir), kata pendek, serta bacaan panjang fathah diikuti alif (2 harakat).',
    accentHex: '#0D9488',
  },
  {
    volume: 3,
    label: 'Iqro 3 · Kasrah & Dhammah',
    shortLabel: 'Iqro 3',
    subtitle: 'إِ أُ · فِيْ نُوْ',
    description: 'Harakat kasrah ("i"), dhammah ("u"), bacaan panjang ya sukun & wawu sukun, serta campuran fathah–kasrah–dhammah.',
    accentHex: '#0284C7',
  },
  {
    volume: 4,
    label: 'Iqro 4 · Tanwin, Sukun & Qalqalah',
    shortLabel: 'Iqro 4',
    subtitle: 'ـًـٍـٌ · ـْ',
    description: 'Bacaan tanwin (an, in, un), huruf bersukun, bacaan lin, serta pantulan huruf qalqalah (ق ط ب ج د).',
    accentHex: '#4F46E5',
  },
  {
    volume: 5,
    label: 'Iqro 5 · Alif Lam, Tasydid & Waqaf',
    shortLabel: 'Iqro 5',
    subtitle: 'الْ · الشّ · ـّ',
    description: 'Alif lam qamariyah & syamsiyah, tasydid/syaddah, bacaan panjang (mad), dan cara berhenti (waqaf).',
    accentHex: '#D97706',
  },
  {
    volume: 6,
    label: 'Iqro 6 · Tajwid Praktis & Wisuda',
    shortLabel: 'Iqro 6',
    subtitle: 'Tajwid & Ayat',
    description: 'Pengenalan ghunnah, idgham, ikhfa, iqlab, serta latihan ayat pendek hingga wisuda Iqro 6.',
    accentHex: '#0F766E',
  },
];

export const HIJAIYAH_LETTERS: HijaiyahEntry[] = [
  { id: 'alif', isolated: 'ا', initial: 'ا', medial: 'ـا', final: 'ـا', name: 'Alif / Hamzah', fathah: 'أَ', fathahLatin: 'a', kasrah: 'إِ', kasrahLatin: 'i', dhammah: 'أُ', dhammahLatin: 'u', tip: 'Keluar ringan dari pangkal tenggorokan, tidak disambung ke kiri.', joinsNext: false },
  { id: 'ba', isolated: 'ب', initial: 'بـ', medial: 'ـبـ', final: 'ـب', name: 'Ba', fathah: 'بَ', fathahLatin: 'ba', kasrah: 'بِ', kasrahLatin: 'bi', dhammah: 'بُ', dhammahLatin: 'bu', tip: 'Satu titik di bawah. Rapatkan kedua bibir lalu buka.', joinsNext: true },
  { id: 'ta', isolated: 'ت', initial: 'تـ', medial: 'ـتـ', final: 'ـت', name: 'Ta', fathah: 'تَ', fathahLatin: 'ta', kasrah: 'تِ', kasrahLatin: 'ti', dhammah: 'تُ', dhammahLatin: 'tu', tip: 'Dua titik di atas. Ujung lidah menyentuh pangkal gigi atas.', joinsNext: true },
  { id: 'tsa', isolated: 'ث', initial: 'ثـ', medial: 'ـثـ', final: 'ـث', name: 'Tsa', fathah: 'ثَ', fathahLatin: 'tsa', kasrah: 'ثِ', kasrahLatin: 'tsi', dhammah: 'ثُ', dhammahLatin: 'tsu', tip: 'Tiga titik di atas. Ujung lidah sedikit keluar di antara gigi.', joinsNext: true },
  { id: 'jim', isolated: 'ج', initial: 'جـ', medial: 'ـجـ', final: 'ـج', name: 'Jim', fathah: 'جَ', fathahLatin: 'ja', kasrah: 'جِ', kasrahLatin: 'ji', dhammah: 'جُ', dhammahLatin: 'ju', tip: 'Satu titik di tengah perut huruf.', joinsNext: true },
  { id: 'ha_h', isolated: 'ح', initial: 'حـ', medial: 'ـحـ', final: 'ـح', name: 'Ha', fathah: 'حَ', fathahLatin: 'ha', kasrah: 'حِ', kasrahLatin: 'hi', dhammah: 'حُ', dhammahLatin: 'hu', tip: 'Tanpa titik. Bersih dari tengah tenggorokan (ha pedas).', joinsNext: true },
  { id: 'kha', isolated: 'خ', initial: 'خـ', medial: 'ـخـ', final: 'ـخ', name: 'Kha', fathah: 'خَ', fathahLatin: 'kho', kasrah: 'خِ', kasrahLatin: 'khi', dhammah: 'خُ', dhammahLatin: 'khu', tip: 'Satu titik di atas. Tenggorokan atas; fathah dibaca tebal "kho".', joinsNext: true },
  { id: 'dal', isolated: 'د', initial: 'د', medial: 'ـد', final: 'ـد', name: 'Dal', fathah: 'دَ', fathahLatin: 'da', kasrah: 'دِ', kasrahLatin: 'di', dhammah: 'دُ', dhammahLatin: 'du', tip: 'Tanpa titik, tidak disambung ke kiri.', joinsNext: false },
  { id: 'dzal', isolated: 'ذ', initial: 'ذ', medial: 'ـذ', final: 'ـذ', name: 'Dzal', fathah: 'ذَ', fathahLatin: 'dza', kasrah: 'ذِ', kasrahLatin: 'dzi', dhammah: 'ذُ', dhammahLatin: 'dzu', tip: 'Satu titik di atas, tidak disambung ke kiri.', joinsNext: false },
  { id: 'ra', isolated: 'ر', initial: 'ر', medial: 'ـر', final: 'ـر', name: 'Ra', fathah: 'رَ', fathahLatin: 'ro', kasrah: 'رِ', kasrahLatin: 'ri', dhammah: 'رُ', dhammahLatin: 'ru', tip: 'Tanpa titik, melengkung ke bawah; fathah dibaca tebal "ro".', joinsNext: false },
  { id: 'zai', isolated: 'ز', initial: 'ز', medial: 'ـز', final: 'ـز', name: 'Zai', fathah: 'زَ', fathahLatin: 'za', kasrah: 'زِ', kasrahLatin: 'zi', dhammah: 'زُ', dhammahLatin: 'zu', tip: 'Satu titik di atas Ra, tidak disambung ke kiri.', joinsNext: false },
  { id: 'sin', isolated: 'س', initial: 'سـ', medial: 'ـسـ', final: 'ـس', name: 'Sin', fathah: 'سَ', fathahLatin: 'sa', kasrah: 'سِ', kasrahLatin: 'si', dhammah: 'سُ', dhammahLatin: 'su', tip: 'Tiga gigi tanpa titik, bunyi "s" berdesis tipis.', joinsNext: true },
  { id: 'syin', isolated: 'ش', initial: 'شـ', medial: 'ـشـ', final: 'ـش', name: 'Syin', fathah: 'شَ', fathahLatin: 'sya', kasrah: 'شِ', kasrahLatin: 'syi', dhammah: 'شُ', dhammahLatin: 'syu', tip: 'Tiga gigi dengan tiga titik di atas, bunyi "sy".', joinsNext: true },
  { id: 'shad', isolated: 'ص', initial: 'صـ', medial: 'ـصـ', final: 'ـص', name: 'Shad', fathah: 'صَ', fathahLatin: 'sho', kasrah: 'صِ', kasrahLatin: 'shi', dhammah: 'صُ', dhammahLatin: 'shu', tip: 'Tanpa titik, diucapkan tebal; fathah dibaca "sho".', joinsNext: true },
  { id: 'dhad', isolated: 'ض', initial: 'ضـ', medial: 'ـضـ', final: 'ـض', name: 'Dhad', fathah: 'ضَ', fathahLatin: 'dho', kasrah: 'ضِ', kasrahLatin: 'dhi', dhammah: 'ضُ', dhammahLatin: 'dhu', tip: 'Satu titik di atas Shad, tebal; fathah dibaca "dho".', joinsNext: true },
  { id: 'tha', isolated: 'ط', initial: 'طـ', medial: 'ـطـ', final: 'ـط', name: 'Tha', fathah: 'طَ', fathahLatin: 'tho', kasrah: 'طِ', kasrahLatin: 'thi', dhammah: 'طُ', dhammahLatin: 'thu', tip: 'Huruf tebal bertiang tegak; fathah dibaca "tho".', joinsNext: true },
  { id: 'zha', isolated: 'ظ', initial: 'ظـ', medial: 'ـظـ', final: 'ـظ', name: 'Zha', fathah: 'ظَ', fathahLatin: 'zho', kasrah: 'ظِ', kasrahLatin: 'zhi', dhammah: 'ظُ', dhammahLatin: 'zhu', tip: 'Seperti Tha dengan satu titik di atas; fathah dibaca "zho".', joinsNext: true },
  { id: 'ain', isolated: 'ع', initial: 'عـ', medial: 'ـعـ', final: 'ـع', name: 'Ain', fathah: 'عَ', fathahLatin: '\'a', kasrah: 'عِ', kasrahLatin: '\'i', dhammah: 'عُ', dhammahLatin: '\'u', tip: 'Tanpa titik, keluar jelas dari tengah tenggorokan.', joinsNext: true },
  { id: 'ghain', isolated: 'غ', initial: 'غـ', medial: 'ـغـ', final: 'ـغ', name: 'Ghain', fathah: 'غَ', fathahLatin: 'gho', kasrah: 'غِ', kasrahLatin: 'ghi', dhammah: 'غُ', dhammahLatin: 'ghu', tip: 'Satu titik di atas Ain, seperti berkumur ringan; fathah "gho".', joinsNext: true },
  { id: 'fa', isolated: 'ف', initial: 'فـ', medial: 'ـفـ', final: 'ـف', name: 'Fa', fathah: 'فَ', fathahLatin: 'fa', kasrah: 'فِ', kasrahLatin: 'fi', dhammah: 'فُ', dhammahLatin: 'fu', tip: 'Satu titik di atas. Gigi atas menyentuh bibir bawah bagian dalam.', joinsNext: true },
  { id: 'qaf', isolated: 'ق', initial: 'قـ', medial: 'ـقـ', final: 'ـق', name: 'Qaf', fathah: 'قَ', fathahLatin: 'qo', kasrah: 'قِ', kasrahLatin: 'qi', dhammah: 'قُ', dhammahLatin: 'qu', tip: 'Dua titik di atas, pangkal lidah; fathah dibaca tebal "qo".', joinsNext: true },
  { id: 'kaf', isolated: 'ك', initial: 'كـ', medial: 'ـكـ', final: 'ـك', name: 'Kaf', fathah: 'كَ', fathahLatin: 'ka', kasrah: 'كِ', kasrahLatin: 'ki', dhammah: 'كُ', dhammahLatin: 'ku', tip: 'Bunyi "k" ringan dan bersih, berbeda dari Qaf (qo).', joinsNext: true },
  { id: 'lam', isolated: 'ل', initial: 'لـ', medial: 'ـلـ', final: 'ـل', name: 'Lam', fathah: 'لَ', fathahLatin: 'la', kasrah: 'لِ', kasrahLatin: 'li', dhammah: 'لُ', dhammahLatin: 'lu', tip: 'Tangkai tinggi, menyambung ke kanan dan kiri.', joinsNext: true },
  { id: 'mim', isolated: 'م', initial: 'مـ', medial: 'ـمـ', final: 'ـم', name: 'Mim', fathah: 'مَ', fathahLatin: 'ma', kasrah: 'مِ', kasrahLatin: 'mi', dhammah: 'مُ', dhammahLatin: 'mu', tip: 'Keluar dengan merapatkan kedua bibir dengan lembut.', joinsNext: true },
  { id: 'nun', isolated: 'ن', initial: 'نـ', medial: 'ـنـ', final: 'ـن', name: 'Nun', fathah: 'نَ', fathahLatin: 'na', kasrah: 'نِ', kasrahLatin: 'ni', dhammah: 'نُ', dhammahLatin: 'nu', tip: 'Satu titik di atas mangkuk, ujung lidah ke langit-langit.', joinsNext: true },
  { id: 'wawu', isolated: 'و', initial: 'و', medial: 'ـو', final: 'ـو', name: 'Wawu', fathah: 'وَ', fathahLatin: 'wa', kasrah: 'وِ', kasrahLatin: 'wi', dhammah: 'وُ', dhammahLatin: 'wu', tip: 'Bulatkan bibir, tidak disambung ke kiri.', joinsNext: false },
  { id: 'ha', isolated: 'ه', initial: 'هـ', medial: 'ـهـ', final: 'ـه', name: 'Ha Besar', fathah: 'هَ', fathahLatin: 'ha', kasrah: 'هِ', kasrahLatin: 'hi', dhammah: 'هُ', dhammahLatin: 'hu', tip: 'Keluar dari dada/pangkal tenggorokan (ha lembut).', joinsNext: true },
  { id: 'ya', isolated: 'ي', initial: 'يـ', medial: 'ـيـ', final: 'ـي', name: 'Ya', fathah: 'يَ', fathahLatin: 'ya', kasrah: 'يِ', kasrahLatin: 'yi', dhammah: 'يُ', dhammahLatin: 'yu', tip: 'Dua titik di bawah, diucapkan ringan.', joinsNext: true },
];

// Concise Iqro question builder helpers

export function iLatin(
  id: string,
  arabic: string,
  answer: string,
  distractors: [string, string],
  prompt = 'Bagaimana cara membaca huruf / kata Arab ini?',
  hint?: string,
  explanation?: string
): IqroQuestion {
  return {
    id,
    type: 'pick_latin',
    prompt,
    arabic,
    transliteration: answer,
    speakText: arabic,
    options: [answer, distractors[0], distractors[1]].map((o) => ({ value: o, label: o })),
    answer,
    hint: hint ?? `Perhatikan titik dan harakat pada "${arabic}".`,
    explanation: explanation ?? `${arabic} dibaca "${answer}".`,
  };
}

export function iArabic(
  id: string,
  latinClue: string,
  answer: string,
  distractors: [string, string],
  prompt = 'Pilih tulisan Arab yang tepat!',
  hint?: string,
  explanation?: string
): IqroQuestion {
  return {
    id,
    type: 'pick_arabic',
    prompt,
    latinClue,
    speakArabic: answer,
    options: [answer, distractors[0], distractors[1]].map((o) => ({ value: o, label: o })),
    answer,
    hint: hint ?? `Cari huruf atau kata yang dibaca "${latinClue}".`,
    explanation: explanation ?? `Bacaan "${latinClue}" ditulis ${answer}.`,
  };
}

export function iRule(
  id: string,
  arabic: string,
  transliteration: string,
  answer: string,
  distractors: [string, string],
  prompt = 'Tanda baca atau hukum bacaan apa yang tampak di sini?',
  hint?: string,
  explanation?: string
): IqroQuestion {
  return {
    id,
    type: 'identify_rule',
    prompt,
    arabic,
    transliteration,
    speakArabic: arabic,
    options: [answer, distractors[0], distractors[1]].map((o) => ({ value: o, label: o })),
    answer,
    hint: hint ?? `Amati tanda harakat atau huruf pada ${arabic}.`,
    explanation: explanation ?? `${arabic} (${transliteration}) menggunakan ${answer}.`,
  };
}

export function iForm(
  id: string,
  isolatedLetter: string,
  letterName: string,
  positionLabel: 'awal' | 'tengah' | 'akhir',
  answer: string,
  distractors: [string, string],
  hint?: string,
  explanation?: string
): IqroQuestion {
  return {
    id,
    type: 'match_form',
    prompt: `Mana bentuk sambung huruf "${letterName}" di posisi ${positionLabel}?`,
    isolatedLetter,
    letterName,
    positionLabel,
    speakArabic: isolatedLetter,
    options: [answer, distractors[0], distractors[1]].map((o) => ({ value: o, label: o })),
    answer,
    hint: hint ?? `Perhatikan letak titik dan garis sambung pada huruf ${letterName}.`,
    explanation: explanation ?? `Di posisi ${positionLabel}, huruf ${letterName} (${isolatedLetter}) ditulis ${answer}.`,
  };
}
