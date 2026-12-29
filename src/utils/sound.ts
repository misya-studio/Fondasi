let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainValue = 0.14,
  delaySec = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playTapPop(step = 0, enabled = true): void {
  if (!enabled) return;
  const scale = [392, 440, 493.88, 523.25, 587.33, 659.25, 739.99, 783.99, 880, 987.77];
  const freq = scale[step % scale.length];
  playTone(freq, 0.13, 'triangle', 0.16);
}

export function playClickSound(enabled = true): void {
  if (!enabled) return;
  playTone(520, 0.06, 'sine', 0.08);
}

export function playCorrectSound(enabled = true): void {
  if (!enabled) return;
  playTone(523.25, 0.14, 'triangle', 0.15, 0);
  playTone(659.25, 0.14, 'triangle', 0.15, 0.08);
  playTone(783.99, 0.24, 'triangle', 0.18, 0.16);
}

export function playWrongSound(enabled = true): void {
  if (!enabled) return;
  playTone(280, 0.15, 'sine', 0.13, 0);
  playTone(220, 0.22, 'sine', 0.12, 0.1);
}

export function playFanfare(enabled = true): void {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    playTone(n, idx === notes.length - 1 ? 0.42 : 0.16, 'triangle', 0.16, idx * 0.1);
  });
}

let speechRequestId = 0;
let voicesListenerAttached = false;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let pendingSpeakTimer: number | null = null;
let lastSpokenLang: 'id' | 'ar' | null = null;

function clearPendingSpeakTimer(): void {
  if (pendingSpeakTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }
}

function hasArabicScript(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);
}

function normalizeLangTag(lang: string | undefined): string {
  return (lang ?? '').toLowerCase().replace(/_/g, '-').trim();
}

const ARABIC_LETTER_NAMES: Record<string, string> = {
  ا: 'أَلِف',
  أ: 'هَمْزَة',
  إ: 'هَمْزَة',
  ؤ: 'هَمْزَة',
  ئ: 'هَمْزَة',
  ء: 'هَمْزَة',
  ب: 'بَاء',
  ت: 'تَاء',
  ث: 'ثَاء',
  ج: 'جِيم',
  ح: 'حَاء',
  خ: 'خَاء',
  د: 'دَال',
  ذ: 'ذَال',
  ر: 'رَاء',
  ز: 'زَاي',
  س: 'سِين',
  ش: 'شِين',
  ص: 'صَاد',
  ض: 'ضَاد',
  ط: 'طَاء',
  ظ: 'ظَاء',
  ع: 'عَيْن',
  غ: 'غَيْن',
  ف: 'فَاء',
  ق: 'قَاف',
  ك: 'كَاف',
  ل: 'لَام',
  م: 'مِيم',
  ن: 'نُون',
  و: 'وَاو',
  ه: 'هَاء',
  ة: 'تَاء مَرْبُوطَة',
  ي: 'يَاء',
  ى: 'أَلِف مَقْصُورَة',
};

const DAGGER_ALIF_MAP: [string, string][] = [
  ['الرَّحْمٰنِ', 'الرَّحْمَانِ'],
  ['الرَّحْمٰنُ', 'الرَّحْمَانُ'],
  ['اللّٰهِ', 'اللَّهِ'],
  ['اللّٰهُ', 'اللَّهُ'],
  ['لِلّٰهِ', 'لِلَّهِ'],
  ['هٰذَا', 'هَاذَا'],
  ['ذٰلِكَ', 'ذَالِكَ'],
  ['مٰلِكِ', 'مَالِكِ'],
];

export type VoiceStyle = 'ceria' | 'lembut' | 'normal';

const VOICE_STYLE_KEY = 'rintiklab_voice_style_v1';
const PREFERRED_ID_VOICE_KEY = 'rintiklab_id_voice_uri_v1';
const PREFERRED_AR_VOICE_KEY = 'rintiklab_ar_voice_uri_v1';

const PREFERRED_AR_LOCALES = [
  'ar-sa',
  'ar-xa',
  'ar-ae',
  'ar-qa',
  'ar-kw',
  'ar-bh',
  'ar-om',
  'ar-jo',
  'ar-eg',
];

