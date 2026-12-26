export type ReadingMode = 'letters' | 'syllables' | 'words' | 'sentences' | 'quiz';

export interface LetterEntry {
  letter: string;
  isVowel: boolean;
  exampleWord: string;
  syllables: string[];
  meaningHint: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
}

export interface SyllableRow {
  consonant: string;
  label: string;
  syllables: string[];
  sampleWords: { word: string; syllables: string[] }[];
}

export interface ReadingWordEntry {
  id: string;
  word: string;
  syllables: string[];
  category: 'dasar' | 'lanjut';
  hint: string;
  syllableCount: number;
}

export interface ReadingSentenceEntry {
  id: string;
  text: string;
  syllableText: string;
  words: string[];
  tip: string;
  level: 1 | 2;
}

export interface ReadingQuizQuestion {
  id: string;
  prompt: string;
  speakText: string;
  displayMode: 'missing_syllable' | 'match_word' | 'initial_letter';
  displayParts?: string[];
  hint: string;
  explanation: string;
  options: { value: string; label: string }[];
  answer: string;
}

const VOWELS = new Set(['A', 'I', 'U', 'E', 'O']);

const LETTER_PALETTES = [
  { bg: 'bg-teal-50', border: 'border-teal-300', text: 'text-teal-700' },
  { bg: 'bg-rose-50', border: 'border-rose-300', text: 'text-rose-700' },
  { bg: 'bg-amber-50', border: 'border-amber-300', text: 'text-amber-700' },
  { bg: 'bg-sky-50', border: 'border-sky-300', text: 'text-sky-700' },
  { bg: 'bg-emerald-50', border: 'border-emerald-300', text: 'text-emerald-700' },
  { bg: 'bg-orange-50', border: 'border-orange-300', text: 'text-orange-700' },
];

const RAW_LETTERS: Array<[string, string, string[], string]> = [
  ['A', 'Apel', ['a', 'pel'], 'Buah segar berwarna merah atau hijau'],
  ['B', 'Buku', ['bu', 'ku'], 'Benda berisi cerita dan gambar'],
  ['C', 'Cangkir', ['cang', 'kir'], 'Wadah kecil untuk minum teh atau susu'],
  ['D', 'Daun', ['da', 'un'], 'Bagian hijau yang tumbuh di pohon'],
  ['E', 'Eskrim', ['es', 'krim'], 'Makanan dingin dan manis'],
  ['F', 'Foto', ['fo', 'to'], 'Gambar kenangan bersama keluarga'],
  ['G', 'Gigi', ['gi', 'gi'], 'Bagian putih di mulut untuk mengunyah'],
  ['H', 'Hati', ['ha', 'ti'], 'Bentuk simbol kasih sayang'],
  ['I', 'Ikan', ['i', 'kan'], 'Hewan yang berenang di air'],
  ['J', 'Jeruk', ['je', 'ruk'], 'Buah bulat berwarna oranye'],
  ['K', 'Kuda', ['ku', 'da'], 'Hewan berkaki empat yang lari cepat'],
  ['L', 'Lampu', ['lam', 'pu'], 'Benda yang menerangi ruangan'],
  ['M', 'Mata', ['ma', 'ta'], 'Indra untuk melihat warna dan benda'],
  ['N', 'Nasi', ['na', 'si'], 'Makanan pokok yang dimakan setiap hari'],
  ['O', 'Obat', ['o', 'bat'], 'Membantu badan cepat sehat kembali'],
  ['P', 'Palu', ['pa', 'lu'], 'Alat untuk mengetuk paku'],
  ['Q', 'Quran', ['qu', 'ran'], 'Kitab suci yang dibaca setiap hari'],
  ['R', 'Roti', ['ro', 'ti'], 'Makanan lembut untuk sarapan pagi'],
  ['S', 'Sapi', ['sa', 'pi'], 'Hewan yang menghasilkan susu segar'],
  ['T', 'Topi', ['to', 'pi'], 'Pelindung kepala dari panas matahari'],
  ['U', 'Ular', ['u', 'lar'], 'Hewan panjang yang bergerak melata'],
  ['V', 'Vas', ['vas'], 'Wadah cantik untuk menaruh bunga'],
  ['W', 'Wortel', ['wor', 'tel'], 'Sayuran oranye kesukaan kelinci'],
  ['X', 'Xilofon', ['xi', 'lo', 'fon'], 'Alat musik bilah yang dipukul merdu'],
  ['Y', 'Yoyo', ['yo', 'yo'], 'Mainan bulat yang naik turun di tali'],
  ['Z', 'Zebra', ['ze', 'bra'], 'Hewan berbulu belang hitam dan putih'],
];

