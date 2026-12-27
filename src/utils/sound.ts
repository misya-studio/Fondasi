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
  const lang = v.lang.toLowerCase().replace('_', '-');
  const name = v.name.toLowerCase();
  return (
    lang.startsWith('id') ||
    lang.startsWith('in') ||
    name.includes('indonesia') ||
    name.includes('bahasa') ||
    name.includes('gadis') ||
    name.includes('damayanti')
  );
}

function isArabicVoice(v: SpeechSynthesisVoice): boolean {
  const lang = v.lang.toLowerCase().replace('_', '-');
  const name = v.name.toLowerCase();
  return (
    lang.startsWith('ar') ||
    name.includes('arabic') ||
    name.includes('عربي') ||
    name.includes('majed') ||
    name.includes('maged') ||
    name.includes('tarik') ||
    name.includes('tariq') ||
    name.includes('laila') ||
    name.includes('layla') ||
    name.includes('hoda') ||
    name.includes('naayf') ||
    name.includes('shakir')
  );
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

function normalizeIndonesianForSpeech(rawText: string): string {
  return rawText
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
  const cleaned = normalizeIndonesianForSpeech(text);
  if (!cleaned) return;

  const reqId = ++speechRequestId;

  withLoadedVoices(reqId, (voices) => {
    if (reqId !== speechRequestId) return;
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
      const idVoice = pickBestIndonesianVoice(voices);
      const prosody = resolveIndonesianProsody(idVoice, rate);
      const utterance = new SpeechSynthesisUtterance(cleaned);
      // Force Indonesian locale so English voices aren't chosen accidentally
      utterance.lang = idVoice?.lang ?? 'id-ID';
      utterance.rate = prosody.rate;
      utterance.pitch = prosody.pitch;
      if (idVoice) {
        utterance.voice = idVoice;
      }
      window.speechSynthesis.speak(utterance);
    } catch {
      // Gracefully skip speech when unavailable
    }
  });
}

export function speakArabic(
  arabicText: string,
  enabled = true,
  fallbackLatin?: string,
  rate?: number,
  allowLatinFallback = false
): void {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  const reqId = ++speechRequestId;
  const { text: spokenArabic, isShort } = normalizeArabicForSpeech(arabicText);
  if (!spokenArabic) return;

  const targetRate = rate ?? (isShort ? 0.7 : 0.78);

  withLoadedVoices(reqId, (voices) => {
    if (reqId !== speechRequestId) return;
    try {
      window.speechSynthesis.cancel();
      const arVoice = pickBestArabicVoice(voices);
      // Keep Iqro strictly in Arabic unless caller explicitly opts into Latin fallback
      if (!arVoice && allowLatinFallback && fallbackLatin) {
        speakIndonesian(cleanFallbackForIndonesian(fallbackLatin), enabled, 0.82);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(spokenArabic);
      utterance.lang = arVoice?.lang ?? 'ar-SA';
      utterance.rate = targetRate;
      utterance.pitch = 1.04;
      if (arVoice) {
        utterance.voice = arVoice;
      }
      window.speechSynthesis.speak(utterance);
    } catch {
      if (allowLatinFallback && fallbackLatin) {
        speakIndonesian(cleanFallbackForIndonesian(fallbackLatin), enabled, 0.82);
      }
    }
  });
}

export function stopSpeech(): void {
  speechRequestId += 1;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}