const PREFERRED_AR_VOICE_KEYWORDS = [
  'natural',
  'neural',
  'premium',
  'enhanced',
  'online',
  'majed',
  'maged',
  'tarik',
  'tariq',
  'naayf',
  'shakir',
  'laila',
  'layla',
  'hoda',
  'salma',
  'zariyah',
  'hamdan',
  'fahed',
];

const WARM_ID_VOICE_KEYWORDS = [
  'gadis',
  'damayanti',
  'siti',
  'ayu',
  'putri',
  'rina',
  'nina',
  'natural',
  'neural',
  'online',
  'premium',
  'enhanced',
  'wavenet',
  'female',
];

const FLAT_ID_VOICE_KEYWORDS = [
  'ardi',
  'andika',
  'male',
  'google bahasa indonesia',
];

export function getVoiceStyle(): VoiceStyle {
  if (typeof window === 'undefined') return 'ceria';
  try {
    const raw = window.localStorage.getItem(VOICE_STYLE_KEY);
    if (raw === 'ceria' || raw === 'lembut' || raw === 'normal') return raw;
  } catch {
    // ignore storage errors
  }
  return 'ceria';
}

export function setVoiceStyle(style: VoiceStyle): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VOICE_STYLE_KEY, style);
  } catch {
    // ignore storage errors
  }
}

export function getPreferredIdVoiceURI(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(PREFERRED_ID_VOICE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setPreferredIdVoiceURI(uri: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (uri) {
      window.localStorage.setItem(PREFERRED_ID_VOICE_KEY, uri);
    } else {
      window.localStorage.removeItem(PREFERRED_ID_VOICE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function getPreferredArVoiceURI(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(PREFERRED_AR_VOICE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setPreferredArVoiceURI(uri: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (uri) {
      window.localStorage.setItem(PREFERRED_AR_VOICE_KEY, uri);
    } else {
      window.localStorage.removeItem(PREFERRED_AR_VOICE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function ensureVoicesWarmup(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  if (voicesListenerAttached) return;
  voicesListenerAttached = true;
  try {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      window.speechSynthesis.getVoices();
    });
  } catch {
    // ignore
  }
}

ensureVoicesWarmup();

function withLoadedVoices(reqId: number, run: (voices: SpeechSynthesisVoice[]) => void): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  ensureVoicesWarmup();

  try {
    const initial = window.speechSynthesis.getVoices();
    if (initial.length > 0) {
      run(initial);
      return;
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', finish);
      if (reqId !== speechRequestId) return;
      run(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', finish);
    window.setTimeout(finish, 1200);
  } catch {
    // Gracefully skip speech when unavailable
  }
}

function isIndonesianVoice(v: SpeechSynthesisVoice): boolean {
  const lang = normalizeLangTag(v.lang);
  const name = v.name.toLowerCase();
  // Strictly exclude English, Arabic, Malay, and other non-Indonesian locales
  if (
    lang.startsWith('en') ||
    lang.startsWith('ar') ||
    lang.startsWith('ms') ||
    lang.startsWith('hi') ||
    lang.startsWith('zh') ||
    lang.startsWith('ja') ||
    lang.startsWith('ko')
  ) {
    return false;
  }
  return (
    lang === 'id' ||
    lang === 'in' ||
    lang.startsWith('id-') ||
    lang === 'in-id' ||
    lang.startsWith('in-id-') ||
    (!lang && (name.includes('indonesia') || name.includes('gadis') || name.includes('damayanti')))
  );
}

export function hasIndonesianVoice(): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    return window.speechSynthesis.getVoices().some(isIndonesianVoice);
  } catch {
    return false;
  }
}

function isArabicVoice(v: SpeechSynthesisVoice): boolean {
  const lang = normalizeLangTag(v.lang);
  const name = v.name.toLowerCase();
  // Strictly exclude Indonesian, English, Malay, and other non-Arabic locales
  if (
    lang.startsWith('id') ||
    lang.startsWith('in') ||
    lang.startsWith('en') ||
    lang.startsWith('ms') ||
    lang.startsWith('zh') ||
    lang.startsWith('ja') ||
    lang.startsWith('ko')
  ) {
    return false;
  }
  return (
    lang === 'ar' ||
    lang.startsWith('ar-') ||
    (!lang && (name.includes('arabic') || name.includes('عربي')))
  );
}

export function hasArabicVoice(): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    return window.speechSynthesis.getVoices().some(isArabicVoice);
  } catch {
    return false;
  }
}

export function getAvailableIndonesianVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  try {
    return window.speechSynthesis.getVoices().filter(isIndonesianVoice);
  } catch {
    return [];
  }
}

export function getAvailableArabicVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  try {
    return window.speechSynthesis.getVoices().filter(isArabicVoice);
  } catch {
    return [];
  }
}

function isNaturalWarmIndonesianVoice(v: SpeechSynthesisVoice | undefined): boolean {
  if (!v) return false;
  const name = v.name.toLowerCase();
  return (
    name.includes('gadis') ||
    name.includes('damayanti') ||
    name.includes('natural') ||
    name.includes('neural') ||
    name.includes('premium') ||
    name.includes('enhanced') ||
    name.includes('wavenet')
  );
}

function pickBestIndonesianVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const idVoices = voices.filter(isIndonesianVoice);
  if (idVoices.length === 0) return undefined;

  const preferredURI = getPreferredIdVoiceURI();
  if (preferredURI) {
    const manual = idVoices.find((v) => v.voiceURI === preferredURI);
    if (manual) return manual;
  }

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const lang = v.lang.toLowerCase().replace('_', '-');
    const name = v.name.toLowerCase();
    let score = lang === 'id-id' || lang === 'in-id' ? 0 : 10;
    if (WARM_ID_VOICE_KEYWORDS.some((kw) => name.includes(kw))) {
      score -= 20;
    }
    if (FLAT_ID_VOICE_KEYWORDS.some((kw) => name.includes(kw))) {
      score += 18;
    }
    if (v.localService) {
      score -= 2;
    }
    return score;
  };

  return [...idVoices].sort((a, b) => scoreVoice(a) - scoreVoice(b))[0];
}

function pickBestArabicVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const arVoices = voices.filter(isArabicVoice);
  if (arVoices.length === 0) return undefined;

  const preferredURI = getPreferredArVoiceURI();
  if (preferredURI) {
    const manual = arVoices.find((v) => v.voiceURI === preferredURI);
    if (manual) return manual;
  }

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const lang = v.lang.toLowerCase().replace('_', '-');
    const name = v.name.toLowerCase();
    const localeIdx = PREFERRED_AR_LOCALES.indexOf(lang);
    let score = localeIdx === -1 ? 50 : localeIdx;
    if (PREFERRED_AR_VOICE_KEYWORDS.some((kw) => name.includes(kw))) {
      score -= 14;
    }
    if (v.localService) {
      score -= 1;
    }
    return score;
  };

  return [...arVoices].sort((a, b) => scoreVoice(a) - scoreVoice(b))[0];
}

