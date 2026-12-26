import { LearningModule } from '../types/math';

export type PackageId = 'all' | LearningModule;
export type BillingCycle = 'monthly' | 'yearly' | 'lifetime';

export interface PackageCatalogItem {
  id: PackageId;
  title: string;
  shortTitle: string;
  tagline: string;
  modules: LearningModule[];
  cardSummary: string;
  freePreviewNote: string;
  prices: Record<BillingCycle, number>;
  features: string[];
  accentText: string;
  accentBg: string;
  accentBorder: string;
  buttonBg: string;
  buttonBorder: string;
}

export const BILLING_CYCLE_LABELS: Record<
  BillingCycle,
  { label: string; suffix: string; note: string }
> = {
  monthly: {
    label: 'Bulanan',
    suffix: '/ bulan',
    note: 'Aktif 30 hari',
  },
  yearly: {
    label: 'Tahunan',
    suffix: '/ tahun',
    note: 'Aktif 365 hari · Paling pas untuk 1 tahun ajaran',
  },
  lifetime: {
    label: 'Seumur Hidup',
    suffix: 'sekali bayar',
    note: 'Tanpa perpanjangan bulanan/tahunan',
  },
};

export const EXTRA_CHILD_PRICE = 35000;

export const PACKAGE_CATALOG: PackageCatalogItem[] = [
  {
    id: 'all',
    title: 'Paket All-in-One',
    shortTitle: 'All-in-One (Semua)',
    tagline: 'Matematika, Membaca, dan Iqro lengkap dalam satu akun.',
    modules: ['math', 'reading', 'iqro'],
    cardSummary: '348 kartu belajar · Semua jenjang & jilid',
    freePreviewNote: 'Lebih hemat dibanding membeli 3 paket satuan terpisah.',
    prices: {
      monthly: 49000,
      yearly: 249000,
      lifetime: 399000,
    },
    features: [
      'Matematika lengkap TK A, TK B, & SD 1 (36 unit · 180 kartu)',
      'Belajar Membaca Phonics Jilid 1–8 lengkap (96 kartu)',
      'Belajar Iqro 1–6 + papan 28 huruf Hijaiyah (72 kartu)',
      '1 profil anak termasuk & rapor pencapaian PNG 1080×1350',
      'Progres otomatis tersimpan di cloud & aktif di HP, tablet, laptop',
    ],
    accentText: 'text-sky-700',
    accentBg: 'bg-sky-50',
    accentBorder: 'border-sky-400',
    buttonBg: 'bg-sky-500 hover:bg-sky-400',
    buttonBorder: 'border-sky-700',
  },
  {
    id: 'math',
    title: 'Paket Matematika',
    shortTitle: 'Matematika Saja',
    tagline: 'Fokus berhitung visual untuk TK A, TK B, dan SD Kelas 1.',
    modules: ['math'],
    cardSummary: '36 unit · 180 kartu · 1.440 soal',
    freePreviewNote: 'Gratis dicoba: Unit 1–2 di setiap jenjang',
    prices: {
      monthly: 29000,
      yearly: 149000,
      lifetime: 249000,
    },
    features: [
      'Mengenal angka, hitung benda, & urutan bilangan',
      'Penjumlahan, pengurangan, pola, & bentuk geometri',
      'Membaca jam, uang rupiah, & soal cerita SD Kelas 1',
      'Latihan Cepat + Rapor Matematika PNG',
    ],
    accentText: 'text-sky-700',
    accentBg: 'bg-sky-50',
    accentBorder: 'border-sky-200',
    buttonBg: 'bg-sky-600 hover:bg-sky-500',
    buttonBorder: 'border-sky-800',
  },
  {
    id: 'reading',
    title: 'Paket Membaca',
    shortTitle: 'Membaca Saja',
    tagline: 'Fokus mengeja suku kata hingga membaca kalimat lancar.',
    modules: ['reading'],
    cardSummary: 'Jilid 1–8 · 96 kartu Phonics',
    freePreviewNote: 'Gratis dicoba: Jilid 1 (Unit 1–3)',
    prices: {
      monthly: 25000,
      yearly: 129000,
      lifetime: 199000,
    },
    features: [
      'Huruf vokal, suku kata terbuka, & huruf mati bertahap',
      'Materi diftong, digraf (ng/ny/sy/kh), & baca cerita',
      'Dilengkapi panduan suara bahasa Indonesia',
      'Kuis Baca + Rapor Membaca PNG',
    ],
    accentText: 'text-teal-700',
    accentBg: 'bg-teal-50',
    accentBorder: 'border-teal-200',
    buttonBg: 'bg-teal-600 hover:bg-teal-500',
    buttonBorder: 'border-teal-800',
  },
  {
    id: 'iqro',
    title: 'Paket Iqro & Hijaiyah',
    shortTitle: 'Iqro Saja',
    tagline: 'Fokus mengenal huruf Hijaiyah dan mengaji Iqro 1–6.',
    modules: ['iqro'],
    cardSummary: 'Iqro 1–6 · 72 kartu + 28 huruf',
    freePreviewNote: 'Gratis dicoba: Iqro 1 & Papan Hijaiyah',
    prices: {
      monthly: 25000,
      yearly: 129000,
      lifetime: 199000,
    },
    features: [
      'Papan interaktif 28 huruf Hijaiyah (Fathah, Kasrah, Dhammah)',
      'Huruf sambung, mad, tanwin, sukun, tasydid, & ayat pendek',
      'Tampilan kanan-ke-kiri (RTL) & suara bahasa Arab',
      'Tanpa batas nyawa + Rapor Iqro PNG',
    ],
    accentText: 'text-emerald-700',
    accentBg: 'bg-emerald-50',
    accentBorder: 'border-emerald-200',
    buttonBg: 'bg-emerald-600 hover:bg-emerald-500',
    buttonBorder: 'border-emerald-800',
  },
];

