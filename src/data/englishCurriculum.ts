export type EnglishCategoryId =
  | 'greetings'
  | 'numbers_colors'
  | 'animals_fruits'
  | 'family_body'
  | 'objects_sentences';

export interface EnglishVocabItem {
  id: string;
  word: string;
  phonetic: string;
  meaning: string;
  exampleEn: string;
  exampleId: string;
  category: EnglishCategoryId;
  colorTag?: string;
}

export type EnglishQuizKind = 'listen_to_id' | 'id_to_en' | 'context_to_en';

export interface EnglishQuizItem {
  id: string;
  kind: EnglishQuizKind;
  prompt: string;
  speakText?: string;
  subHint?: string;
  options: string[];
  answer: string;
  explainId: string;
}

export interface EnglishLessonNode {
  id: string;
  unitId: string;
  title: string;
  subtitle: string;
  xpReward: number;
  cards: EnglishVocabItem[];
  quiz: EnglishQuizItem[];
  isReview?: boolean;
}

export interface EnglishUnit {
  id: string;
  title: string;
  subtitle: string;
  accentHex: string;
  bannerBg: string;
  bannerBorder: string;
  textAccent: string;
  lessons: EnglishLessonNode[];
}

export interface EnglishCompletion {
  stars: 1 | 2 | 3;
  bestAccuracy: number;
  completedCount: number;
  lastCompletedAt: string;
}

export interface EnglishProgress {
  xp: number;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  masteredWords: string[];
  quizzesCompleted: number;
  completedLessons: Record<string, EnglishCompletion>;
}

export const ENGLISH_REVIEW_PASS_ACCURACY = 70;
export const ENGLISH_STORAGE_KEY = 'rintiklab_english_progress_v1';

export const DEFAULT_ENGLISH_PROGRESS: EnglishProgress = {
  xp: 0,
  soundEnabled: true,
  voiceEnabled: true,
  masteredWords: [],
  quizzesCompleted: 0,
  completedLessons: {},
};

export const ENGLISH_CATEGORIES: { id: 'all' | EnglishCategoryId; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'greetings', label: 'Salam' },
  { id: 'numbers_colors', label: 'Angka & Warna' },
  { id: 'animals_fruits', label: 'Hewan & Buah' },
  { id: 'family_body', label: 'Keluarga & Tubuh' },
  { id: 'objects_sentences', label: 'Benda & Kalimat' },
];