export const ALPHABET_ENTRIES: LetterEntry[] = RAW_LETTERS.map(
  ([letter, exampleWord, syllables, meaningHint], idx) => {
    const pal = LETTER_PALETTES[idx % LETTER_PALETTES.length];
    return {
      letter,
      isVowel: VOWELS.has(letter),
      exampleWord,
      syllables,
      meaningHint,
      accentBg: pal.bg,
      accentBorder: pal.border,
      accentText: pal.text,
    };
  }
);

export const SYLLABLE_ROWS: SyllableRow[] = [
  {
    consonant: 'b',
    label: 'B',
    syllables: ['ba', 'bi', 'bu', 'be', 'bo'],
    sampleWords: [
      { word: 'baju', syllables: ['ba', 'ju'] },
      { word: 'biru', syllables: ['bi', 'ru'] },
      { word: 'buku', syllables: ['bu', 'ku'] },
      { word: 'bola', syllables: ['bo', 'la'] },
    ],
  },
  {
    consonant: 'c',
    label: 'C',
    syllables: ['ca', 'ci', 'cu', 'ce', 'co'],
    sampleWords: [
      { word: 'cabe', syllables: ['ca', 'be'] },
      { word: 'cici', syllables: ['ci', 'ci'] },
      { word: 'cuci', syllables: ['cu', 'ci'] },
      { word: 'coba', syllables: ['co', 'ba'] },
    ],
  },
  {
    consonant: 'd',
    label: 'D',
    syllables: ['da', 'di', 'du', 'de', 'do'],
    sampleWords: [
      { word: 'dadu', syllables: ['da', 'du'] },
      { word: 'diri', syllables: ['di', 'ri'] },
      { word: 'duri', syllables: ['du', 'ri'] },
      { word: 'desa', syllables: ['de', 'sa'] },
    ],
  },
  {
    consonant: 'g',
    label: 'G',
    syllables: ['ga', 'gi', 'gu', 'ge', 'go'],
    sampleWords: [
      { word: 'gaya', syllables: ['ga', 'ya'] },
      { word: 'gigi', syllables: ['gi', 'gi'] },
      { word: 'gula', syllables: ['gu', 'la'] },
      { word: 'guru', syllables: ['gu', 'ru'] },
    ],
  },
  {
    consonant: 'j',
    label: 'J',
    syllables: ['ja', 'ji', 'ju', 'je', 'jo'],
    sampleWords: [
      { word: 'jari', syllables: ['ja', 'ri'] },
      { word: 'juta', syllables: ['ju', 'ta'] },
      { word: 'juga', syllables: ['ju', 'ga'] },
      { word: 'jala', syllables: ['ja', 'la'] },
    ],
  },
  {
    consonant: 'k',
    label: 'K',
    syllables: ['ka', 'ki', 'ku', 'ke', 'ko'],
    sampleWords: [
      { word: 'kaki', syllables: ['ka', 'ki'] },
      { word: 'kuda', syllables: ['ku', 'da'] },
      { word: 'kue', syllables: ['ku', 'e'] },
      { word: 'kota', syllables: ['ko', 'ta'] },
    ],
  },
  {
    consonant: 'l',
    label: 'L',
    syllables: ['la', 'li', 'lu', 'le', 'lo'],
    sampleWords: [
      { word: 'lari', syllables: ['la', 'ri'] },
      { word: 'lima', syllables: ['li', 'ma'] },
      { word: 'lupa', syllables: ['lu', 'pa'] },
      { word: 'lala', syllables: ['la', 'la'] },
    ],
  },
  {
    consonant: 'm',
    label: 'M',
    syllables: ['ma', 'mi', 'mu', 'me', 'mo'],
    sampleWords: [
      { word: 'mata', syllables: ['ma', 'ta'] },
      { word: 'mama', syllables: ['ma', 'ma'] },
      { word: 'meja', syllables: ['me', 'ja'] },
      { word: 'muda', syllables: ['mu', 'da'] },
    ],
  },
  {
    consonant: 'n',
    label: 'N',
    syllables: ['na', 'ni', 'nu', 'ne', 'no'],
    sampleWords: [
      { word: 'nasi', syllables: ['na', 'si'] },
      { word: 'nama', syllables: ['na', 'ma'] },
      { word: 'nani', syllables: ['na', 'ni'] },
      { word: 'nota', syllables: ['no', 'ta'] },
    ],
  },
  {
    consonant: 'p',
    label: 'P',
    syllables: ['pa', 'pi', 'pu', 'pe', 'po'],
    sampleWords: [
      { word: 'papa', syllables: ['pa', 'pa'] },
      { word: 'pipi', syllables: ['pi', 'pi'] },
      { word: 'palu', syllables: ['pa', 'lu'] },
      { word: 'pola', syllables: ['po', 'la'] },
    ],
  },
  {
    consonant: 'r',
    label: 'R',
    syllables: ['ra', 'ri', 'ru', 're', 'ro'],
    sampleWords: [
      { word: 'roti', syllables: ['ro', 'ti'] },
      { word: 'roda', syllables: ['ro', 'da'] },
      { word: 'raja', syllables: ['ra', 'ja'] },
      { word: 'rasa', syllables: ['ra', 'sa'] },
    ],
  },
  {
    consonant: 's',
    label: 'S',
    syllables: ['sa', 'si', 'su', 'se', 'so'],
    sampleWords: [
      { word: 'sapi', syllables: ['sa', 'pi'] },
      { word: 'susu', syllables: ['su', 'su'] },
      { word: 'satu', syllables: ['sa', 'tu'] },
      { word: 'sore', syllables: ['so', 're'] },
    ],
  },
  {
    consonant: 't',
    label: 'T',
    syllables: ['ta', 'ti', 'tu', 'te', 'to'],
    sampleWords: [
      { word: 'topi', syllables: ['to', 'pi'] },
      { word: 'tiga', syllables: ['ti', 'ga'] },
      { word: 'tali', syllables: ['ta', 'li'] },
      { word: 'toko', syllables: ['to', 'ko'] },
    ],
  },
];