function countArabicBaseLetters(text: string): number {
  const matches = text.match(/[\u0621-\u063A\u0641-\u064A\u0671]/g);
  return matches ? matches.length : 0;
}

export function normalizeArabicForSpeech(rawText: string): { text: string; isShort: boolean } {
  // Strip tatweel (ـ) and invisible directional marks so joined forms speak cleanly
  let text = rawText
    .replace(/\u0640/g, '')
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
    .trim();

  if (!text) return { text: '', isShort: true };

  // Expand superscript/dagger alif words so Arabic TTS pronounces long "aa" reliably
  for (const [src, dst] of DAGGER_ALIF_MAP) {
    if (text.includes(src)) {
      text = text.split(src).join(dst);
    }
  }
  text = text.replace(/\u0670/g, 'ا');
  // Clarify initial hamzat wasl kasrah for TTS (e.g. اِهْدِنَا -> إِهْدِنَا)
  text = text.replace(/(^|\s)اِ/g, '$1إِ');

  // If a single bare hijaiyah letter (no harakat), speak its proper Arabic letter name
  const hasHarakat = /[\u064B-\u065F]/.test(text);
  if (!hasHarakat && text.length === 1 && ARABIC_LETTER_NAMES[text]) {
    return { text: ARABIC_LETTER_NAMES[text], isShort: true };
  }

  // Insert brief Arabic comma pauses between space-separated single-letter drills (e.g. أَ بَ تَ)
  const parts = text.split(/\s+/).filter(Boolean);
  if (parts.length >= 2 && parts.every((p) => countArabicBaseLetters(p) === 1 || (countArabicBaseLetters(p) === 2 && /[\u064B]/.test(p) && p.includes('ا')))) {
    return { text: parts.join('، '), isShort: false };
  }

  return { text, isShort: countArabicBaseLetters(text) <= 2 };
}

