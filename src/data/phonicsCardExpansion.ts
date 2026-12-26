import {
  PhonicsLessonNode,
  PhonicsQuestion,
  PhonicsStage,
  PhonicsUnitDefinition,
  pBlend,
  pBuild,
  pMiss,
  pSent,
  pSound,
  pSoundHidden,
} from './phonicsTypes';

export const TARGET_PHONICS_QUESTIONS: Record<PhonicsStage, number> = {
  1: 7, // Jilid 1–2 (~4–5 th): pengenalan bunyi & vokal (~3 menit)
  2: 7,
  3: 8, // Jilid 3–5 (~5–6 th): suku kata terbuka & KVK (~3–3,5 menit)
  4: 8,
  5: 8,
  6: 9, // Jilid 6–8 (~6–7 th): ng/ny/sy/kh, diftong, klaster, cerita (~3,5–4 menit)
  7: 9,
  8: 9,
};

function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function questionKey(q: PhonicsQuestion): string {
  switch (q.type) {
    case 'sound_match':
      return `sm:${q.answer}:${q.prompt.includes('dengan teliti') ? 'h' : 'v'}`;
    case 'blend_word':
      return `bl:${q.fullWord}`;
    case 'build_word':
      return `bu:${q.targetWord}`;
    case 'missing_part':
      return `mp:${q.fullWord}:${q.answer}`;
    case 'read_sentence':
      return `rs:${q.sentence}:${q.prompt}`;
  }
}

function ensureDistinctDistractors(
  target: string,
  candidates: string[],
  fallbackPool: string[]
): [string, string] {
  const out: string[] = [];
  for (const c of [...candidates, ...fallbackPool]) {
    if (c && c !== target && !out.includes(c)) {
      out.push(c);
      if (out.length === 2) return [out[0], out[1]];
    }
  }
  return [out[0] ?? `${target}a`, out[1] ?? `${target}i`];
}

function inferSyllableDistractor(part: string, seed: number): string {
  const vowels = ['a', 'i', 'u', 'e', 'o'];
  if (part.length === 1 && vowels.includes(part.toLowerCase())) {
    const idx = vowels.indexOf(part.toLowerCase());
    return vowels[(idx + 1 + (seed % 4)) % vowels.length];
  }
  const last = part.slice(-1).toLowerCase();
  if (vowels.includes(last)) {
    const idx = vowels.indexOf(last);
    return part.slice(0, -1) + vowels[(idx + 1 + (seed % 3)) % vowels.length];
  }
  const altEnds = ['n', 'l', 'r', 'k', 's', 'm', 't', 'h'];
  const endIdx = altEnds.indexOf(last);
  if (endIdx >= 0) {
    return part.slice(0, -1) + altEnds[(endIdx + 1 + (seed % 4)) % altEnds.length];
  }
  return `${part}a`;
}

function reconstructWordParts(q: PhonicsQuestion): { word: string; parts: string[] } | null {
  if (q.type === 'blend_word' && q.parts.length >= 2) {
    return { word: q.fullWord, parts: q.parts };
  }
  if (q.type === 'build_word' && q.targetParts.length >= 2) {
    return { word: q.targetWord, parts: q.targetParts };
  }
  if (q.type === 'missing_part' && q.displayParts.length >= 2) {
    const parts = q.displayParts.map((p) => p ?? q.answer);
    if (parts.length >= 2 && parts.every((p) => p.length > 0)) {
      return { word: q.fullWord, parts };
    }
  }
  return null;
}