export const READING_WORDS: ReadingWordEntry[] = [
  // Kata Dasar (2 suku kata terbuka KV-KV)
  { id: 'w-baju', word: 'baju', syllables: ['ba', 'ju'], category: 'dasar', hint: 'Pakaian yang dipakai di badan', syllableCount: 2 },
  { id: 'w-buku', word: 'buku', syllables: ['bu', 'ku'], category: 'dasar', hint: 'Benda untuk dibaca dan ditulis', syllableCount: 2 },
  { id: 'w-bola', word: 'bola', syllables: ['bo', 'la'], category: 'dasar', hint: 'Mainan bulat untuk ditendang', syllableCount: 2 },
  { id: 'w-mata', word: 'mata', syllables: ['ma', 'ta'], category: 'dasar', hint: 'Bagian wajah untuk melihat', syllableCount: 2 },
  { id: 'w-kaki', word: 'kaki', syllables: ['ka', 'ki'], category: 'dasar', hint: 'Digunakan untuk berjalan dan berlari', syllableCount: 2 },
  { id: 'w-gigi', word: 'gigi', syllables: ['gi', 'gi'], category: 'dasar', hint: 'Rajin disikat pagi dan malam', syllableCount: 2 },
  { id: 'w-roti', word: 'roti', syllables: ['ro', 'ti'], category: 'dasar', hint: 'Sarapan enak dengan selai', syllableCount: 2 },
  { id: 'w-susu', word: 'susu', syllables: ['su', 'su'], category: 'dasar', hint: 'Minuman sehat berwarna putih', syllableCount: 2 },
  { id: 'w-sapi', word: 'sapi', syllables: ['sa', 'pi'], category: 'dasar', hint: 'Hewan ternak penghasil susu', syllableCount: 2 },
  { id: 'w-kuda', word: 'kuda', syllables: ['ku', 'da'], category: 'dasar', hint: 'Hewan gagah yang berlari kencang', syllableCount: 2 },
  { id: 'w-meja', word: 'meja', syllables: ['me', 'ja'], category: 'dasar', hint: 'Tempat menaruh buku saat belajar', syllableCount: 2 },
  { id: 'w-topi', word: 'topi', syllables: ['to', 'pi'], category: 'dasar', hint: 'Dipakai di kepala saat panas', syllableCount: 2 },
  { id: 'w-pipi', word: 'pipi', syllables: ['pi', 'pi'], category: 'dasar', hint: 'Bagian wajah yang lembut', syllableCount: 2 },
  { id: 'w-nasi', word: 'nasi', syllables: ['na', 'si'], category: 'dasar', hint: 'Dimakan bersama lauk di piring', syllableCount: 2 },
  { id: 'w-jari', word: 'jari', syllables: ['ja', 'ri'], category: 'dasar', hint: 'Ada sepuluh di kedua tangan kita', syllableCount: 2 },
  { id: 'w-roda', word: 'roda', syllables: ['ro', 'da'], category: 'dasar', hint: 'Bagian bulat yang membuat sepeda jalan', syllableCount: 2 },

  // Kata Lanjut (3 suku kata & bunyi tertutup / ng)
  { id: 'w-apel', word: 'apel', syllables: ['a', 'pel'], category: 'lanjut', hint: 'Buah segar merah atau hijau', syllableCount: 2 },
  { id: 'w-jeruk', word: 'jeruk', syllables: ['je', 'ruk'], category: 'lanjut', hint: 'Buah manis berwarna oranye', syllableCount: 2 },
  { id: 'w-balon', word: 'balon', syllables: ['ba', 'lon'], category: 'lanjut', hint: 'Mainan ringan yang bisa terbang', syllableCount: 2 },
  { id: 'w-pisang', word: 'pisang', syllables: ['pi', 'sang'], category: 'lanjut', hint: 'Buah kuning kesukaan monyet', syllableCount: 2 },
  { id: 'w-bunga', word: 'bunga', syllables: ['bu', 'nga'], category: 'lanjut', hint: 'Tumbuhan indah yang harum di taman', syllableCount: 2 },
  { id: 'w-telur', word: 'telur', syllables: ['te', 'lur'], category: 'lanjut', hint: 'Berbentuk lonjong untuk lauk sarapan', syllableCount: 2 },
  { id: 'w-bintang', word: 'bintang', syllables: ['bin', 'tang'], category: 'lanjut', hint: 'Berkelip indah di langit malam', syllableCount: 2 },
  { id: 'w-wortel', word: 'wortel', syllables: ['wor', 'tel'], category: 'lanjut', hint: 'Sayur oranye yang baik untuk mata', syllableCount: 2 },
  { id: 'w-sepeda', word: 'sepeda', syllables: ['se', 'pe', 'da'], category: 'lanjut', hint: 'Kendaraan roda dua yang dikayuh', syllableCount: 3 },
  { id: 'w-kelinci', word: 'kelinci', syllables: ['ke', 'lin', 'ci'], category: 'lanjut', hint: 'Hewan lucu bertelinga panjang', syllableCount: 3 },
  { id: 'w-pelangi', word: 'pelangi', syllables: ['pe', 'la', 'ngi'], category: 'lanjut', hint: 'Lengkungan warna-warni setelah hujan', syllableCount: 3 },
  { id: 'w-kamera', word: 'kamera', syllables: ['ka', 'me', 'ra'], category: 'lanjut', hint: 'Alat untuk mengambil foto', syllableCount: 3 },
];