export const ENGLISH_VOCABULARY: EnglishVocabItem[] = [
  // Unit 1: Greetings & Magic Words
  {
    id: 'en-hello',
    word: 'Hello',
    phonetic: 'He-lo',
    meaning: 'Halo',
    exampleEn: 'Hello, my friend!',
    exampleId: 'Halo, temanku!',
    category: 'greetings',
  },
  {
    id: 'en-good-morning',
    word: 'Good morning',
    phonetic: 'Gud mor-ning',
    meaning: 'Selamat pagi',
    exampleEn: 'Good morning, Mom!',
    exampleId: 'Selamat pagi, Ibu!',
    category: 'greetings',
  },
  {
    id: 'en-good-afternoon',
    word: 'Good afternoon',
    phonetic: 'Gud af-ter-nun',
    meaning: 'Selamat siang / sore',
    exampleEn: 'Good afternoon, teacher.',
    exampleId: 'Selamat siang, guru.',
    category: 'greetings',
  },
  {
    id: 'en-good-night',
    word: 'Good night',
    phonetic: 'Gud nait',
    meaning: 'Selamat malam / tidur',
    exampleEn: 'Good night, sweet dreams.',
    exampleId: 'Selamat tidur, mimpi indah.',
    category: 'greetings',
  },
  {
    id: 'en-thank-you',
    word: 'Thank you',
    phonetic: 'Teng-kyu',
    meaning: 'Terima kasih',
    exampleEn: 'Thank you for helping me.',
    exampleId: 'Terima kasih sudah membantuku.',
    category: 'greetings',
  },
  {
    id: 'en-please',
    word: 'Please',
    phonetic: 'Plis',
    meaning: 'Tolong / silakan',
    exampleEn: 'Water, please.',
    exampleId: 'Tolong ambilkan air.',
    category: 'greetings',
  },
  {
    id: 'en-sorry',
    word: 'Sorry',
    phonetic: 'So-ri',
    meaning: 'Maaf',
    exampleEn: 'I am sorry.',
    exampleId: 'Saya minta maaf.',
    category: 'greetings',
  },
  {
    id: 'en-goodbye',
    word: 'Goodbye',
    phonetic: 'Gud-bai',
    meaning: 'Sampai jumpa / dadah',
    exampleEn: 'Goodbye, see you tomorrow!',
    exampleId: 'Sampai jumpa besok!',
    category: 'greetings',
  },

  // Unit 2: Numbers & Colors
  {
    id: 'en-one',
    word: 'One',
    phonetic: 'Wan',
    meaning: 'Satu (1)',
    exampleEn: 'I have one ball.',
    exampleId: 'Saya punya satu bola.',
    category: 'numbers_colors',
  },
  {
    id: 'en-two',
    word: 'Two',
    phonetic: 'Tu',
    meaning: 'Dua (2)',
    exampleEn: 'I see two cats.',
    exampleId: 'Saya melihat dua kucing.',
    category: 'numbers_colors',
  },
  {
    id: 'en-three',
    word: 'Three',
    phonetic: 'Tri',
    meaning: 'Tiga (3)',
    exampleEn: 'Three red apples.',
    exampleId: 'Tiga apel merah.',
    category: 'numbers_colors',
  },
  {
    id: 'en-four',
    word: 'Four',
    phonetic: 'For',
    meaning: 'Empat (4)',
    exampleEn: 'Four little ducks.',
    exampleId: 'Empat bebek kecil.',
    category: 'numbers_colors',
  },
  {
    id: 'en-five',
    word: 'Five',
    phonetic: 'Faif',
    meaning: 'Lima (5)',
    exampleEn: 'Five bright stars.',
    exampleId: 'Lima bintang terang.',
    category: 'numbers_colors',
  },
  {
    id: 'en-red',
    word: 'Red',
    phonetic: 'Red',
    meaning: 'Merah',
    exampleEn: 'The apple is red.',
    exampleId: 'Apel itu berwarna merah.',
    category: 'numbers_colors',
    colorTag: '#EF4444',
  },
  {
    id: 'en-blue',
    word: 'Blue',
    phonetic: 'Blu',
    meaning: 'Biru',
    exampleEn: 'The sky is blue.',
    exampleId: 'Langit berwarna biru.',
    category: 'numbers_colors',
    colorTag: '#0284C7',
  },
  {
    id: 'en-green',
    word: 'Green',
    phonetic: 'Grin',
    meaning: 'Hijau',
    exampleEn: 'The leaf is green.',
    exampleId: 'Daun itu berwarna hijau.',
    category: 'numbers_colors',
    colorTag: '#16A34A',
  },
  {
    id: 'en-yellow',
    word: 'Yellow',
    phonetic: 'Ye-lo',
    meaning: 'Kuning',
    exampleEn: 'The sun is yellow.',
    exampleId: 'Matahari berwarna kuning.',
    category: 'numbers_colors',
    colorTag: '#EAB308',
  },
  {
    id: 'en-purple',
    word: 'Purple',
    phonetic: 'Per-pel',
    meaning: 'Ungu',
    exampleEn: 'I like the purple bag.',
    exampleId: 'Saya suka tas warna ungu.',
    category: 'numbers_colors',
    colorTag: '#7C3AED',
  },

  // Unit 3: Animals & Fruits
  {
    id: 'en-cat',
    word: 'Cat',
    phonetic: 'Ket',
    meaning: 'Kucing',
    exampleEn: 'The cat sleeps on the chair.',
    exampleId: 'Kucing itu tidur di kursi.',
    category: 'animals_fruits',
  },
  {
    id: 'en-dog',
    word: 'Dog',
    phonetic: 'Dog',
    meaning: 'Anjing',
    exampleEn: 'The dog runs fast.',
    exampleId: 'Anjing itu berlari cepat.',
    category: 'animals_fruits',
  },
  {
    id: 'en-bird',
    word: 'Bird',
    phonetic: 'Berd',
    meaning: 'Burung',
    exampleEn: 'A bird can fly high.',
    exampleId: 'Seekor burung bisa terbang tinggi.',
    category: 'animals_fruits',
  },
  {
    id: 'en-fish',
    word: 'Fish',
    phonetic: 'Fis',
    meaning: 'Ikan',
    exampleEn: 'The fish swims in the water.',
    exampleId: 'Ikan berenang di dalam air.',
    category: 'animals_fruits',
  },
  {
    id: 'en-rabbit',
    word: 'Rabbit',
    phonetic: 'Re-bit',
    meaning: 'Kelinci',
    exampleEn: 'The rabbit has long ears.',
    exampleId: 'Kelinci punya telinga panjang.',
    category: 'animals_fruits',
  },
  {
    id: 'en-apple',
    word: 'Apple',
    phonetic: 'E-pel',
    meaning: 'Apel',
    exampleEn: 'I eat an apple.',
    exampleId: 'Saya makan sebuah apel.',
    category: 'animals_fruits',
  },
  {
    id: 'en-banana',
    word: 'Banana',
    phonetic: 'Ba-na-na',
    meaning: 'Pisang',
    exampleEn: 'This banana is sweet.',
    exampleId: 'Pisang ini manis.',
    category: 'animals_fruits',
  },
  {
    id: 'en-orange',
    word: 'Orange',
    phonetic: 'O-renj',
    meaning: 'Jeruk',
    exampleEn: 'I drink orange juice.',
    exampleId: 'Saya minum jus jeruk.',
    category: 'animals_fruits',
  },
  {
    id: 'en-mango',
    word: 'Mango',
    phonetic: 'Meng-go',
    meaning: 'Mangga',
    exampleEn: 'Mango is my favorite fruit.',
    exampleId: 'Mangga adalah buah kesukaanku.',
    category: 'animals_fruits',
  },
  {
    id: 'en-watermelon',
    word: 'Watermelon',
    phonetic: 'Wo-ter-me-len',
    meaning: 'Semangka',
    exampleEn: 'Watermelon is fresh.',
    exampleId: 'Semangka terasa segar.',
    category: 'animals_fruits',
  },

  // Unit 4: Family & Body Parts
  {
    id: 'en-mother',
    word: 'Mother',
    phonetic: 'Ma-der',
    meaning: 'Ibu',
    exampleEn: 'I love my mother.',
    exampleId: 'Saya sayang ibu saya.',
    category: 'family_body',
  },
  {
    id: 'en-father',
    word: 'Father',
    phonetic: 'Fa-der',
    meaning: 'Ayah',
    exampleEn: 'My father reads a book.',
    exampleId: 'Ayah saya membaca buku.',
    category: 'family_body',
  },
  {
    id: 'en-brother',
    word: 'Brother',
    phonetic: 'Bra-der',
    meaning: 'Kakak / Adik laki-laki',
    exampleEn: 'My brother plays football.',
    exampleId: 'Saudara laki-lakiku bermain bola.',
    category: 'family_body',
  },
  {
    id: 'en-sister',
    word: 'Sister',
    phonetic: 'Sis-ter',
    meaning: 'Kakak / Adik perempuan',
    exampleEn: 'My sister likes drawing.',
    exampleId: 'Saudara perempuanku suka menggambar.',
    category: 'family_body',
  },
  {
    id: 'en-baby',
    word: 'Baby',
    phonetic: 'Bei-bi',
    meaning: 'Bayi',
    exampleEn: 'The baby is smiling.',
    exampleId: 'Bayi itu sedang tersenyum.',
    category: 'family_body',
  },
  {
    id: 'en-eyes',
    word: 'Eyes',
    phonetic: 'Ais',
    meaning: 'Mata',
    exampleEn: 'Close your eyes.',
    exampleId: 'Pejamkan matamu.',
    category: 'family_body',
  },
  {
    id: 'en-nose',
    word: 'Nose',
    phonetic: 'Nos',
    meaning: 'Hidung',
    exampleEn: 'Touch your nose.',
    exampleId: 'Sentuh hidungmu.',
    category: 'family_body',
  },
  {
    id: 'en-ears',
    word: 'Ears',
    phonetic: 'Irs',
    meaning: 'Telinga',
    exampleEn: 'We listen with our ears.',
    exampleId: 'Kita mendengar dengan telinga.',
    category: 'family_body',
  },
  {
    id: 'en-hands',
    word: 'Hands',
    phonetic: 'Hends',
    meaning: 'Tangan',
    exampleEn: 'Wash your hands.',
    exampleId: 'Cuci tanganmu.',
    category: 'family_body',
  },
  {
    id: 'en-feet',
    word: 'Feet',
    phonetic: 'Fit',
    meaning: 'Kaki',
    exampleEn: 'Jump with two feet.',
    exampleId: 'Lompat dengan dua kaki.',
    category: 'family_body',
  },

  // Unit 5: Daily Objects & Short Sentences
  {
    id: 'en-book',
    word: 'Book',
    phonetic: 'Buk',
    meaning: 'Buku',
    exampleEn: 'Open your book.',
    exampleId: 'Buka bukumu.',
    category: 'objects_sentences',
  },
  {
    id: 'en-pencil',
    word: 'Pencil',
    phonetic: 'Pen-sil',
    meaning: 'Pensil',
    exampleEn: 'This is a yellow pencil.',
    exampleId: 'Ini adalah pensil kuning.',
    category: 'objects_sentences',
  },
  {
    id: 'en-chair',
    word: 'Chair',
    phonetic: 'Cer',
    meaning: 'Kursi',
    exampleEn: 'Sit on the chair.',
    exampleId: 'Duduklah di atas kursi.',
    category: 'objects_sentences',
  },
  {
    id: 'en-water',
    word: 'Water',
    phonetic: 'Wo-ter',
    meaning: 'Air minum',
    exampleEn: 'Drink more water.',
    exampleId: 'Minum lebih banyak air.',
    category: 'objects_sentences',
  },
  {
    id: 'en-bag',
    word: 'Bag',
    phonetic: 'Beg',
    meaning: 'Tas',
    exampleEn: 'Put the book in your bag.',
    exampleId: 'Masukkan buku ke tasmu.',
    category: 'objects_sentences',
  },
  {
    id: 'en-like-apples',
    word: 'I like apples',
    phonetic: 'Ai laik e-pels',
    meaning: 'Saya suka apel',
    exampleEn: 'I like apples and bananas.',
    exampleId: 'Saya suka apel dan pisang.',
    category: 'objects_sentences',
  },
  {
    id: 'en-this-book',
    word: 'This is my book',
    phonetic: 'Dis is mai buk',
    meaning: 'Ini buku saya',
    exampleEn: 'This is my book, thank you.',
    exampleId: 'Ini buku saya, terima kasih.',
    category: 'objects_sentences',
  },
  {
    id: 'en-lets-play',
    word: 'Let us play',
    phonetic: 'Let as plei',
    meaning: 'Ayo kita bermain',
    exampleEn: 'Let us play in the garden.',
    exampleId: 'Ayo bermain di taman.',
    category: 'objects_sentences',
  },
];