// Curated bonus questions for Unit 8 punctuation & mini-story lessons so kids enjoy rich reading practice
const STORY_BONUS_BY_LESSON: Record<string, PhonicsQuestion[]> = {
  'ph-u22-l1': [
    pSent('ph-u22-l1-b1', 'Dina membawa buku, pensil, dan penggaris ke sekolah.', 'Di-na mem-ba-wa bu-ku, pen-sil, dan peng-ga-ris ke se-ko-lah.', 'Tanda apa yang dipakai untuk memisahkan daftar alat tulis?', 'tanda koma (,)', ['tanda tanya (?)', 'tanda seru (!)'], 'Lihat tanda di antara buku, pensil, dan penggaris.', 'Koma (,) memisahkan beberapa benda dalam satu kalimat.'),
    pSent('ph-u22-l1-b2', 'Hari ini langit sangat cerah dan angin bertiup sejuk.', 'Ha-ri i-ni la-ngit sa-ngat ce-rah dan a-ngin ber-ti-up se-juk.', 'Tanda apa yang menutup kalimat berita tersebut?', 'tanda titik (.)', ['tanda koma (,)', 'tanda tanya (?)'], 'Lihat ujung kanan kalimat.', 'Kalimat berita selalu diakhiri titik (.).'),
    pBuild('ph-u22-l1-b3', 'kalimat', ['ka', 'li', 'mat'], ['ma']),
    pMiss('ph-u22-l1-b4', 'sekolah', ['se', 'ko', null], 'lah', ['lan', 'las']),
    pBlend('ph-u22-l1-b5', ['peng', 'ga', 'ris'], 'penggaris', ['pengantar', 'pengurus']),
  ],
  'ph-u22-l2': [
    pSent('ph-u22-l2-b1', 'Apa warna kesukaanmu saat menggambar bunga?', 'A-pa war-na ke-su-ka-an-mu sa-at meng-gam-bar bu-nga?', 'Kata tanya "Apa" digunakan untuk menanyakan?', 'benda atau hal', ['nama orang', 'waktu kejadian'], 'Pikirkan jawabannya: merah, biru, kuning.', '"Apa" menanyakan benda, pilihan, atau hal.'),
    pSent('ph-u22-l2-b2', 'Berapa jumlah kue yang ada di dalam toples?', 'Be-ra-pa jum-lah ku-e yang a-da di da-lam top-les?', 'Kata tanya "Berapa" menanyakan tentang?', 'jumlah', ['tempat', 'warna'], 'Jawabannya berupa angka.', '"Berapa" dipakai untuk menanyakan jumlah.'),
    pBuild('ph-u22-l2-b3', 'bertanya', ['ber', 'ta', 'nya'], ['nyo']),
    pMiss('ph-u22-l2-b4', 'mengapa', ['me', 'nga', null], 'pa', ['pi', 'pu']),
    pBlend('ph-u22-l2-b5', ['bi', 'na', 'tang'], 'binatang', ['bintang', 'bitang']),
  ],
  'ph-u22-l3': [
    pSent('ph-u22-l3-b1', 'Ayo kita rapikan mainan bersama sebelum makan!', 'A-yo ki-ta ra-pi-kan ma-in-an ber-sa-ma se-be-lum ma-kan!', 'Kalimat ini termasuk jenis kalimat apa?', 'ajakan', ['pertanyaan', 'berita'], 'Perhatikan kata "Ayo" di awal kalimat.', 'Kata "Ayo" membentuk kalimat ajakan bertanda seru (!).'),
    pSent('ph-u22-l3-b2', 'Wah, pelangi di atas bukit itu indah sekali!', 'Wah, pe-la-ngi di a-tas bu-kit i-tu in-dah se-ka-li!', 'Perasaan apa yang ditunjukkan kalimat tersebut?', 'kagum dan senang', ['sedih', 'bingung'], 'Perhatikan kata "Wah" dan tanda seru.', 'Tanda seru juga mengekspresikan rasa kagum.'),
    pBuild('ph-u22-l3-b3', 'pelangi', ['pe', 'la', 'ngi'], ['nga']),
    pMiss('ph-u22-l3-b4', 'semangat', ['se', 'ma', null], 'ngat', ['ngas', 'ngak']),
    pBlend('ph-u22-l3-b5', ['ra', 'pi', 'kan'], 'rapikan', ['ramikan', 'rarikan']),
  ],
  'ph-u22-l4': [
    pSent('ph-u22-l4-b1', 'Budi berkata, "Hati-hati di jalan ya, Rani!"', 'Bu-di ber-ka-ta, "Ha-ti-ha-ti di ja-lan ya, Ra-ni!"', 'Apa pesan Budi kepada Rani?', 'hati-hati di jalan', ['cepat pulang', 'beli buku'], 'Baca kalimat di dalam tanda kutip.', 'Budi berpesan agar Rani berhati-hati di jalan.'),
    pSent('ph-u22-l4-b2', 'Siti menjawab, "Terima kasih, aku akan selalu berhati-hati."', 'Si-ti men-ja-wab, "Te-ri-ma ka-sih, a-ku a-kan se-la-lu ber-ha-ti-ha-ti."', 'Ucapan sopan apa yang dikatakan Siti?', 'Terima kasih', ['Maaf', 'Permisi'], 'Lihat dua kata pertama yang diucapkan Siti.', 'Siti mengucapkan terima kasih.'),
    pBuild('ph-u22-l4-b3', 'dialog', ['di', 'a', 'log'], ['lok']),
  ],
  'ph-u23-l1': [
    pSent('ph-u23-l1-b1', 'Matahari pagi bersinar hangat menyapa halaman rumah.', 'Ma-ta-ha-ri pa-gi ber-si-nar ha-ngat me-nya-pa ha-la-man ru-mah.', 'Bagaimana sinar matahari di pagi hari?', 'hangat', ['dingin', 'gelap'], 'Baca kata setelah "bersinar".', 'Matahari pagi bersinar hangat.'),
    pSent('ph-u23-l1-b2', 'Burung kecil berkicau merdu di dahan pohon mangga.', 'Bu-rung ke-cil ber-ki-cau mer-du di da-han po-hon mang-ga.', 'Di mana burung kecil berkicau?', 'di dahan pohon mangga', ['di dalam rumah', 'di tepi sungai'], 'Perhatikan bagian akhir kalimat.', 'Burung kecil berkicau di dahan pohon mangga.'),
    pMiss('ph-u23-l1-b3', 'berkicau', ['ber', 'ki', null], 'cau', ['cai', 'coi']),
    pBlend('ph-u23-l1-b4', ['ma', 'ta', 'ha', 'ri'], 'matahari', ['matahati', 'matapari']),
    pMiss('ph-u23-l1-b5', 'halaman', ['ha', 'la', null], 'man', ['mal', 'mar']),
  ],
  'ph-u23-l2': [
    pSent('ph-u23-l2-b1', 'Di taman kota ada ayunan, perosotan, dan bangku panjang.', 'Di ta-man ko-ta a-da a-yu-nan, pe-ro-so-tan, dan bang-ku pan-jang.', 'Mainan apa saja yang ada di taman?', 'ayunan dan perosotan', ['sepeda dan bola', 'boneka dan mobil'], 'Baca kata setelah "ada".', 'Ada ayunan dan perosotan di taman kota.'),
    pSent('ph-u23-l2-b2', 'Lani dan Edo berbagi giliran bermain dengan rukun.', 'La-ni dan E-do ber-ba-gi gi-li-ran ber-ma-in de-ngan ru-kun.', 'Sikap baik apa yang ditunjukkan Lani dan Edo?', 'berbagi giliran dengan rukun', ['berebut mainan', 'pulang sendiri'], 'Lihat bagian akhir kalimat.', 'Mereka berbagi giliran bermain dengan rukun.'),
    pMiss('ph-u23-l2-b3', 'perosotan', ['pe', 'ro', 'so', null], 'tan', ['tar', 'tal']),
    pBlend('ph-u23-l2-b4', ['a', 'yu', 'nan'], 'ayunan', ['aturan', 'alunan']),
    pMiss('ph-u23-l2-b5', 'bermain', ['ber', 'ma', null], 'in', ['an', 'en']),
  ],
  'ph-u23-l3': [
    pSent('ph-u23-l3-b1', 'Di pasar buah, ibu memilih mangga matang berwarna kuning.', 'Di pa-sar bu-ah, i-bu me-mi-lih mang-ga ma-tang ber-war-na ku-ning.', 'Apa warna mangga yang dipilih ibu?', 'kuning', ['merah', 'ungu'], 'Baca kata terakhir kalimat.', 'Mangga matang yang dipilih ibu berwarna kuning.'),
    pSent('ph-u23-l3-b2', 'Rani membantu ibu membawa keranjang buah yang ringan.', 'Ra-ni mem-ban-tu i-bu mem-ba-wa ke-ran-jang bu-ah yang ri-ngan.', 'Apa yang dibawa Rani?', 'keranjang buah', ['payung besar', 'kursi kayu'], 'Lihat kata setelah "membawa".', 'Rani membawa keranjang buah yang ringan.'),
    pMiss('ph-u23-l3-b3', 'keranjang', ['ke', 'ran', null], 'jang', ['jar', 'jan']),
    pBlend('ph-u23-l3-b4', ['mang', 'ga'], 'mangga', ['tangga', 'bangga']),
    pMiss('ph-u23-l3-b5', 'memilih', ['me', 'mi', null], 'lih', ['lis', 'lim']),
  ],
  'ph-u23-l4': [
    pSent('ph-u23-l4-b1', 'Kura-kura berjalan pelan tetapi tidak pernah berhenti.', 'Ku-ra-ku-ra ber-ja-lan pe-lan te-ta-pi ti-dak per-nah ber-hen-ti.', 'Mengapa kura-kura bisa sampai garis akhir?', 'tidak pernah berhenti', ['berlari cepat', 'tidur lama'], 'Baca kalimat terakhir dengan teliti.', 'Kura-kura terus berjalan dan pantang menyerah.'),
    pSent('ph-u23-l4-b2', 'Teman-teman bertepuk tangan melihat usaha kura-kura.', 'Te-man-te-man ber-te-puk ta-ngan me-li-hat u-sa-ha ku-ra-ku-ra.', 'Apa yang dilakukan teman-teman?', 'bertepuk tangan', ['menangis', 'pulang'], 'Lihat kata setelah "Teman-teman".', 'Mereka bertepuk tangan memberi semangat.'),
    pMiss('ph-u23-l4-b3', 'berjalan', ['ber', 'ja', null], 'lan', ['lar', 'las']),
    pBlend('ph-u23-l4-b4', ['ber', 'hen', 'ti'], 'berhenti', ['berlari', 'bernyanyi']),
    pMiss('ph-u23-l4-b5', 'usaha', ['u', 'sa', null], 'ha', ['hi', 'hu']),
  ],
  'ph-u24-l1': [
    pSent('ph-u24-l1-b1', 'Lebah membawa serbuk sari dari satu bunga ke bunga lain.', 'Le-bah mem-ba-wa ser-buk sa-ri da-ri sa-tu bu-nga ke bu-nga la-in.', 'Apa yang dibawa lebah dari bunga?', 'serbuk sari', ['daun kering', 'batu kecil'], 'Baca dua kata setelah "membawa".', 'Lebah membawa serbuk sari antar bunga.'),
    pSent('ph-u24-l1-b2', 'Madu hasil kerja lebah terasa manis dan menyehatkan.', 'Ma-du ha-sil ker-ja le-bah te-ra-sa ma-nis dan me-nye-hat-kan.', 'Bagaimana rasa madu?', 'manis', ['asin', 'pahit'], 'Lihat kata setelah "terasa".', 'Madu terasa manis dan menyehatkan.'),
    pMiss('ph-u24-l1-b3', 'serbuk', ['ser', null], 'buk', ['bak', 'bik']),
    pBlend('ph-u24-l1-b4', ['bu', 'nga'], 'bunga', ['bintang', 'bangku']),
    pMiss('ph-u24-l1-b5', 'manis', ['ma', null], 'nis', ['nas', 'nus']),
  ],
  'ph-u24-l2': [
    pSent('ph-u24-l2-b1', 'Di perpustakaan kita harus membaca buku dengan tenang.', 'Di per-pus-ta-ka-an ki-ta ha-rus mem-ba-ca bu-ku de-ngan te-nang.', 'Bagaimana sikap yang baik di perpustakaan?', 'membaca dengan tenang', ['berteriak keras', 'berlari kencang'], 'Baca dua kata terakhir kalimat.', 'Di perpustakaan kita menjaga ketenangan.'),
    pSent('ph-u24-l2-b2', 'Setelah selesai, kembalikan buku ke rak semula.', 'Se-te-lah se-le-sai, kem-ba-li-kan bu-ku ke rak se-mu-la.', 'Ke mana buku dikembalikan setelah dibaca?', 'ke rak semula', ['ke lantai', 'ke halaman'], 'Perhatikan akhir kalimat.', 'Buku dikembalikan rapi ke rak semula.'),
    pMiss('ph-u24-l2-b3', 'membaca', ['mem', 'ba', null], 'ca', ['ci', 'cu']),
    pBlend('ph-u24-l2-b4', ['se', 'le', 'sai'], 'selesai', ['selalu', 'selama']),
    pMiss('ph-u24-l2-b5', 'tenang', ['te', null], 'nang', ['ning', 'nung']),
  ],
  'ph-u24-l3': [
    pSent('ph-u24-l3-b1', 'Rajin berlatih setiap hari membuat bacaan semakin lancar.', 'Ra-jin ber-la-tih se-ti-ap ha-ri mem-bu-at ba-ca-an se-ma-kin lan-car.', 'Apa manfaat rajin berlatih membaca?', 'bacaan semakin lancar', ['cepat lupa', 'menjadi sulit'], 'Baca akhir kalimat.', 'Latihan teratur membuat membaca makin lancar.'),
    pBuild('ph-u24-l3-b2', 'membaca', ['mem', 'ba', 'ca'], ['da']),
    pBlend('ph-u24-l3-b3', ['se', 'ma', 'ngat'], 'semangat', ['selamat', 'sahabat']),
    pMiss('ph-u24-l3-b4', 'terampil', ['te', 'ram', null], 'pil', ['pan', 'par']),
  ],
  'ph-u24-l4': [
    pSent('ph-u24-l4-b1', 'Selamat! Kamu sudah berhasil menyelesaikan seluruh unit membaca.', 'Se-la-mat! Ka-mu su-dah ber-ha-sil me-nye-le-sa-i-kan se-lu-ruh u-nit mem-ba-ca.', 'Apa yang berhasil kamu selesaikan?', 'seluruh unit membaca', ['satu halaman', 'satu huruf'], 'Baca bagian akhir kalimat.', 'Hebat! Seluruh unit membaca telah selesai.'),
    pSent('ph-u24-l4-b2', 'Sekarang kamu siap membaca buku cerita kesukaanmu sendiri!', 'Se-ka-rang ka-mu si-ap mem-ba-ca bu-ku ce-ri-ta ke-su-ka-an-mu sen-di-ri!', 'Apa yang siap kamu baca sendiri?', 'buku cerita', ['koran ayah', 'daftar belanja'], 'Lihat kata setelah "membaca".', 'Kamu siap membaca buku cerita sendiri!'),
    pBuild('ph-u24-l4-b3', 'juara', ['ju', 'a', 'ra'], ['ri']),
    pMiss('ph-u24-l4-b4', 'selamat', ['se', 'la', null], 'mat', ['mal', 'mas']),
    pBlend('ph-u24-l4-b5', ['ber', 'ha', 'sil'], 'berhasil', ['berlari', 'bernyanyi']),
  ],
};