export const READING_SENTENCES: ReadingSentenceEntry[] = [
  {
    id: 's-1',
    text: 'Ini buku baru Budi.',
    syllableText: 'I-ni bu-ku ba-ru Bu-di.',
    words: ['Ini', 'buku', 'baru', 'Budi.'],
    tip: 'Baca perlahan tiap suku kata, lalu ulangi lebih lancar.',
    level: 1,
  },
  {
    id: 's-2',
    text: 'Ibu beli roti dan susu.',
    syllableText: 'I-bu be-li ro-ti dan su-su.',
    words: ['Ibu', 'beli', 'roti', 'dan', 'susu.'],
    tip: 'Ketuk kata satu per satu untuk mendengar bunyinya.',
    level: 1,
  },
  {
    id: 's-3',
    text: 'Bola Dina berwarna biru.',
    syllableText: 'Bo-la Di-na ber-war-na bi-ru.',
    words: ['Bola', 'Dina', 'berwarna', 'biru.'],
    tip: 'Perhatikan akhiran "ber-war-na" agar diucapkan jelas.',
    level: 1,
  },
  {
    id: 's-4',
    text: 'Sapi makan rumput di desa.',
    syllableText: 'Sa-pi ma-kan rum-put di de-sa.',
    words: ['Sapi', 'makan', 'rumput', 'di', 'desa.'],
    tip: 'Ucapkan bunyi akhir "kan" dan "put" dengan mantap.',
    level: 1,
  },
  {
    id: 's-5',
    text: 'Adik rajin sikat gigi pagi hari.',
    syllableText: 'A-dik ra-jin si-kat gi-gi pa-gi ha-ri.',
    words: ['Adik', 'rajin', 'sikat', 'gigi', 'pagi', 'hari.'],
    tip: 'Berhenti sebentar saat melihat tanda titik di akhir.',
    level: 2,
  },
  {
    id: 's-6',
    text: 'Raka naik sepeda ke taman bunga.',
    syllableText: 'Ra-ka naik se-pe-da ke ta-man bu-nga.',
    words: ['Raka', 'naik', 'sepeda', 'ke', 'taman', 'bunga.'],
    tip: 'Latih gabungan bunyi "nga" pada kata bu-nga.',
    level: 2,
  },
  {
    id: 's-7',
    text: 'Kelinci putih suka makan wortel segar.',
    syllableText: 'Ke-lin-ci pu-tih su-ka ma-kan wor-tel se-gar.',
    words: ['Kelinci', 'putih', 'suka', 'makan', 'wortel', 'segar.'],
    tip: 'Ulangi dua kali agar membaca semakin cepat dan tepat.',
    level: 2,
  },
  {
    id: 's-8',
    text: 'Pelangi muncul indah setelah hujan reda.',
    syllableText: 'Pe-la-ngi mun-cul in-dah se-te-lah hu-jan re-da.',
    words: ['Pelangi', 'muncul', 'indah', 'setelah', 'hujan', 'reda.'],
    tip: 'Bacalah dengan suara riang seperti bercerita kepada teman!',
    level: 2,
  },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateReadingQuiz(count = 8): ReadingQuizQuestion[] {
  const poolWords = shuffle(READING_WORDS.filter((w) => w.syllables.length === 2));
  const poolLetters = shuffle(ALPHABET_ENTRIES.filter((l) => !['Q', 'X'].includes(l.letter)));
  const allSyllables = ['ba', 'bi', 'bu', 'ju', 'ku', 'la', 'ta', 'ki', 'gi', 'ti', 'su', 'pi', 'da', 'ja', 'ri'];

  const questions: ReadingQuizQuestion[] = [];

  for (let i = 0; i < count; i++) {
    const id = `rq-${Date.now()}-${i}`;
    if (i % 3 === 0) {
      const target = poolWords[i % poolWords.length];
      const missingIdx = target.syllables.length - 1;
      const missingSyl = target.syllables[missingIdx];
      const distractors = shuffle(allSyllables.filter((s) => s !== missingSyl)).slice(0, 2);
      const options = shuffle([missingSyl, ...distractors]).map((s) => ({
        value: s,
        label: s,
      }));
      questions.push({
        id,
        displayMode: 'missing_syllable',
        displayParts: [target.syllables[0], '?'],
        prompt: `Lengkapi suku kata agar menjadi kata "${target.word}"!`,
        speakText: `Lengkapi kata ${target.word}. ${target.syllables[0]}, apa ya?`,
        hint: target.hint,
        explanation: `${target.syllables[0]} + ${missingSyl} dibaca "${target.word}"!`,
        options,
        answer: missingSyl,
      });
    } else if (i % 3 === 1) {
      const target = poolWords[(i + 2) % poolWords.length];
      const otherWords = shuffle(READING_WORDS.filter((w) => w.id !== target.id && w.syllableCount === 2)).slice(0, 2);
      const options = shuffle([target, ...otherWords]).map((w) => ({
        value: w.word,
        label: w.word,
      }));
      questions.push({
        id,
        displayMode: 'match_word',
        prompt: 'Dengarkan kata yang diucapkan, lalu pilih tulisan yang benar!',
        speakText: target.word,
        hint: target.hint,
        explanation: `Kata yang diucapkan adalah "${target.word}" (${target.syllables.join('-')}).`,
        options,
        answer: target.word,
      });
    } else {
      const target = poolLetters[i % poolLetters.length];
      const distractors = shuffle(ALPHABET_ENTRIES.filter((l) => l.letter !== target.letter)).slice(0, 2);
      const options = shuffle([target, ...distractors]).map((l) => ({
        value: l.letter,
        label: `${l.letter}${l.letter.toLowerCase()}`,
      }));
      questions.push({
        id,
        displayMode: 'initial_letter',
        displayParts: [target.exampleWord],
        prompt: `Kata "${target.exampleWord}" diawali huruf apa?`,
        speakText: `Kata ${target.exampleWord} diawali huruf apa?`,
        hint: `Lihat huruf paling depan pada kata ${target.exampleWord}.`,
        explanation: `"${target.exampleWord}" diawali huruf ${target.letter}.`,
        options,
        answer: target.letter,
      });
    }
  }

  return questions;
}