function getVocabByIds(ids: string[]): EnglishVocabItem[] {
  return ids
    .map((id) => ENGLISH_VOCABULARY.find((item) => item.id === id))
    .filter((item): item is EnglishVocabItem => Boolean(item));
}

export const ENGLISH_UNITS: EnglishUnit[] = [
  {
    id: 'en-unit-1',
    title: 'Unit 1 · Salam & Kata Ajaib',
    subtitle: 'Belajar menyapa, berterima kasih, meminta tolong, dan berpamitan.',
    accentHex: '#4F46E5',
    bannerBg: 'bg-indigo-600',
    bannerBorder: 'border-indigo-800',
    textAccent: 'text-indigo-700',
    lessons: [
      {
        id: 'en-u1-l1',
        unitId: 'en-unit-1',
        title: 'Sapaan Harian',
        subtitle: 'Hello, Good morning, Good afternoon, Good night',
        xpReward: 20,
        cards: getVocabByIds(['en-hello', 'en-good-morning', 'en-good-afternoon', 'en-good-night']),
        quiz: [
          {
            id: 'en-u1-l1-q1',
            kind: 'listen_to_id',
            prompt: 'Dengarkan kata ini, apa artinya?',
            speakText: 'Good morning',
            subHint: 'Good morning',
            options: ['Selamat pagi', 'Selamat malam', 'Terima kasih', 'Sampai jumpa'],
            answer: 'Selamat pagi',
            explainId: 'Good morning berarti Selamat pagi.',
          },
          {
            id: 'en-u1-l1-q2',
            kind: 'id_to_en',
            prompt: 'Bagaimana cara bilang "Halo"?',
            options: ['Hello', 'Sorry', 'Please', 'Goodbye'],
            answer: 'Hello',
            explainId: 'Halo dalam bahasa Inggris adalah Hello.',
          },
          {
            id: 'en-u1-l1-q3',
            kind: 'context_to_en',
            prompt: 'Saat hendak tidur malam, kita mengucapkan...',
            options: ['Good night', 'Good morning', 'Hello', 'Thank you'],
            answer: 'Good night',
            explainId: 'Sebelum tidur malam, ucapkan Good night.',
          },
          {
            id: 'en-u1-l1-q4',
            kind: 'listen_to_id',
            prompt: 'Dengarkan sapaan ini, apa artinya?',
            speakText: 'Good afternoon',
            subHint: 'Good afternoon',
            options: ['Selamat siang / sore', 'Selamat pagi', 'Selamat tidur', 'Maaf'],
            answer: 'Selamat siang / sore',
            explainId: 'Good afternoon digunakan saat siang atau sore hari.',
          },
        ],
      },
      {
        id: 'en-u1-l2',
        unitId: 'en-unit-1',
        title: 'Kata Sopan',
        subtitle: 'Thank you, Please, Sorry, Goodbye',
        xpReward: 20,
        cards: getVocabByIds(['en-thank-you', 'en-please', 'en-sorry', 'en-goodbye']),
        quiz: [
          {
            id: 'en-u1-l2-q1',
            kind: 'listen_to_id',
            prompt: 'Apa arti ungkapan yang kamu dengar?',
            speakText: 'Thank you',
            subHint: 'Thank you',
            options: ['Terima kasih', 'Tolong', 'Maaf', 'Halo'],
            answer: 'Terima kasih',
            explainId: 'Thank you artinya Terima kasih.',
          },
          {
            id: 'en-u1-l2-q2',
            kind: 'context_to_en',
            prompt: 'Jika tidak sengaja menjatuhkan pensil teman, kita bilang...',
            options: ['Sorry', 'Hello', 'Good morning', 'Thank you'],
            answer: 'Sorry',
            explainId: 'Untuk meminta maaf, katakan Sorry.',
          },
          {
            id: 'en-u1-l2-q3',
            kind: 'id_to_en',
            prompt: 'Pilih bahasa Inggris untuk "Tolong / silakan":',
            options: ['Please', 'Goodbye', 'Sorry', 'Hello'],
            answer: 'Please',
            explainId: 'Kata sopan saat meminta bantuan adalah Please.',
          },
          {
            id: 'en-u1-l2-q4',
            kind: 'listen_to_id',
            prompt: 'Dengarkan kata ini, artinya adalah...',
            speakText: 'Goodbye',
            subHint: 'Goodbye',
            options: ['Sampai jumpa / dadah', 'Selamat pagi', 'Terima kasih', 'Tolong'],
            answer: 'Sampai jumpa / dadah',
            explainId: 'Goodbye diucapkan saat berpamitan.',
          },
        ],
      },
    ],
  },
  {
    id: 'en-unit-2',
    title: 'Unit 2 · Angka & Warna',
    subtitle: 'Menghitung satu sampai lima serta mengenal warna dasar.',
    accentHex: '#0284C7',
    bannerBg: 'bg-sky-600',
    bannerBorder: 'border-sky-800',
    textAccent: 'text-sky-700',
    lessons: [
      {
        id: 'en-u2-l1',
        unitId: 'en-unit-2',
        title: 'Angka 1 sampai 5',
        subtitle: 'One, Two, Three, Four, Five',
        xpReward: 20,
        cards: getVocabByIds(['en-one', 'en-two', 'en-three', 'en-four', 'en-five']),
        quiz: [
          {
            id: 'en-u2-l1-q1',
            kind: 'listen_to_id',
            prompt: 'Angka berapa yang disebutkan?',
            speakText: 'Three',
            subHint: 'Three',
            options: ['Tiga (3)', 'Satu (1)', 'Empat (4)', 'Lima (5)'],
            answer: 'Tiga (3)',
            explainId: 'Three adalah angka 3.',
          },
          {
            id: 'en-u2-l1-q2',
            kind: 'id_to_en',
            prompt: 'Bahasa Inggris dari angka 5 adalah...',
            options: ['Five', 'Four', 'Two', 'One'],
            answer: 'Five',
            explainId: 'Angka 5 dalam bahasa Inggris adalah Five.',
          },
          {
            id: 'en-u2-l1-q3',
            kind: 'listen_to_id',
            prompt: 'Dengarkan angka ini:',
            speakText: 'Two',
            subHint: 'Two',
            options: ['Dua (2)', 'Tiga (3)', 'Empat (4)', 'Satu (1)'],
            answer: 'Dua (2)',
            explainId: 'Two dibaca "tu" dan berarti dua.',
          },
          {
            id: 'en-u2-l1-q4',
            kind: 'id_to_en',
            prompt: 'Pilih kata untuk angka 4:',
            options: ['Four', 'Five', 'One', 'Three'],
            answer: 'Four',
            explainId: 'Four adalah angka 4.',
          },
        ],
      },
      {
        id: 'en-u2-l2',
        unitId: 'en-unit-2',
        title: 'Warna-Warni',
        subtitle: 'Red, Blue, Green, Yellow, Purple',
        xpReward: 20,
        cards: getVocabByIds(['en-red', 'en-blue', 'en-green', 'en-yellow', 'en-purple']),
        quiz: [
          {
            id: 'en-u2-l2-q1',
            kind: 'listen_to_id',
            prompt: 'Warna apa yang kamu dengar?',
            speakText: 'Blue',
            subHint: 'Blue',
            options: ['Biru', 'Merah', 'Kuning', 'Hijau'],
            answer: 'Biru',
            explainId: 'Blue berarti Biru, seperti warna langit cerah.',
          },
          {
            id: 'en-u2-l2-q2',
            kind: 'id_to_en',
            prompt: 'Warna daun biasanya hijau. Bahasa Inggrisnya...',
            options: ['Green', 'Red', 'Yellow', 'Purple'],
            answer: 'Green',
            explainId: 'Green artinya Hijau.',
          },
          {
            id: 'en-u2-l2-q3',
            kind: 'context_to_en',
            prompt: 'Warna matahari cerah adalah kuning, yaitu...',
            options: ['Yellow', 'Blue', 'Purple', 'Green'],
            answer: 'Yellow',
            explainId: 'Yellow berarti Kuning.',
          },
          {
            id: 'en-u2-l2-q4',
            kind: 'listen_to_id',
            prompt: 'Apa arti warna ini?',
            speakText: 'Purple',
            subHint: 'Purple',
            options: ['Ungu', 'Merah', 'Biru', 'Kuning'],
            answer: 'Ungu',
            explainId: 'Purple berarti Ungu.',
          },
        ],
      },
    ],
  },
  {
    id: 'en-unit-3',
    title: 'Unit 3 · Hewan & Buah',
    subtitle: 'Nama hewan di sekitar kita dan buah-buahan segar.',
    accentHex: '#0D9488',
    bannerBg: 'bg-teal-600',
    bannerBorder: 'border-teal-800',
    textAccent: 'text-teal-700',
    lessons: [
      {
        id: 'en-u3-l1',
        unitId: 'en-unit-3',
        title: 'Hewan Lucu',
        subtitle: 'Cat, Dog, Bird, Fish, Rabbit',
        xpReward: 25,
        cards: getVocabByIds(['en-cat', 'en-dog', 'en-bird', 'en-fish', 'en-rabbit']),
        quiz: [
          {
            id: 'en-u3-l1-q1',
            kind: 'listen_to_id',
            prompt: 'Hewan apa ini?',
            speakText: 'Rabbit',
            subHint: 'Rabbit',
            options: ['Kelinci', 'Kucing', 'Ikan', 'Burung'],
            answer: 'Kelinci',
            explainId: 'Rabbit artinya Kelinci.',
          },
          {
            id: 'en-u3-l1-q2',
            kind: 'context_to_en',
            prompt: 'Hewan yang berenang di dalam air adalah...',
            options: ['Fish', 'Bird', 'Cat', 'Dog'],
            answer: 'Fish',
            explainId: 'Fish berarti Ikan.',
          },
          {
            id: 'en-u3-l1-q3',
            kind: 'id_to_en',
            prompt: 'Pilih bahasa Inggris untuk "Kucing":',
            options: ['Cat', 'Dog', 'Rabbit', 'Fish'],
            answer: 'Cat',
            explainId: 'Cat berarti Kucing.',
          },
          {
            id: 'en-u3-l1-q4',
            kind: 'context_to_en',
            prompt: 'Hewan yang bisa terbang tinggi adalah...',
            options: ['Bird', 'Fish', 'Cat', 'Rabbit'],
            answer: 'Bird',
            explainId: 'Bird artinya Burung.',
          },
        ],
      },
      {
        id: 'en-u3-l2',
        unitId: 'en-unit-3',
        title: 'Buah-Buahan Segar',
        subtitle: 'Apple, Banana, Orange, Mango, Watermelon',
        xpReward: 25,
        cards: getVocabByIds(['en-apple', 'en-banana', 'en-orange', 'en-mango', 'en-watermelon']),
        quiz: [
          {
            id: 'en-u3-l2-q1',
            kind: 'listen_to_id',
            prompt: 'Buah apa yang disebutkan?',
            speakText: 'Banana',
            subHint: 'Banana',
            options: ['Pisang', 'Apel', 'Jeruk', 'Mangga'],
            answer: 'Pisang',
            explainId: 'Banana artinya Pisang.',
          },
          {
            id: 'en-u3-l2-q2',
            kind: 'id_to_en',
            prompt: 'Bahasa Inggris dari "Semangka" adalah...',
            options: ['Watermelon', 'Mango', 'Apple', 'Orange'],
            answer: 'Watermelon',
            explainId: 'Watermelon berarti Semangka.',
          },
          {
            id: 'en-u3-l2-q3',
            kind: 'listen_to_id',
            prompt: 'Dengarkan nama buah ini:',
            speakText: 'Mango',
            subHint: 'Mango',
            options: ['Mangga', 'Pisang', 'Apel', 'Semangka'],
            answer: 'Mangga',
            explainId: 'Mango berarti Mangga.',
          },
          {
            id: 'en-u3-l2-q4',
            kind: 'id_to_en',
            prompt: 'Pilih bahasa Inggris untuk "Jeruk":',
            options: ['Orange', 'Apple', 'Banana', 'Mango'],
            answer: 'Orange',
            explainId: 'Orange berarti Jeruk.',
          },
        ],
      },
    ],
  },
  {
    id: 'en-unit-4',
    title: 'Unit 4 · Keluarga & Anggota Tubuh',
    subtitle: 'Menyebut anggota keluarga dan bagian tubuh kita.',
    accentHex: '#D97706',
    bannerBg: 'bg-amber-600',
    bannerBorder: 'border-amber-800',
    textAccent: 'text-amber-700',
    lessons: [
      {
        id: 'en-u4-l1',
        unitId: 'en-unit-4',
        title: 'Keluargaku',
        subtitle: 'Mother, Father, Brother, Sister, Baby',
        xpReward: 25,
        cards: getVocabByIds(['en-mother', 'en-father', 'en-brother', 'en-sister', 'en-baby']),
        quiz: [
          {
            id: 'en-u4-l1-q1',
            kind: 'listen_to_id',
            prompt: 'Siapa anggota keluarga ini?',
            speakText: 'Mother',
            subHint: 'Mother',
            options: ['Ibu', 'Ayah', 'Bayi', 'Adik laki-laki'],
            answer: 'Ibu',
            explainId: 'Mother artinya Ibu.',
          },
          {
            id: 'en-u4-l1-q2',
            kind: 'id_to_en',
            prompt: 'Bahasa Inggris dari "Ayah" adalah...',
            options: ['Father', 'Brother', 'Sister', 'Baby'],
            answer: 'Father',
            explainId: 'Father berarti Ayah.',
          },
          {
            id: 'en-u4-l1-q3',
            kind: 'listen_to_id',
            prompt: 'Dengarkan kata ini:',
            speakText: 'Sister',
            subHint: 'Sister',
            options: ['Kakak / Adik perempuan', 'Ayah', 'Ibu', 'Bayi'],
            answer: 'Kakak / Adik perempuan',
            explainId: 'Sister artinya saudara perempuan.',
          },
          {
            id: 'en-u4-l1-q4',
            kind: 'id_to_en',
            prompt: 'Pilih bahasa Inggris untuk "Bayi":',
            options: ['Baby', 'Mother', 'Father', 'Brother'],
            answer: 'Baby',
            explainId: 'Baby berarti Bayi.',
          },
        ],
      },
      {
        id: 'en-u4-l2',
        unitId: 'en-unit-4',
        title: 'Anggota Tubuh',
        subtitle: 'Eyes, Nose, Ears, Hands, Feet',
        xpReward: 25,
        cards: getVocabByIds(['en-eyes', 'en-nose', 'en-ears', 'en-hands', 'en-feet']),
        quiz: [
          {
            id: 'en-u4-l2-q1',
            kind: 'context_to_en',
            prompt: 'Kita melihat warna dengan...',
            options: ['Eyes', 'Ears', 'Nose', 'Feet'],
            answer: 'Eyes',
            explainId: 'Eyes berarti Mata.',
          },
          {
            id: 'en-u4-l2-q2',
            kind: 'listen_to_id',
            prompt: 'Anggota tubuh apa ini?',
            speakText: 'Hands',
            subHint: 'Hands',
            options: ['Tangan', 'Kaki', 'Hidung', 'Telinga'],
            answer: 'Tangan',
            explainId: 'Hands artinya Tangan.',
          },
          {
            id: 'en-u4-l2-q3',
            kind: 'context_to_en',
            prompt: 'Sebelum makan, kita mencuci...',
            options: ['Hands', 'Nose', 'Ears', 'Feet'],
            answer: 'Hands',
            explainId: 'Wash your hands artinya cuci tanganmu.',
          },
          {
            id: 'en-u4-l2-q4',
            kind: 'id_to_en',
            prompt: 'Pilih bahasa Inggris untuk "Hidung":',
            options: ['Nose', 'Eyes', 'Ears', 'Feet'],
            answer: 'Nose',
            explainId: 'Nose artinya Hidung.',
          },
        ],
      },
    ],
  },
  {
    id: 'en-unit-5',
    title: 'Unit 5 · Benda & Kalimat Pendek',
    subtitle: 'Mengenal benda di kelas dan mulai berbicara dalam kalimat sederhana.',
    accentHex: '#2563EB',
    bannerBg: 'bg-blue-600',
    bannerBorder: 'border-blue-800',
    textAccent: 'text-blue-700',
    lessons: [
      {
        id: 'en-u5-l1',
        unitId: 'en-unit-5',
        title: 'Benda Sekitar',
        subtitle: 'Book, Pencil, Chair, Water, Bag',
        xpReward: 30,
        cards: getVocabByIds(['en-book', 'en-pencil', 'en-chair', 'en-water', 'en-bag']),
        quiz: [
          {
            id: 'en-u5-l1-q1',
            kind: 'listen_to_id',
            prompt: 'Dengarkan benda ini:',
            speakText: 'Pencil',
            subHint: 'Pencil',
            options: ['Pensil', 'Buku', 'Tas', 'Kursi'],
            answer: 'Pensil',
            explainId: 'Pencil artinya Pensil.',
          },
          {
            id: 'en-u5-l1-q2',
            kind: 'context_to_en',
            prompt: 'Kalau haus, kita minum...',
            options: ['Water', 'Book', 'Chair', 'Pencil'],
            answer: 'Water',
            explainId: 'Water berarti Air.',
          },
          {
            id: 'en-u5-l1-q3',
            kind: 'id_to_en',
            prompt: 'Bahasa Inggris dari "Kursi" adalah...',
            options: ['Chair', 'Bag', 'Book', 'Water'],
            answer: 'Chair',
            explainId: 'Chair berarti Kursi.',
          },
          {
            id: 'en-u5-l1-q4',
            kind: 'id_to_en',
            prompt: 'Tempat menyimpan buku sekolah disebut...',
            options: ['Bag', 'Chair', 'Water', 'Pencil'],
            answer: 'Bag',
            explainId: 'Bag berarti Tas.',
          },
        ],
      },
      {
        id: 'en-u5-l2',
        unitId: 'en-unit-5',
        title: 'Kalimat Pertamaku',
        subtitle: 'I like apples, This is my book, Let us play',
        xpReward: 30,
        cards: getVocabByIds(['en-like-apples', 'en-this-book', 'en-lets-play']),
        quiz: [
          {
            id: 'en-u5-l2-q1',
            kind: 'listen_to_id',
            prompt: 'Apa arti kalimat ini?',
            speakText: 'I like apples',
            subHint: 'I like apples',
            options: ['Saya suka apel', 'Ini buku saya', 'Ayo kita bermain', 'Selamat pagi'],
            answer: 'Saya suka apel',
            explainId: 'I like apples berarti Saya suka apel.',
          },
          {
            id: 'en-u5-l2-q2',
            kind: 'id_to_en',
            prompt: 'Bagaimana cara bilang "Ayo kita bermain"?',
            options: ['Let us play', 'I like apples', 'This is my book', 'Thank you'],
            answer: 'Let us play',
            explainId: 'Let us play artinya Ayo kita bermain.',
          },
          {
            id: 'en-u5-l2-q3',
            kind: 'context_to_en',
            prompt: 'Saat menunjukkan bukumu kepada teman, katakan...',
            options: ['This is my book', 'Let us play', 'Good night', 'I am sorry'],
            answer: 'This is my book',
            explainId: 'This is my book artinya Ini buku saya.',
          },
        ],
      },
    ],
  },
];