export const ALL_IN_ONE_PACKAGE = PACKAGE_CATALOG[0];
export const SINGLE_MODULE_PACKAGES = PACKAGE_CATALOG.slice(1);

export function getPackageById(id: PackageId): PackageCatalogItem {
  return PACKAGE_CATALOG.find((p) => p.id === id) ?? ALL_IN_ONE_PACKAGE;
}

export function getSingleModulesCombinedPrice(cycle: BillingCycle): number {
  return SINGLE_MODULE_PACKAGES.reduce((sum, pkg) => sum + pkg.prices[cycle], 0);
}

export function getAllInOneSavingsPercent(cycle: BillingCycle): number {
  const combined = getSingleModulesCombinedPrice(cycle);
  const bundled = ALL_IN_ONE_PACKAGE.prices[cycle];
  return Math.round(((combined - bundled) / combined) * 100);
}

export function formatRupiah(amount: number): string {
  return `Rp${amount.toLocaleString('id-ID')}`;
}

export const ADMIN_WHATSAPP_DISPLAY = '0812-9204-3584';
export const ADMIN_WHATSAPP_NUMBER = '6281292043584';

const PACKAGE_TEMPLATE_INTRO: Record<PackageId, string> = {
  all: 'Halo Admin Rintik Lab, saya ingin memesan *Paket All-in-One (Semua Materi)*:',
  math: 'Halo Admin Rintik Lab, saya ingin memesan *Paket Matematika Saja*:',
  reading: 'Halo Admin Rintik Lab, saya ingin memesan *Paket Membaca (Phonics) Saja*:',
  iqro: 'Halo Admin Rintik Lab, saya ingin memesan *Paket Iqro & Hijaiyah Saja*:',
};

const PACKAGE_TEMPLATE_SCOPE: Record<PackageId, string> = {
  all: 'Matematika (TK A–SD 1) + Membaca (Jilid 1–8) + Iqro (1–6)',
  math: 'Matematika TK A, TK B, & SD Kelas 1 (36 unit · 180 kartu)',
  reading: 'Belajar Membaca Phonics Jilid 1–8 (96 kartu)',
  iqro: 'Belajar Iqro 1–6 + Papan 28 Huruf Hijaiyah (72 kartu)',
};

export function buildOrderMessage(params: {
  packageItem: PackageCatalogItem;
  cycle: BillingCycle;
  email?: string | null;
  extraChildren?: number;
}): string {
  const extra = Math.max(0, Math.min(4, params.extraChildren ?? 0));
  const basePrice = params.packageItem.prices[params.cycle];
  const extraPrice = extra * EXTRA_CHILD_PRICE;
  const total = basePrice + extraPrice;
  const cycleInfo = BILLING_CYCLE_LABELS[params.cycle];
  const lines = [
    PACKAGE_TEMPLATE_INTRO[params.packageItem.id],
    '',
    `• Paket: ${params.packageItem.title}`,
    `• Materi: ${PACKAGE_TEMPLATE_SCOPE[params.packageItem.id]}`,
    `• Durasi: ${cycleInfo.label} (${formatRupiah(basePrice)})`,
  ];
  if (extra > 0) {
    lines.push(`• Tambah slot anak: +${extra} anak (${formatRupiah(extraPrice)})`);
  }
  lines.push(`• Total: *${formatRupiah(total)}*`);
  lines.push(`• Email akun Rintik Lab: ${params.email || '(tulis email akun Anda)'}`);
  lines.push('');
  lines.push('Mohon info pembayaran (transfer/QRIS) dan aktivasi akun. Terima kasih!');
  return lines.join('\n');
}

export function buildWhatsAppOrderUrl(message: string): string {
  return `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
