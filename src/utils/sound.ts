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
  'google',
  'majed',
  'maged',
  'tarik',
  'tariq',
  'naayf',
  'shakir',
  'laila',
  'layla',
  'hoda',
];

function ensureVoicesWarmup(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  if (voicesListenerAttached) return;
  voicesListenerAttached = true;
  try {
    // Trigger initial async voice discovery in Chrome/Android/Safari
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      window.speechSynthesis.getVoices();
    });
  } catch {
    // ignore
  }
}

ensureVoicesWarmup();

function pickBestArabicVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const arVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('ar'));
  if (arVoices.length === 0) return undefined;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const lang = v.lang.toLowerCase().replace('_', '-');
    const name = v.name.toLowerCase();
    const localeIdx = PREFERRED_AR_LOCALES.indexOf(lang);
    let score = localeIdx === -1 ? 50 : localeIdx;
    if (PREFERRED_AR_VOICE_KEYWORDS.some((kw) => name.includes(kw))) {
      score -= 12;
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

function cleanFallbackForIndonesian(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, '')
    .replace(/['’]/g, '')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function speakIndonesian(text: string, enabled = true, rate = 0.92): void {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    speechRequestId += 1;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'id-ID';
    utterance.rate = rate;
    utterance.pitch = 1.04;
    const voices = window.speechSynthesis.getVoices();
    const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith('id'));
    if (idVoice) {
      utterance.voice = idVoice;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    // Gracefully skip speech when unavailable
  }
}

export function speakArabic(
  arabicText: string,
  enabled = true,
  fallbackLatin?: string,
  rate?: number
): void {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  ensureVoicesWarmup();

  const reqId = ++speechRequestId;
  const { text: spokenArabic, isShort } = normalizeArabicForSpeech(arabicText);
  if (!spokenArabic) return;

  const targetRate = rate ?? (isShort ? 0.72 : 0.8);

  const runSpeak = (voices: SpeechSynthesisVoice[]) => {
    if (reqId !== speechRequestId) return;
    try {
      window.speechSynthesis.cancel();
      const arVoice = pickBestArabicVoice(voices);
      // Only fall back to Indonesian if the browser finished listing voices and has ZERO Arabic voices
      if (!arVoice && voices.length > 0 && fallbackLatin) {
        speakIndonesian(cleanFallbackForIndonesian(fallbackLatin), enabled, 0.84);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(spokenArabic);
      utterance.lang = arVoice?.lang ?? 'ar-SA';
      utterance.rate = targetRate;
      utterance.pitch = 1.0;
      if (arVoice) {
        utterance.voice = arVoice;
      }
      window.speechSynthesis.speak(utterance);
    } catch {
      if (fallbackLatin) {
        speakIndonesian(cleanFallbackForIndonesian(fallbackLatin), enabled, 0.84);
      }
    }
  };

  try {
    const initialVoices = window.speechSynthesis.getVoices();
    if (initialVoices.length > 0) {
      runSpeak(initialVoices);
      return;
    }

    // Voices not populated yet: wait briefly for voiceschanged so we don't mistakenly skip an ar-* voice
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', finish);
      runSpeak(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', finish);
    window.setTimeout(finish, 350);
  } catch {
    if (fallbackLatin) {
      speakIndonesian(cleanFallbackForIndonesian(fallbackLatin), enabled, 0.84);
    }
  }
}

const PREFERRED_EN_LOCALES = ['en-us', 'en-gb', 'en-au', 'en-ca', 'en-sg'];

const PREFERRED_EN_VOICE_KEYWORDS = [
  'natural',
  'neural',
  'premium',
  'enhanced',
  'google',
  'samantha',
  'aria',
  'jenny',
  'serena',
  'daniel',
  'karen',
];

function pickBestEnglishVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  if (enVoices.length === 0) return undefined;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const lang = v.lang.toLowerCase().replace('_', '-');
    const name = v.name.toLowerCase();
    const localeIdx = PREFERRED_EN_LOCALES.indexOf(lang);
    let score = localeIdx === -1 ? 50 : localeIdx;
    if (PREFERRED_EN_VOICE_KEYWORDS.some((kw) => name.includes(kw))) {
      score -= 12;
    }
    if (v.localService) {
      score -= 1;
    }
    return score;
  };

  return [...enVoices].sort((a, b) => scoreVoice(a) - scoreVoice(b))[0];
}

export function speakEnglish(text: string, enabled = true, rate = 0.85): void {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const cleaned = text.trim();
  if (!cleaned) return;
  ensureVoicesWarmup();

  const reqId = ++speechRequestId;

  const runSpeak = (voices: SpeechSynthesisVoice[]) => {
    if (reqId !== speechRequestId) return;
    try {
      window.speechSynthesis.cancel();
      const enVoice = pickBestEnglishVoice(voices);
      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.lang = enVoice?.lang ?? 'en-US';
      utterance.rate = rate;
      utterance.pitch = 1.02;
      if (enVoice) {
        utterance.voice = enVoice;
      }
      window.speechSynthesis.speak(utterance);
    } catch {
      // Gracefully skip speech when unavailable
    }
  };

  try {
    const initialVoices = window.speechSynthesis.getVoices();
    if (initialVoices.length > 0) {
      runSpeak(initialVoices);
      return;
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', finish);
      runSpeak(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', finish);
    window.setTimeout(finish, 350);
  } catch {
    // Gracefully skip speech when unavailable
  }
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