export function getEnglishReviewLessonId(unitId: string): string {
  return `${unitId}-review`;
}

export function isEnglishReviewLessonId(lessonId: string): boolean {
  return lessonId.endsWith('-review');
}

export function isEnglishReviewPassed(
  unitId: string,
  completedLessons: Record<string, EnglishCompletion>
): boolean {
  const rec = completedLessons[getEnglishReviewLessonId(unitId)];
  return Boolean(rec && rec.bestAccuracy >= ENGLISH_REVIEW_PASS_ACCURACY);
}

export function isEnglishUnitUnlocked(
  unitIndex: number,
  completedLessons: Record<string, EnglishCompletion>
): boolean {
  if (unitIndex <= 0) return true;
  const prevUnit = ENGLISH_UNITS[unitIndex - 1];
  if (!prevUnit) return true;
  const allPrevLessonsDone = prevUnit.lessons.every((l) => Boolean(completedLessons[l.id]));
  return allPrevLessonsDone && isEnglishReviewPassed(prevUnit.id, completedLessons);
}

export function getEnglishUnitLockReason(
  unitIndex: number,
  completedLessons: Record<string, EnglishCompletion>
): string | null {
  if (unitIndex <= 0) return null;
  const prevUnit = ENGLISH_UNITS[unitIndex - 1];
  if (!prevUnit) return null;
  const allPrevDone = prevUnit.lessons.every((l) => Boolean(completedLessons[l.id]));
  if (!allPrevDone) {
    return `Selesaikan semua materi di ${prevUnit.title} dulu.`;
  }
  if (!isEnglishReviewPassed(prevUnit.id, completedLessons)) {
    return `Lulus Ujian Penyegaran ${prevUnit.title} (min. ${ENGLISH_REVIEW_PASS_ACCURACY}%) untuk membuka unit ini.`;
  }
  return null;
}