// Indonesian letter names (prevents English alphabet reading like "ei", "bi", "ai", "ou")
const INDONESIAN_LETTER_TTS_MAP: Record<string, string> = {
  a: 'a',
  b: 'bé',
  c: 'cé',
  d: 'dé',
  e: 'é',
  f: 'éf',
  g: 'gé',
  h: 'ha',
  i: 'i',
  j: 'jé',
  k: 'ka',
  l: 'él',
  m: 'ém',
  n: 'én',
  o: 'o',
  p: 'pé',
  q: 'ki',
  r: 'ér',
  s: 'és',
  t: 'té',
  u: 'u',
  v: 'vé',
  w: 'wé',
  x: 'éks',
  y: 'yé',
  z: 'zét',
};

// Phonetic overrides so id-ID TTS reads short Indonesian syllables in authentic Indonesian
// instead of hijacking them as English words ("bat" -> "bet", "ban" -> "ben", "go" -> "gou")
// or Indonesian acronyms ("wa" -> "we-a", "dr" -> "dokter", "pr" -> "pe-er", "ai" -> "ei-ai").
const INDONESIAN_SYLLABLE_TTS_MAP: Record<string, string> = {
  // Punctuation drills (Unit 22)
  '.': 'titik',
  ',': 'koma',
  '?': 'tanda tanya',
  '!': 'tanda seru',
  // Consonant clusters (Unit 19)
  pr: 'per',
  tr: 'ter',
  kr: 'ker',
  dr: 'der',
  br: 'ber',
  gr: 'ger',
  // Diphthongs & vowel pairs
  ai: 'a i',
  au: 'a u',
  oi: 'o i',
  ui: 'u i',
  ia: 'i a',
  // Open KV syllables prone to English/acronym misreading
  be: 'bé',
  ce: 'cé',
  de: 'dé',
  ge: 'gé',
  he: 'hé',
  je: 'jé',
  le: 'lé',
  me: 'mé',
  ne: 'né',
  pe: 'pé',
  re: 'ré',
  se: 'sé',
  te: 'té',
  we: 'wé',
  ye: 'yé',
  ze: 'zé',
  hi: 'hí',
  mi: 'mí',
  pi: 'pí',
  ti: 'tí',
  vi: 'ví',
  wi: 'wí',
  xi: 'sí',
  yi: 'yí',
  co: 'có',
  do: 'dó',
  go: 'gó',
  ho: 'hó',
  jo: 'jó',
  ko: 'kó',
  lo: 'ló',
  mo: 'mó',
  no: 'nó',
  po: 'pó',
  qo: 'kó',
  ro: 'ró',
  so: 'só',
  to: 'tó',
  vo: 'vó',
  wo: 'wó',
  yo: 'yó',
  zo: 'zó',
  wa: 'wá',
  qu: 'kú',
  bro: 'bró',
  pro: 'pró',
  stro: 'stró',
  // Closed -a- syllables prone to English /æ/ ("bat" -> "bet", "man" -> "men", etc.)
  am: 'ám',
  an: 'án',
  bak: 'bhák',
  bal: 'bhál',
  ban: 'bhán',
  bat: 'bhat',
  cang: 'cáng',
  gar: 'gár',
  jah: 'jáh',
  jan: 'ján',
  jang: 'jáng',
  jar: 'jár',
  jas: 'jás',
  kar: 'kár',
  lah: 'láh',
  lak: 'lák',
  lam: 'lám',
  lan: 'lán',
  lang: 'láng',
  lap: 'láp',
  lar: 'lár',
  las: 'lás',
  mah: 'máh',
  mal: 'mál',
  man: 'mán',
  mang: 'máng',
  map: 'máp',
  mar: 'már',
  mat: 'mát',
  nan: 'nán',
  nang: 'náng',
  nas: 'nás',
  pal: 'pál',
  pan: 'pán',
  par: 'pár',
  ram: 'rám',
  ran: 'rán',
  rang: 'ráng',
  sak: 'sák',
  sang: 'sáng',
  sar: 'sár',
  tan: 'tán',
  tang: 'táng',
  tap: 'táp',
  tar: 'tár',
  yam: 'yám',
  // Closed -u- syllables prone to English /ʌ/ ("but" -> "bat", "un" -> "u-en", "uk" -> "yu-kei")
  uk: 'úk',
  um: 'úm',
  un: 'ún',
  buk: 'bhúk',
  gung: 'gúng',
  kur: 'kúr',
  lul: 'lúl',
  lun: 'lún',
  lur: 'lúr',
  muk: 'múk',
  mup: 'múp',
  mus: 'mús',
  mut: 'mút',
  num: 'núm',
  nung: 'núng',
  nus: 'nús',
  pus: 'pús',
  put: 'pút',
  ruk: 'rúk',
  rum: 'rúm',
  rung: 'rúng',
  sus: 'sús',
  sur: 'súr',
  tuh: 'túh',
  // Closed -o- & -i- syllables prone to acronym/English reading ("lol" -> "el-o-el", "wor" -> "war")
  lol: 'lól',
  log: 'lóg',
  lon: 'lón',
  lor: 'lór',
  lok: 'lók',
  tol: 'tól',
  tong: 'tóng',
  wor: 'wór',
  fon: 'fón',
  bil: 'bíl',
  bik: 'bík',
  bin: 'bín',
  kir: 'kír',
  lim: 'lím',
  lin: 'lín',
  lis: 'lís',
  nik: 'ník',
  nis: 'nís',
  pil: 'píl',
  pin: 'pín',
  ris: 'rís',
  sih: 'síh',
  sil: 'síl',
  tik: 'tík',
  tis: 'tís',
  in: 'ín',
  en: 'én',
};