function expandPhonicsLesson(lesson: PhonicsLessonNode, stage: PhonicsStage): PhonicsLessonNode {
  const target = TARGET_PHONICS_QUESTIONS[stage];
  if (lesson.questions.length >= target) return lesson;

  const base = lesson.questions;
  const result: PhonicsQuestion[] = [...base];
  const seen = new Set<string>(base.map(questionKey));
  const seed = hashStr(lesson.id);

  const tryAdd = (q: PhonicsQuestion | null) => {
    if (!q || result.length >= target) return false;
    const key = questionKey(q);
    if (seen.has(key)) return false;
    seen.add(key);
    result.push(q);
    return true;
  };

  // Collect local syllable/option pool for smart distractors
  const syllablePool: string[] = [];
  const wordPool: string[] = [];
  for (const q of base) {
    if (q.type === 'sound_match') {
      syllablePool.push(...q.options.map((o) => o.value));
    } else if (q.type === 'blend_word') {
      syllablePool.push(...q.parts);
      wordPool.push(q.fullWord, ...q.options.map((o) => o.value));
    } else if (q.type === 'build_word') {
      syllablePool.push(...q.targetParts, ...q.bank);
      wordPool.push(q.targetWord);
    } else if (q.type === 'missing_part') {
      syllablePool.push(q.answer, ...q.options.map((o) => o.value));
      wordPool.push(q.fullWord);
    }
  }
  const uniqueSyl = Array.from(new Set(syllablePool.filter((s) => s.length > 0 && !['.', ',', '?', '!'].includes(s))));
  const uniqueWords = Array.from(new Set(wordPool.filter((w) => w.length > 1)));

  let extraIdx = 1;
  const nextId = () => `${lesson.id}-x${extraIdx++}`;

  // Pass 0: curated bonus questions for Unit 8 story & punctuation lessons
  const curated = STORY_BONUS_BY_LESSON[lesson.id];
  if (curated) {
    for (const c of curated) {
      if (result.length >= target) break;
      tryAdd({ ...c, id: nextId() });
    }
  }

  // Pass 1: cross-modal drills from every word question (hear ↔ blend ↔ missing_part ↔ build_word)
  const wordEntries: { word: string; parts: string[] }[] = [];
  for (const q of base) {
    const info = reconstructWordParts(q);
    if (info && !wordEntries.some((w) => w.word === info.word)) {
      wordEntries.push(info);
    }
  }

  const fallbackWords = ['buku', 'bola', 'mata', 'kaki', 'sapi', 'topi', 'roti', 'batu', 'padi', 'jari'];

  for (let i = 0; i < wordEntries.length && result.length < target; i += 1) {
    const { word, parts } = wordEntries[i];
    const missIdx = (seed + i) % parts.length;
    const missAns = parts[missIdx];
    const displayParts: (string | null)[] = parts.map((p, idx) => (idx === missIdx ? null : p));

    // Try blend_word
    if (result.length < target) {
      const dist = ensureDistinctDistractors(
        word,
        [...uniqueWords, ...parts.map((p) => p + parts[0])],
        fallbackWords
      );
      tryAdd(pBlend(nextId(), parts, word, dist));
    }

    // Try missing_part
    if (result.length < target) {
      const dist = ensureDistinctDistractors(
        missAns,
        [inferSyllableDistractor(missAns, seed + i), inferSyllableDistractor(missAns, seed + i + 2), ...uniqueSyl],
        ['ba', 'ma', 'pa', 'da', 'la', 'ta', 'na', 'ka']
      );
      tryAdd(pMiss(nextId(), word, displayParts, missAns, dist));
    }

    // Try build_word
    if (result.length < target) {
      const extraChip = uniqueSyl.find((s) => !parts.includes(s)) ?? inferSyllableDistractor(parts[0], seed + i);
      tryAdd(pBuild(nextId(), word, parts, [extraChip]));
    }
  }

  // Pass 2: sound_match drills from existing sound_match questions (both hidden listening and distractor flip)
  const soundBases = base.filter((q): q is Extract<PhonicsQuestion, { type: 'sound_match' }> => q.type === 'sound_match');
  for (let i = 0; i < soundBases.length && result.length < target; i += 1) {
    const q = soundBases[i];
    const altTargets = q.options.map((o) => o.value).filter((v) => v !== q.answer);
    // Hidden listening version of original target
    if (result.length < target && !['.', ',', '?', '!'].includes(q.answer)) {
      const dist = ensureDistinctDistractors(q.answer, altTargets, uniqueSyl.concat(['a', 'i', 'u', 'e', 'o']));
      tryAdd(pSoundHidden(nextId(), q.answer, dist, q.phonemeCue ?? q.answer));
    }
    // Flip to test a distractor sound from the same option set
    for (const alt of altTargets) {
      if (result.length >= target) break;
      if (['.', ',', '?', '!'].includes(alt)) continue;
      const dist = ensureDistinctDistractors(alt, [q.answer, ...altTargets, ...uniqueSyl], ['a', 'i', 'u', 'e', 'o', 'ba', 'ma', 'pa']);
      tryAdd(pSound(nextId(), alt, dist, alt));
    }
  }

  // Pass 3: sound_match drills derived from individual syllables in wordEntries
  for (let i = 0; i < wordEntries.length && result.length < target; i += 1) {
    const { parts } = wordEntries[i];
    for (let j = 0; j < parts.length && result.length < target; j += 1) {
      const syl = parts[j];
      const dist = ensureDistinctDistractors(
        syl,
        [inferSyllableDistractor(syl, seed + i + j), inferSyllableDistractor(syl, seed + i + j + 1), ...uniqueSyl],
        ['ba', 'bi', 'bu', 'ma', 'mi', 'mu', 'pa', 'pi', 'pu']
      );
      tryAdd(
        pSoundHidden(
          nextId(),
          syl,
          dist,
          syl,
          'Dengarkan suku kata ini baik-baik. Mana tulisan yang tepat?'
        )
      );
    }
  }

  // Pass 4: if still below target (e.g. heavy vowel/punctuation unit), add flipped sound_match from uniqueSyl
  let p4 = 0;
  while (result.length < target && p4 < uniqueSyl.length) {
    const syl = uniqueSyl[(seed + p4) % uniqueSyl.length];
    const dist = ensureDistinctDistractors(
      syl,
      [inferSyllableDistractor(syl, seed + p4), inferSyllableDistractor(syl, seed + p4 + 2), ...uniqueSyl],
      ['a', 'i', 'u', 'e', 'o']
    );
    if (!tryAdd(pSound(nextId(), syl, dist, syl))) {
      tryAdd(pSoundHidden(nextId(), syl, dist, syl));
    }
    p4 += 1;
  }

  // Pass 5: extract multisyllable words from any read_sentence for final guarantee
  if (result.length < target) {
    for (const q of base) {
      if (result.length >= target) break;
      if (q.type !== 'read_sentence') continue;
      const chunks = q.syllableSentence
        .replace(/[.,?!"]/g, '')
        .split(/\s+/)
        .filter((w) => w.includes('-'));
      for (const ch of chunks) {
        if (result.length >= target) break;
        const parts = ch.toLowerCase().split('-').filter(Boolean);
        const word = parts.join('');
        if (parts.length >= 2 && parts.length <= 4) {
          const dist = ensureDistinctDistractors(
            parts[parts.length - 1],
            [inferSyllableDistractor(parts[parts.length - 1], seed), ...uniqueSyl],
            ['an', 'kan', 'la', 'ma', 'ba']
          );
          tryAdd(
            pMiss(
              nextId(),
              word,
              [...parts.slice(0, -1), null],
              parts[parts.length - 1],
              dist
            )
          );
        }
      }
    }
  }

  return {
    ...lesson,
    questions: result,
  };
}

export function expandPhonicsUnits(units: PhonicsUnitDefinition[]): PhonicsUnitDefinition[] {
  return units.map((unit) => ({
    ...unit,
    lessons: unit.lessons.map((lesson) => expandPhonicsLesson(lesson, unit.stage)),
  }));
}

export function estimatePhonicsMinutes(questionCount: number, stage: PhonicsStage): number {
  const secPerQuestion = stage <= 2 ? 27 : stage <= 5 ? 25 : 24;
  return Math.max(3, Math.round((questionCount * secPerQuestion) / 60));
}