export function getEnglishLessonLockReason(
  unit: EnglishUnit,
  lessonIndex: number,
  completedLessons: Record<string, EnglishCompletion>
): string | null {
  const unitIdx = ENGLISH_UNITS.findIndex((u) => u.id === unit.id);
  const unitLock = getEnglishUnitLockReason(unitIdx, completedLessons);
  if (unitLock) return unitLock;
  if (lessonIndex <= 0) return null;
  const prevLesson = unit.lessons[lessonIndex - 1];
  if (!completedLessons[prevLesson.id]) {
    return `Selesaikan "${prevLesson.title}" terlebih dahulu.`;
  }
  return null;
}

export function buildEnglishReviewLesson(unit: EnglishUnit): EnglishLessonNode {
  // Deterministic round-robin across unit quizzes so every topic is refreshed
  const pools = unit.lessons.map((l) => l.quiz);
  const maxLen = Math.max(...pools.map((p) => p.length), 0);
  const picked: EnglishQuizItem[] = [];
  for (let i = 0; i < maxLen && picked.length < 6; i += 1) {
    for (const pool of pools) {
      if (pool[i] && picked.length < 6) {
        picked.push({ ...pool[i], id: `${unit.id}-rev-${picked.length + 1}` });
      }
    }
  }
  return {
    id: getEnglishReviewLessonId(unit.id),
    unitId: unit.id,
    title: `Ujian Penyegaran ${unit.title.split('·')[0].trim()}`,
    subtitle: `Latihan rangkuman · Min. ${ENGLISH_REVIEW_PASS_ACCURACY}% untuk membuka unit berikutnya`,
    xpReward: 40,
    cards: [],
    quiz: picked,
    isReview: true,
  };
}

