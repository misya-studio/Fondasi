export type PhonicsStage = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type PhonicsIconName =
  | 'volume'
  | 'mic'
  | 'puzzle'
  | 'layers'
  | 'book'
  | 'sparkles'
  | 'trophy'
  | 'type'
  | 'message';

export type PhonicsQuestion =
  | {
      id: string;
      type: 'sound_match';
      prompt: string;
      speakText: string;
      soundLabel: string;
      phonemeCue?: string;
      options: { value: string; label: string; sublabel?: string }[];
      answer: string;
      hint: string;
      explanation: string;
    }
  | {
      id: string;
      type: 'blend_word';
      prompt: string;
      parts: string[];
      fullWord: string;
      speakText: string;
      options: { value: string; label: string }[];
      answer: string;
      hint: string;
      explanation: string;
    }
  | {
      id: string;
      type: 'build_word';
      prompt: string;
      speakText: string;
      targetWord: string;
      targetParts: string[];
      bank: string[];
      hint: string;
      explanation: string;
    }
  | {
      id: string;
      type: 'missing_part';
      prompt: string;
      speakText: string;
      fullWord: string;
      displayParts: (string | null)[];
      options: { value: string; label: string }[];
      answer: string;
      hint: string;
      explanation: string;
    }
  | {
      id: string;
      type: 'read_sentence';
      prompt: string;
      sentence: string;
      syllableSentence: string;
      speakText: string;
      options: { value: string; label: string }[];
      answer: string;
      hint: string;
      explanation: string;
    };

export interface PhonicsLessonNode {
  id: string;
  unitId: string;
  title: string;
  subtitle: string;
  xpReward: number;
  icon: PhonicsIconName;
  questions: PhonicsQuestion[];
}

export interface PhonicsUnitDefinition {
  id: string;
  stage: PhonicsStage;
  order: number;
  title: string;
  focusTag: string;
  capaian: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  lessons: PhonicsLessonNode[];
}

export interface PhonicsStageMeta {
  stage: PhonicsStage;
  label: string;
  shortLabel: string;
  unitRange: string;
  description: string;
  accentHex: string;
}

export const PHONICS_STAGES: PhonicsStageMeta[] = [
  {
    stage: 1,
    label: 'Jilid 1 · Vokal & b, m, p',
    shortLabel: 'Jilid 1',
    unitRange: '3 unit · 12 kartu',
    description: 'Vokal a, i, u, e (pepet & taling), o digabung konsonan lembut b, m, p.',
    accentHex: '#0D9488',
  },
  {
    stage: 2,
    label: 'Jilid 2 · l, n, d, t & Cermin',
    shortLabel: 'Jilid 2',
    unitRange: '3 unit · 12 kartu',
    description: 'Konsonan l, n, d, t plus latihan khusus agar tidak tertukar b–d–p dan m–n.',
    accentHex: '#059669',
  },
  {
    stage: 3,
    label: 'Jilid 3 · s, r, k, g, h, j, c',
    shortLabel: 'Jilid 3',
    unitRange: '3 unit · 12 kartu',
    description: 'Suku kata terbuka sa–so, ra–ro, ka–ko, ga–go, ha–ho, ja–jo, ca–co.',
    accentHex: '#0284C7',
  },
  {
    stage: 4,
    label: 'Jilid 4 · A–Z & 3 Suku Kata',
    shortLabel: 'Jilid 4',
    unitRange: '3 unit · 12 kartu',
    description: 'Tuntaskan seluruh huruf A–Z dan lancar membaca kata 3 suku kata terbuka.',
    accentHex: '#4F46E5',
  },
  {
    stage: 5,
    label: 'Jilid 5 · Suku Kata KVK',
    shortLabel: 'Jilid 5',
    unitRange: '3 unit · 12 kartu',
    description: 'Akhiran -n, -l, -r, -k, -m, -p, -t, -s, -h dan jembatan KVK di tengah kata.',
    accentHex: '#E11D48',
  },
  {
    stage: 6,
    label: 'Jilid 6 · ng, ny, sy, kh & Diftong',
    shortLabel: 'Jilid 6',
    unitRange: '3 unit · 12 kartu',
    description: 'Latihan penuh nga–ngo, nya–nyo, sy, kh, serta diftong ai, au, oi.',
    accentHex: '#9333EA',
  },
  {
    stage: 7,
    label: 'Jilid 7 · Klaster & Imbuhan',
    shortLabel: 'Jilid 7',
    unitRange: '3 unit · 12 kartu',
    description: 'Klaster konsonan pr/tr/kr/pl/kl/str serta awalan & akhiran ber-, me-, di-, -an, -kan.',
    accentHex: '#D97706',
  },
  {
    stage: 8,
    label: 'Jilid 8 · Cerita & Wisuda',
    shortLabel: 'Jilid 8',
    unitRange: '3 unit · 12 kartu',
    description: 'Tanda baca (. , ? !), cerita pendek bertahap, pemahaman bacaan, dan wisuda lancar.',
    accentHex: '#0F766E',
  },
];