export function normalizeIndonesianSyllable(rawToken: string): string {
  const token = rawToken.trim();
  if (!token) return '';
  if (INDONESIAN_SYLLABLE_TTS_MAP[token]) {
    return INDONESIAN_SYLLABLE_TTS_MAP[token];
  }
  const lower = token.toLowerCase();
  if (INDONESIAN_SYLLABLE_TTS_MAP[lower]) {
    return INDONESIAN_SYLLABLE_TTS_MAP[lower];
  }
  if (lower.length === 1 && INDONESIAN_LETTER_TTS_MAP[lower]) {
    return INDONESIAN_LETTER_TTS_MAP[lower];
  }
  return lower;
}

export function normalizeIndonesianLetter(letter: string): string {
  const lower = letter.trim().toLowerCase();
  return INDONESIAN_LETTER_TTS_MAP[lower] ?? lower;
}

function normalizeIndonesianForSpeech(rawText: string): string {
  const trimmed = rawText.trim();
  // If called with a single bare reading syllable, letter, or punctuation mark, apply phonetic map
  if (
    trimmed.length > 0 &&
    trimmed.length <= 4 &&
    !/\s/.test(trimmed) &&
    (INDONESIAN_SYLLABLE_TTS_MAP[trimmed] ||
      INDONESIAN_SYLLABLE_TTS_MAP[trimmed.toLowerCase()] ||
      INDONESIAN_LETTER_TTS_MAP[trimmed.toLowerCase()])
  ) {
    return normalizeIndonesianSyllable(trimmed);
  }

  return trimmed
    // Math expressions read naturally instead of pausing awkwardly on dashes/symbols
    .replace(/(\d+)\s*[–—]\s*(\d+)/g, '$1 sampai $2')
    .replace(/(\d+)\s*-\s*(\d+)/g, '$1 kurang $2')
    .replace(/\s*\+\s*/g, ' tambah ')
    .replace(/(\d+)\s*[×x]\s*(\d+)/gi, '$1 kali $2')
    .replace(/\s*÷\s*/g, ' bagi ')
    .replace(/\s*=\s*\?/g, ' sama dengan berapa?')
    .replace(/\s*=\s*/g, ' sama dengan ')
    .replace(/:\s+/g, ', ')
    .replace(/\s*\/\s*/g, ' atau ')
    // Only turn letter-to-letter hyphens (e.g. "ma-ta") into soft pauses for phonics
    .replace(/([a-zA-Z])\s*-\s*([a-zA-Z])/g, '$1, $2')
    .replace(/\.{2,}|…/g, '.')
    .replace(/[“”"'’`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanFallbackForIndonesian(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, '')
    .replace(/['’]/g, '')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveIndonesianProsody(
  voice: SpeechSynthesisVoice | undefined,
  baseRate: number
): { rate: number; pitch: number } {
  const style = getVoiceStyle();
  const isWarm = isNaturalWarmIndonesianVoice(voice);

  if (style === 'normal') {
    return { rate: Math.max(0.88, Math.min(1.12, baseRate)), pitch: 1.0 };
  }
  if (style === 'lembut') {
    return {
      rate: Math.max(0.86, Math.min(1.04, baseRate * 0.96)),
      pitch: isWarm ? 1.03 : 1.06,
    };
  }
  // 'ceria' (default): keep natural pace and gentle pitch so TTS finishes sentences cleanly without braking
  return {
    rate: Math.max(0.92, Math.min(1.08, baseRate * 1.02)),
    pitch: isWarm ? 1.06 : 1.1,
  };
}

export function speakIndonesian(text: string, enabled = true, rate = 0.96): void {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const raw = text.trim();
  if (!raw) return;

  // Hard lock: if the text is purely Arabic script (no Latin letters), route it to Arabic TTS
  if (hasArabicScript(raw) && !/[a-zA-Z0-9]/.test(raw)) {
    speakArabic(raw, enabled, undefined, rate, false);
    return;
  }

  // Hard lock: strip any stray Arabic glyphs from Indonesian prompts so id-ID never mixes scripts
  const cleaned = normalizeIndonesianForSpeech(
    raw.replace(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u0640]+/g, ' ')
  );
  if (!cleaned) return;

  const reqId = ++speechRequestId;

  withLoadedVoices(reqId, (voices) => {
    if (reqId !== speechRequestId) return;
    try {
      clearPendingSpeakTimer();
      const wasActive = window.speechSynthesis.speaking || window.speechSynthesis.pending;
      const switchedLang = lastSpokenLang !== null && lastSpokenLang !== 'id';
      if (wasActive || switchedLang) {
        window.speechSynthesis.cancel();
      }
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      const idVoice = pickBestIndonesianVoice(voices);
      // Hard lock: never fall back to an English or Arabic voice when voices are loaded
      if (voices.length > 0 && !idVoice) {
        return;
      }

      const prosody = resolveIndonesianProsody(idVoice, rate);
      const utterance = new SpeechSynthesisUtterance(cleaned);
      // Strictly bind both voice object and Indonesian locale
      utterance.lang = idVoice ? normalizeLangTag(idVoice.lang) || 'id-ID' : 'id-ID';
      utterance.rate = prosody.rate;
      utterance.pitch = prosody.pitch;
      if (idVoice) {
        utterance.voice = idVoice;
      }
      lastSpokenLang = 'id';
      activeUtterance = utterance;
      utterance.onend = () => {
        if (activeUtterance === utterance) activeUtterance = null;
      };
      utterance.onerror = () => {
        if (activeUtterance === utterance) activeUtterance = null;
      };
      const launch = () => {
        if (reqId !== speechRequestId) return;
        try {
          if (window.speechSynthesis.paused) window.speechSynthesis.resume();
          window.speechSynthesis.speak(utterance);
        } catch {
          // ignore
        }
      };
      if (wasActive || switchedLang) {
        pendingSpeakTimer = window.setTimeout(() => {
          pendingSpeakTimer = null;
          launch();
        }, switchedLang ? 90 : 50);
      } else {
        launch();
      }
    } catch {
      // Gracefully skip speech when unavailable
    }
  });
}

export function speakIndonesianSyllable(token: string, enabled = true, rate = 0.86): void {
  const spoken = normalizeIndonesianSyllable(token);
  if (!spoken) return;
  speakIndonesian(spoken, enabled, rate);
}

export function speakIndonesianBlend(
  parts: string[],
  fullWord: string,
  enabled = true,
  rate = 0.88
): void {
  if (!parts.length && !fullWord) return;
  const spokenParts = parts.map((p) => normalizeIndonesianSyllable(p)).filter(Boolean);
  const phrase =
    spokenParts.length > 0
      ? `${spokenParts.join(', ')}. ${fullWord.toLowerCase()}`
      : fullWord.toLowerCase();
  speakIndonesian(phrase, enabled, rate);
}

export function speakIndonesianLetter(
  letter: string,
  exampleWord: string,
  enabled = true,
  rate = 0.88,
  withUntuk = false
): void {
  const spokenLetter = normalizeIndonesianLetter(letter);
  const phrase = withUntuk
    ? `${spokenLetter}, untuk ${exampleWord.toLowerCase()}`
    : `${spokenLetter}. ${exampleWord.toLowerCase()}`;
  speakIndonesian(phrase, enabled, rate);
}

export function speakArabic(
  arabicText: string,
  enabled = true,
  fallbackLatin?: string,
  rate?: number,
  allowLatinFallback = false
): void {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  // Hard lock: only use Arabic TTS when the text actually contains Arabic script
  if (!hasArabicScript(arabicText)) {
    speakIndonesian(arabicText, enabled, rate ?? 0.9);
    return;
  }

  const reqId = ++speechRequestId;
  const { text: spokenArabic, isShort } = normalizeArabicForSpeech(arabicText);
  if (!spokenArabic) return;

  const targetRate = rate ?? (isShort ? 0.7 : 0.78);

  const speakWithVoices = (voices: SpeechSynthesisVoice[]) => {
    try {
      clearPendingSpeakTimer();
      const wasActive = window.speechSynthesis.speaking || window.speechSynthesis.pending;
      const switchedLang = lastSpokenLang !== null && lastSpokenLang !== 'ar';
      if (wasActive || switchedLang) {
        window.speechSynthesis.cancel();
      }
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      const arVoice = pickBestArabicVoice(voices);
      // Hard lock: never send Arabic script to an English or Indonesian voice
      if (voices.length > 0 && !arVoice) {
        if (allowLatinFallback && fallbackLatin) {
          speakIndonesian(cleanFallbackForIndonesian(fallbackLatin), enabled, 0.82);
        }
        return;
      }
      const utterance = new SpeechSynthesisUtterance(spokenArabic);
      utterance.lang = arVoice ? normalizeLangTag(arVoice.lang) || 'ar-SA' : 'ar-SA';
      utterance.rate = targetRate;
      utterance.pitch = 1.04;
      if (arVoice) {
        utterance.voice = arVoice;
      }
      lastSpokenLang = 'ar';
      // Retain a module-level ref so mobile Chrome/Safari don't GC the utterance mid-playback
      activeUtterance = utterance;
      utterance.onend = () => {
        if (activeUtterance === utterance) activeUtterance = null;
      };
      utterance.onerror = () => {
        if (activeUtterance === utterance) activeUtterance = null;
        if (allowLatinFallback && fallbackLatin) {
          speakIndonesian(cleanFallbackForIndonesian(fallbackLatin), enabled, 0.82);
        }
      };
      const launch = () => {
        if (reqId !== speechRequestId) return;
        try {
          if (window.speechSynthesis.paused) window.speechSynthesis.resume();
          window.speechSynthesis.speak(utterance);
        } catch {
          if (allowLatinFallback && fallbackLatin) {
            speakIndonesian(cleanFallbackForIndonesian(fallbackLatin), enabled, 0.82);
          }
        }
      };
      if (wasActive || switchedLang) {
        pendingSpeakTimer = window.setTimeout(() => {
          pendingSpeakTimer = null;
          launch();
        }, switchedLang ? 90 : 55);
      } else {
        launch();
      }
    } catch {
      if (allowLatinFallback && fallbackLatin) {
        speakIndonesian(cleanFallbackForIndonesian(fallbackLatin), enabled, 0.82);
      }
    }
  };

  ensureVoicesWarmup();
  try {
    const initial = window.speechSynthesis.getVoices();
    // Speak synchronously even if voices haven't populated yet so mobile browsers
    // keep the tap gesture active and play audio immediately instead of timing out.
    if (initial.length > 0) {
      speakWithVoices(initial);
    } else {
      speakWithVoices([]);
    }
  } catch {
    withLoadedVoices(reqId, (voices) => {
      if (reqId !== speechRequestId) return;
      speakWithVoices(voices);
    });
  }
}

export function stopSpeech(): void {
  speechRequestId += 1;
  clearPendingSpeakTimer();
  activeUtterance = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}