export type EnglishQuickQuizMode = 'all' | 'listen' | 'translate' | 'sentences';

export function buildEnglishQuickQuiz(mode: EnglishQuickQuizMode): EnglishLessonNode {
  const allQuizzes = ENGLISH_UNITS.flatMap((u) => u.lessons.flatMap((l) => l.quiz));
  let pool = allQuizzes;
  if (mode === 'listen') {
    pool = allQuizzes.filter((q) => q.kind === 'listen_to_id');
  } else if (mode === 'translate') {
    pool = allQuizzes.filter((q) => q.kind === 'id_to_en');
  } else if (mode === 'sentences') {
    pool = allQuizzes.filter((q) => q.kind === 'context_to_en');
  }
  const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 6);
  const labelMap: Record<EnglishQuickQuizMode, string> = {
    all: 'Kuis Campuran',
    listen: 'Dengar & Tebak',
    translate: 'Tebak Bahasa Inggris',
    sentences: 'Situasi & Kalimat',
  };
  return {
    id: `en-quick-${mode}-${Date.now()}`,
    unitId: 'quick',
    title: labelMap[mode],
    subtitle: `${shuffled.length} soal cepat bahasa Inggris`,
    xpReward: 25,
    cards: [],
    quiz: shuffled,
    isReview: true,
  };
}