// ===== Concise question builder helpers =====

export function pSound(
  id: string,
  target: string,
  distractors: [string, string],
  cue: string,
  prompt = `Dengarkan bunyi ini! Mana huruf atau suku kata "${target}"?`,
  explanation?: string
): PhonicsQuestion {
  const opts = [target, distractors[0], distractors[1]];
  return {
    id,
    type: 'sound_match',
    prompt,
    speakText: target,
    soundLabel: target,
    phonemeCue: cue,
    options: opts.map((o) => ({ value: o, label: o })),
    answer: target,
    hint: `Ucapkan perlahan: "${cue}".`,
    explanation: explanation ?? `Benar! Bunyi itu ditulis "${target}".`,
  };
}

export function pSoundHidden(
  id: string,
  target: string,
  distractors: [string, string],
  cue: string,
  prompt = 'Dengarkan bunyi ini dengan teliti. Mana tulisan yang tepat?',
  explanation?: string
): PhonicsQuestion {
  const opts = [target, distractors[0], distractors[1]];
  return {
    id,
    type: 'sound_match',
    prompt,
    speakText: target,
    soundLabel: target,
    phonemeCue: cue,
    options: opts.map((o) => ({ value: o, label: o })),
    answer: target,
    hint: `Dengarkan lagi bunyinya: ${cue}.`,
    explanation: explanation ?? `Tepat sekali! Itu adalah bunyi "${target}".`,
  };
}

export function pBlend(
  id: string,
  parts: string[],
  fullWord: string,
  distractors: [string, string],
  prompt = 'Gabungkan bunyi kepingan ini. Jadi kata apa?',
  explanation?: string
): PhonicsQuestion {
  const opts = [fullWord, distractors[0], distractors[1]];
  return {
    id,
    type: 'blend_word',
    prompt,
    parts,
    fullWord,
    speakText: `${parts.join(', ')}. ${fullWord}`,
    options: opts.map((o) => ({ value: o, label: o })),
    answer: fullWord,
    hint: `Baca berurutan: ${parts.join(' - ')}.`,
    explanation: explanation ?? `${parts.join(' + ')} dibaca "${fullWord}"!`,
  };
}

export function pBuild(
  id: string,
  targetWord: string,
  targetParts: string[],
  extraChips: string[],
  prompt = `Susun kepingan bunyi untuk membentuk kata "${targetWord}"!`,
  explanation?: string
): PhonicsQuestion {
  // Put target parts in a non-trivial rotated order mixed with extra chips
  const raw = [...targetParts, ...extraChips];
  const bank = raw.length > 2 ? [...raw].reverse() : [...raw].reverse();
  if (bank.length >= 3) {
    const first = bank[0];
    bank[0] = bank[1];
    bank[1] = first;
  }
  return {
    id,
    type: 'build_word',
    prompt,
    speakText: `Susun kata ${targetWord}`,
    targetWord,
    targetParts,
    bank,
    hint: `Awali dari bunyi "${targetParts[0]}" lalu lanjutkan sampai "${targetParts[targetParts.length - 1]}".`,
    explanation: explanation ?? `Hebat! ${targetParts.join(' - ')} membentuk "${targetWord}".`,
  };
}

export function pMiss(
  id: string,
  fullWord: string,
  displayParts: (string | null)[],
  answer: string,
  distractors: [string, string],
  prompt = `Lengkapi bagian yang hilang untuk kata "${fullWord}"!`,
  explanation?: string
): PhonicsQuestion {
  const opts = [answer, distractors[0], distractors[1]];
  return {
    id,
    type: 'missing_part',
    prompt,
    speakText: fullWord,
    fullWord,
    displayParts,
    options: opts.map((o) => ({ value: o, label: o })),
    answer,
    hint: `Ucapkan kata "${fullWord}" perlahan, dengar suku kata yang kosong.`,
    explanation: explanation ?? `Benar! Bagian yang hilang adalah "${answer}" untuk kata "${fullWord}".`,
  };
}

export function pSent(
  id: string,
  sentence: string,
  syllableSentence: string,
  prompt: string,
  answer: string,
  distractors: [string, string],
  hint: string,
  explanation: string
): PhonicsQuestion {
  const opts = [answer, distractors[0], distractors[1]];
  return {
    id,
    type: 'read_sentence',
    prompt,
    sentence,
    syllableSentence,
    speakText: `${sentence} ${prompt}`,
    options: opts.map((o) => ({ value: o, label: o })),
    answer,
    hint,
    explanation,
  };
}
