import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Check,
  ChevronDown,
  Crown,
  Download,
  ExternalLink,
  Languages,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { APP_IMAGES } from '../data/assets';
import {
  ADMIN_WHATSAPP_DISPLAY,
  ALL_IN_ONE_PACKAGE,
  BILLING_CYCLE_LABELS,
  BillingCycle,
  EXTRA_CHILD_PRICE,
  formatRupiah,
  getAllInOneSavingsPercent,
  getSingleModulesCombinedPrice,
  PackageId,
  SINGLE_MODULE_PACKAGES,
} from '../data/packages';
import { NavTab } from '../types/math';
import { BrandLogo } from './BrandLogo';
import { IqroArabicIcon } from './IqroArabicIcon';
import { PackageOrderModal } from './PackageOrderModal';
import { PWAInstallButton } from './PWAInstallButton';

interface LandingPageProps {
  isSignedIn: boolean;
  userEmail?: string | null;
  activeChildName?: string;
  onEnterApp: (initialTab?: NavTab) => void;
  onOpenAuth: () => void;
  onOpenLegal: (mode: 'privacy' | 'terms') => void;
  englishUrl?: string | null;
}

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel: string;
  fallbackClassName: string;
  fallbackIcon: 'hero' | 'math' | 'reading' | 'iqro' | 'mascot';
}

function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  fallbackClassName,
  fallbackIcon,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 p-6 text-center ${fallbackClassName} ${className}`}
        role="img"
        aria-label={alt}
      >
        {fallbackIcon === 'math' && <Calculator className="w-10 h-10 opacity-70" />}
        {fallbackIcon === 'reading' && <BookOpen className="w-10 h-10 opacity-70" />}
        {fallbackIcon === 'iqro' && <IqroArabicIcon className="w-10 h-10 opacity-70" />}
        {(fallbackIcon === 'hero' || fallbackIcon === 'mascot') && (
          <Users className="w-10 h-10 opacity-70" />
        )}
        <span className="font-display font-bold text-sm opacity-80">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

const FAQ_ITEMS = [
  {
    q: 'Apakah anak bisa mencoba gratis sebelum berlangganan?',
    a: 'Bisa. Cukup masuk dengan akun Google atau email (gratis, tanpa kartu kredit) untuk langsung mencoba unit awal Matematika TK A–SD 1, Membaca Jilid 1, dan Iqro 1. Profil nama anak serta progres belajarnya langsung tersimpan aman.',
  },
  {
    q: 'Bagaimana jika di rumah ada dua atau lebih anak?',
    a: 'Setiap akun sudah termasuk 1 profil anak pertama gratis. Jika ingin menambahkan anak ke-2 hingga ke-5 dengan nama panggilan, progres, XP, dan rapor yang terpisah, Anda dapat membeli slot tambahan melalui admin.',
  },
  {
    q: 'Apakah satu akun bisa dipakai di HP dan tablet?',
    a: 'Bisa, satu akun aktif hingga 4 perangkat secara bersamaan. Jika ingin berpindah ke perangkat ke-5, orang tua dapat mengeluarkan salah satu perangkat lama langsung dari menu akun tanpa perlu menghubungi admin.',
  },
  {
    q: 'Bagaimana cara membeli Paket All-in-One atau paket satuan?',
    a: `Klik tombol "Beli Paket All-in-One" atau pilih salah satu paket satuan di katalog. Pilih durasi (Bulanan, Tahunan, atau Seumur Hidup), lalu ketuk "Pesan via WhatsApp" (${ADMIN_WHATSAPP_DISPLAY}) — format pesanan sesuai paket sudah terisi otomatis.`,
  },
];

export function LandingPage({
  isSignedIn,
  userEmail,
  activeChildName,
  onEnterApp,
  onOpenAuth,
  onOpenLegal,
  englishUrl,
}: LandingPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('yearly');
  const [orderPackageId, setOrderPackageId] = useState<PackageId | null>(null);

  const cycleInfo = BILLING_CYCLE_LABELS[billingCycle];
  const combinedSinglePrice = getSingleModulesCombinedPrice(billingCycle);
  const allInOneSavingsPct = getAllInOneSavingsPercent(billingCycle);

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F6F9FC] text-slate-800 flex flex-col">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-gradient-to-r from-white/95 via-white/95 to-amber-50/70 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
          <a
            href="#beranda"
            aria-label="Rintik Lab : Fondasi"
            className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-md"
          >
            <BrandLogo size="md" label="RINTIK FONDASI" colorful showMascot />
          </a>

          <nav
            className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600"
            aria-label="Navigasi landing"
          >
            <a
              href="#kurikulum"
              className="hover:text-sky-700 transition-colors whitespace-nowrap shrink-0"
            >
              Kurikulum
            </a>
            <a
              href="#pantau"
              className="hover:text-sky-700 transition-colors whitespace-nowrap shrink-0"
            >
              Pantau Anak
            </a>
            <a
              href="#paket"
              className="hover:text-sky-700 transition-colors whitespace-nowrap shrink-0"
            >
              Paket
            </a>
            <a
              href="#faq"
              className="hover:text-sky-700 transition-colors whitespace-nowrap shrink-0"
            >
              Tanya Jawab
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onEnterApp('path')}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-display font-bold text-sm btn-tactile cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
            >
              {isSignedIn ? 'Masuk Aplikasi' : 'Mulai Gratis'}
            </button>
          </div>
        </div>
      </header>

      <main id="beranda" className="flex-1">
        {/* Hero Split */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-12 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)] gap-10 lg:gap-12 items-stretch">
            <div className="flex flex-col justify-center">
              <div className="text-xs sm:text-sm font-semibold text-sky-700 mb-4 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>Rintik : Lab</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>TK A</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>TK B</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>SD Kelas 1</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>Membaca</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>Iqro 1–6</span>
              </div>

              <h1
                className="font-display font-bold text-slate-900 tracking-tight leading-[1.12] text-balance"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.5rem)' }}
              >
                Rintik Lab : Fondasi untuk berhitung, membaca, dan mengaji.
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Dirancang bertahap dengan latihan visual, panduan suara Indonesia dan Arab, serta
                profil terpisah untuk setiap anak lengkap dengan rapor pencapaian yang siap
                dibagikan ke keluarga.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onEnterApp('path')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-display font-bold text-base btn-tactile cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
                >
                  <span>
                    {isSignedIn && activeChildName
                      ? `Lanjutkan Belajar ${activeChildName}`
                      : isSignedIn
                      ? 'Lanjut ke Aplikasi'
                      : 'Mulai Belajar Gratis'}
                  </span>
                  <ArrowRight className="w-5 h-5" />
                </button>

                {!isSignedIn ? (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="inline-flex items-center justify-center px-5 py-3.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  >
                    Masuk / Daftar Akun
                  </button>
                ) : (
                  <a
                    href="#kurikulum"
                    className="inline-flex items-center justify-center px-5 py-3.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-display font-bold text-sm transition-colors whitespace-nowrap shrink-0"
                  >
                    Lihat Kurikulum
                  </a>
                )}
              </div>

              <div className="mt-6 text-xs sm:text-sm text-slate-500 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span>Gratis dicoba (cukup masuk email)</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>Tanpa iklan</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>Aktif di HP, tablet, dan laptop</span>
              </div>

              <div className="mt-5">
                <PWAInstallButton variant="hero" />
              </div>
            </div>

            <div className="relative rounded-3xl overflow-hidden border border-slate-200 bg-white min-h-[260px] sm:min-h-[340px]">
              <SafeImage
                src={APP_IMAGES.heroLanding}
                alt="Anak Indonesia belajar berhitung, membaca, dan mengaji bersama menggunakan tablet di meja belajar terang"
                fallbackLabel="Rintik Lab : Fondasi — Belajar Interaktif Anak"
                fallbackClassName="bg-sky-50 text-sky-700"
                fallbackIcon="hero"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </section>

        {/* Full-Width 4-Column Curriculum Summary Strip */}
        <section className="bg-white border-y border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-2 lg:grid-cols-4 gap-y-6 gap-x-8">
            <div>
              <div className="font-display font-bold text-2xl sm:text-3xl text-slate-900 tabular-nums">
                36 Unit
              </div>
              <div className="mt-1 text-sm text-slate-500">
                Matematika TK A, TK B, dan SD 1 (180 kartu)
              </div>
            </div>
            <div>
              <div className="font-display font-bold text-2xl sm:text-3xl text-slate-900 tabular-nums">
                8 Jilid
              </div>
              <div className="mt-1 text-sm text-slate-500">
                Belajar Membaca bertahap (96 kartu)
              </div>
            </div>
            <div>
              <div className="font-display font-bold text-2xl sm:text-3xl text-slate-900 tabular-nums">
                6 Jilid
              </div>
              <div className="mt-1 text-sm text-slate-500">
                Iqro 1–6 dan papan 28 huruf Hijaiyah
              </div>
            </div>
            <div>
              <div className="font-display font-bold text-2xl sm:text-3xl text-slate-900 tabular-nums">
                1 + 4 Slot
              </div>
              <div className="mt-1 text-sm text-slate-500">
                1 anak gratis, bisa tambah hingga 5 profil terpisah
              </div>
            </div>
          </div>
        </section>

        {/* Curriculum Asymmetric Bento Section */}
        <section id="kurikulum" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="max-w-2xl mb-10">
            <div className="text-xs font-semibold text-sky-700 mb-2">Kurikulum Terstruktur</div>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-slate-900 tracking-tight text-balance">
              Tiga jalur belajar dalam satu tempat yang rapi.
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Setiap jalur disusun dari tingkat pengenalan hingga mahir agar anak belajar sesuai
              kecepatannya sendiri tanpa merasa kewalahan.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Lead Card (Span 2 on desktop) */}
            <article className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] items-stretch">
              <div className="bg-sky-50 min-h-[220px] md:min-h-[290px] overflow-hidden">
                <SafeImage
                  src={APP_IMAGES.trackTka}
                  alt="Ilustrasi jalur belajar matematika TK A di taman angka yang ceria"
                  fallbackLabel="Jalur Matematika TK A – SD 1"
                  fallbackClassName="bg-sky-50 text-sky-700"
                  fallbackIcon="math"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div>
                  <div className="text-xs font-semibold text-slate-500 flex items-center gap-2">
                    <span>01. Matematika</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">180 Kartu · 1.440 Soal</span>
                  </div>
                  <h3 className="mt-2 font-display font-bold text-2xl sm:text-3xl text-slate-900">
                    Dari berhitung gambar sampai soal cerita SD 1.
                  </h3>
                  <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                    Mencakup jenjang TK A, TK B, dan SD Kelas 1: mengenal angka, menghitung benda,
                    penjumlahan dan pengurangan visual, bentuk geometri, membaca jam, serta uang
                    rupiah.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
                  <span className="text-xs font-semibold text-slate-500">
                    Gratis: Unit 1–2 tiap jenjang
                  </span>
                  <button
                    type="button"
                    onClick={() => onEnterApp('path')}
                    className="inline-flex items-center gap-1.5 text-sm font-display font-bold text-sky-700 hover:text-sky-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Coba Matematika
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>

            {/* Membaca Card */}
            <article className="bg-white border border-slate-200 rounded-3xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-teal-50 overflow-hidden">
                <SafeImage
                  src={APP_IMAGES.landingReading}
                  alt="Ilustrasi kartu huruf, balok kayu, dan buku cerita bergambar untuk belajar membaca"
                  fallbackLabel="Belajar Membaca Jilid 1–8"
                  fallbackClassName="bg-teal-50 text-teal-700"
                  fallbackIcon="reading"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                <div>
                  <div className="text-xs font-semibold text-slate-500 flex items-center gap-2">
                    <span>02. Belajar Membaca</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Jilid 1–8 · 96 Kartu</span>
                  </div>
                  <h3 className="mt-2 font-display font-bold text-xl sm:text-2xl text-slate-900">
                    Mengeja suku kata hingga membaca kalimat lancar.
                  </h3>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                    Disusun bertahap dengan metode phonics: huruf vokal, suku kata terbuka, huruf
                    mati, digraf, hingga cerita pendek dengan panduan suara bahasa Indonesia.
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
                  <span className="text-xs font-semibold text-slate-500">Gratis: Jilid 1</span>
                  <button
                    type="button"
                    onClick={() => onEnterApp('reading')}
                    className="inline-flex items-center gap-1.5 text-sm font-display font-bold text-teal-700 hover:text-teal-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Coba Membaca
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>

            {/* Iqro Card */}
            <article className="bg-white border border-slate-200 rounded-3xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-emerald-50 overflow-hidden">
                <SafeImage
                  src={APP_IMAGES.landingIqro}
                  alt="Ilustrasi rehal kayu dengan buku mengaji hijau zamrud di ruang belajar yang tenang"
                  fallbackLabel="Belajar Iqro 1–6"
                  fallbackClassName="bg-emerald-50 text-emerald-700"
                  fallbackIcon="iqro"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                <div>
                  <div className="text-xs font-semibold text-slate-500 flex items-center gap-2">
                    <span>03. Belajar Iqro</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Iqro 1–6 · 72 Kartu</span>
                  </div>
                  <h3 className="mt-2 font-display font-bold text-xl sm:text-2xl text-slate-900">
                    Kenal huruf Hijaiyah dan latihan bacaan bertahap.
                  </h3>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                    Lengkap dengan papan 28 huruf Hijaiyah interaktif, tampilan kanan-ke-kiri
                    (RTL) yang jelas, serta audio pelafalan bahasa Arab dari Iqro 1 sampai 6.
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
                  <span className="text-xs font-semibold text-slate-500">Gratis: Iqro 1</span>
                  <button
                    type="button"
                    onClick={() => onEnterApp('iqro')}
                    className="inline-flex items-center gap-1.5 text-sm font-display font-bold text-emerald-700 hover:text-emerald-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Coba Iqro
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* Parent Monitoring & Multi-Child Section */}
        <section id="pantau" className="bg-white border-y border-slate-200 py-16 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] gap-10 lg:gap-14 items-center">
            <div>
              <div className="text-xs font-semibold text-sky-700 mb-2">Untuk Orang Tua</div>
              <h2 className="font-display font-bold text-3xl sm:text-4xl text-slate-900 tracking-tight text-balance">
                Pantau perkembangan tiap anak tanpa bercampur.
              </h2>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                Selesai bermain sambil belajar, orang tua bisa langsung melihat bagian mana yang
                sudah dikuasai dan membagikan rapor pencapaian sebagai gambar.
              </p>

              <dl className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
                <div className="py-4 flex items-start gap-4">
                  <dt className="font-display font-bold text-sm text-sky-700 tabular-nums shrink-0 pt-0.5">
                    01
                  </dt>
                  <dd>
                    <div className="font-display font-bold text-base text-slate-900">
                      Sapaan dengan nama panggilan anak
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      Setelah masuk, orang tua mengisi nama panggilan agar halaman belajar dan rapor
                      terasa akrab untuk si kecil.
                    </p>
                  </dd>
                </div>
                <div className="py-4 flex items-start gap-4">
                  <dt className="font-display font-bold text-sm text-sky-700 tabular-nums shrink-0 pt-0.5">
                    02
                  </dt>
                  <dd>
                    <div className="font-display font-bold text-base text-slate-900">
                      Tambah profil anak hingga 5 slot terpisah
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      Setiap akun termasuk 1 anak pertama. Jika butuh profil kakak atau adik,
                      tambahkan slot berbayar lewat admin dengan progres masing-masing.
                    </p>
                  </dd>
                </div>
                <div className="py-4 flex items-start gap-4">
                  <dt className="font-display font-bold text-sm text-sky-700 tabular-nums shrink-0 pt-0.5">
                    03
                  </dt>
                  <dd>
                    <div className="font-display font-bold text-base text-slate-900">
                      Ekspor rapor menjadi gambar PNG
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      Unduh atau bagikan kartu rapor pencapaian anak langsung ke WhatsApp keluarga
                      dengan satu ketukan.
                    </p>
                  </dd>
                </div>
                <div className="py-4 flex items-start gap-4">
                  <dt className="font-display font-bold text-sm text-sky-700 tabular-nums shrink-0 pt-0.5">
                    04
                  </dt>
                  <dd>
                    <div className="font-display font-bold text-base text-slate-900">
                      Batas 4 perangkat yang bisa diatur sendiri
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      Akun keluarga tetap aman. Saat ganti HP atau tablet, perangkat lama bisa
                      dikeluarkan langsung dari menu akun.
                    </p>
                  </dd>
                </div>
              </dl>
            </div>

            {/* Clean Typographic Sample Report Card Preview (No fake telemetry / pills) */}
            <div className="bg-[#F6F9FC] border border-slate-200 rounded-3xl p-6 sm:p-8">
              <div className="text-xs font-semibold text-slate-500 mb-4">
                Contoh tampilan rapor anak
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-sky-100 text-sky-700 font-display font-bold text-base flex items-center justify-center shrink-0">
                      AN
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-bold text-lg text-slate-900 truncate">
                        Rapor Aisyah
                      </div>
                      <div className="text-xs text-slate-500">Jenjang aktif: TK B</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-display font-bold text-lg text-amber-600 tabular-nums">
                      340 XP
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">Streak 5 hari</div>
                  </div>
                </div>

                <div className="space-y-3.5 text-sm">
                  <div>
                    <div className="flex items-center justify-between font-semibold text-slate-700 mb-1.5">
                      <span>Matematika (TK A–SD 1)</span>
                      <span className="tabular-nums text-sky-700">12 / 180 kartu</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full w-[38%] rounded-full bg-sky-500" />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between font-semibold text-slate-700 mb-1.5">
                      <span>Membaca Phonics (Jilid 1–8)</span>
                      <span className="tabular-nums text-teal-700">9 / 96 kartu</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full w-[28%] rounded-full bg-teal-500" />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between font-semibold text-slate-700 mb-1.5">
                      <span>Iqro &amp; Hijaiyah (Iqro 1–6)</span>
                      <span className="tabular-nums text-emerald-700">8 / 72 kartu</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full w-[32%] rounded-full bg-emerald-500" />
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
                    <Download className="w-3.5 h-3.5" />
                    Format ekspor: Gambar PNG 1080×1350
                  </span>
                  <span className="font-arabic text-base text-emerald-700" dir="rtl">
                    مَا شَاءَ اللّٰهُ
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Package Catalog Section */}
        <section id="paket" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <div className="text-xs font-semibold text-sky-700 mb-2">Katalog Paket Belajar</div>
              <h2 className="font-display font-bold text-3xl sm:text-4xl text-slate-900 tracking-tight text-balance">
                Pilih satu materi saja atau langsung semua lebih hemat.
              </h2>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                Sesuaikan dengan kebutuhan si kecil hari ini—fokus Matematika, Membaca, Iqro, atau
                langsung ambil <strong>Paket All-in-One</strong> untuk seluruh kurikulum.
              </p>
            </div>

            {/* Interactive Duration Switcher */}
            <div
              className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl self-start md:self-auto shrink-0"
              role="group"
              aria-label="Pilih durasi langganan"
            >
              {(['monthly', 'yearly', 'lifetime'] as BillingCycle[]).map((cycle) => {
                const active = billingCycle === cycle;
                return (
                  <button
                    key={cycle}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setBillingCycle(cycle)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {BILLING_CYCLE_LABELS[cycle].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Featured Focal Anchor: All-in-One Bundle */}
          <article className="bg-white border-2 border-sky-400 rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)] gap-8 items-center">
            <div className="space-y-4">
              <div className="text-xs font-semibold text-sky-700 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5 text-amber-500" />
                  Rekomendasi Paling Hemat
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>{ALL_IN_ONE_PACKAGE.cardSummary}</span>
              </div>

              <h3 className="font-display font-bold text-2xl sm:text-3xl text-slate-900">
                {ALL_IN_ONE_PACKAGE.title} — Semua Materi Sekaligus
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                {ALL_IN_ONE_PACKAGE.tagline} Cocok jika anak ingin belajar berhitung, membaca, dan
                mengaji sekaligus tanpa perlu membeli terpisah.
              </p>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 pt-2 text-sm text-slate-700">
                {ALL_IN_ONE_PACKAGE.features.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#F6F9FC] border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="line-through tabular-nums">
                    {formatRupiah(combinedSinglePrice)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-emerald-700">
                    Hemat {allInOneSavingsPct}%
                  </span>
                </div>
                <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                  <span className="font-display font-bold text-3xl sm:text-4xl text-slate-900 tabular-nums">
                    {formatRupiah(ALL_IN_ONE_PACKAGE.prices[billingCycle])}
                  </span>
                  <span className="text-sm font-semibold text-slate-500">{cycleInfo.suffix}</span>
                </div>
                <div className="mt-1 text-xs text-slate-500">{cycleInfo.note}</div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setOrderPackageId('all')}
                  className="w-full py-3.5 px-5 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-display font-bold text-sm sm:text-base btn-tactile cursor-pointer whitespace-nowrap"
                >
                  Beli Paket All-in-One
                </button>
                <a
                  href="#cara-beli"
                  className="block text-center text-xs font-semibold text-sky-700 hover:underline"
                >
                  Lihat langkah pembelian All-in-One
                </a>
              </div>
            </div>
          </article>

          {/* 3 Single-Subject Packages */}
          <div className="space-y-4">
            <div className="text-xs font-semibold text-slate-500">
              Atau pilih fokus 1 materi saja sesuai kebutuhan anak:
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
              {SINGLE_MODULE_PACKAGES.map((pkg) => (
                <article
                  key={pkg.id}
                  className="bg-white border border-slate-200 rounded-3xl p-6 flex flex-col justify-between gap-6"
                >
                  <div className="space-y-4">
                    <div>
                      <div className={`text-xs font-semibold ${pkg.accentText}`}>
                        {pkg.cardSummary}
                      </div>
                      <h3 className="mt-1 font-display font-bold text-xl text-slate-900">
                        {pkg.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{pkg.tagline}</p>
                    </div>

                    <div className="py-3 border-y border-slate-100">
                      <div className="flex items-baseline gap-1.5 flex-wrap">
                        <span className="font-display font-bold text-2xl text-slate-900 tabular-nums">
                          {formatRupiah(pkg.prices[billingCycle])}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">
                          {cycleInfo.suffix}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{pkg.freePreviewNote}</div>
                    </div>

                    <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
                      {pkg.features.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => setOrderPackageId(pkg.id)}
                    className={`w-full py-2.5 px-4 rounded-xl border-b-4 text-white font-display font-bold text-sm btn-tactile cursor-pointer whitespace-nowrap ${pkg.buttonBg} ${pkg.buttonBorder}`}
                  >
                    Pilih {pkg.shortTitle}
                  </button>
                </article>
              ))}
            </div>
          </div>

          {/* 3-Step Guide: How to buy All-in-One */}
          <div
            id="cara-beli"
            className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-sky-700 mb-1">
                  Panduan Pembelian
                </div>
                <h3 className="font-display font-bold text-2xl text-slate-900">
                  Cara membeli Paket All-in-One
                </h3>
              </div>
              <span className="text-xs text-slate-500">
                Tambah slot anak ke-2 s/d ke-5: {formatRupiah(EXTRA_CHILD_PRICE)}/anak (sekali bayar)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <div className="font-display font-bold text-sm text-sky-700 tabular-nums">
                  01. Pilih Paket &amp; Durasi
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Klik <strong>Beli Paket All-in-One</strong>, pilih durasi Bulanan, Tahunan, atau
                  Seumur Hidup. Anda juga bisa menambahkan slot profil anak jika lebih dari satu.
                </p>
              </div>
              <div className="space-y-2">
                <div className="font-display font-bold text-sm text-sky-700 tabular-nums">
                  02. Hubungi WhatsApp Admin
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Ketuk <strong>Pesan via WhatsApp</strong> ({ADMIN_WHATSAPP_DISPLAY}). Template
                  pesan pesanan sesuai jenis paket, durasi, dan email akun Anda sudah terisi
                  otomatis.
                </p>
              </div>
              <div className="space-y-2">
                <div className="font-display font-bold text-sm text-sky-700 tabular-nums">
                  03. Langsung Aktif Semua
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Setelah konfirmasi, admin mengaktifkan akses pada email Anda. Seluruh 348 kartu
                  Matematika, Membaca, dan Iqro langsung terbuka otomatis.
                </p>
              </div>
            </div>

            <div className="pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Belum siap berlangganan? Coba gratis dulu (Unit 1–2 Matematika, Jilid 1 Membaca,
                  dan Iqro 1) cukup dengan masuk email.
                </span>
              </div>

              <button
                type="button"
                onClick={() => onEnterApp('path')}
                className="text-xs font-display font-bold text-sky-700 hover:text-sky-600 underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
              >
                Mulai Coba Gratis
              </button>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="bg-white border-t border-slate-200 py-16 sm:py-20">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-10">
              <div className="text-xs font-semibold text-sky-700 mb-2">Tanya Jawab</div>
              <h2 className="font-display font-bold text-3xl text-slate-900 tracking-tight">
                Pertanyaan yang sering ditanyakan orang tua
              </h2>
            </div>

            <div className="divide-y divide-slate-200 border-y border-slate-200">
              {FAQ_ITEMS.map((item, idx) => {
                const expanded = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(expanded ? null : idx)}
                      aria-expanded={expanded}
                      className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                    >
                      <span className="font-display font-bold text-base sm:text-lg text-slate-900 group-hover:text-sky-700 transition-colors">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                          expanded ? 'rotate-180 text-sky-600' : ''
                        }`}
                      />
                    </button>
                    {expanded && (
                      <p className="pb-5 text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Closing Call To Action */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="bg-sky-50 border border-sky-200 rounded-3xl px-6 py-12 sm:p-14 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
              <div className="w-24 h-24 rounded-2xl overflow-hidden bg-white border border-sky-200 shrink-0">
                <SafeImage
                  src={APP_IMAGES.taroCheer}
                  alt="Maskot ceria Rintik Lab : Fondasi menyambut anak belajar"
                  fallbackLabel="Rintik Lab : Fondasi"
                  fallbackClassName="bg-sky-100 text-sky-700"
                  fallbackIcon="mascot"
                  className="w-full h-full object-contain p-1"
                />
              </div>
              <div>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 text-balance">
                  Siap menemani waktu belajar si kecil hari ini?
                </h2>
                <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-lg">
                  Mulai dari satu kartu singkat 3 menit. Masuk gratis dengan Google atau email untuk langsung mencoba.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => onEnterApp('path')}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-display font-bold text-base btn-tactile cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{isSignedIn ? 'Masuk ke Aplikasi' : 'Mulai Belajar'}</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </section>

        {/* External Shortcut Section: Rintik Lab Bahasa Inggris (managed in Admin Panel) */}
        {englishUrl && (
          <section id="bahasa-inggris" className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
            <div className="bg-white border border-indigo-200 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0">
                  <Languages className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-indigo-700">
                    Aplikasi lain · Rintik : Lab
                  </div>
                  <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900">
                    Rintik Lab Bahasa Inggris
                  </h2>
                  <p className="text-sm text-slate-600 max-w-xl leading-relaxed">
                    Buka aplikasi terpisah Rintik Lab Bahasa Inggris untuk latihan kosakata harian, pengucapan suara, dan kuis interaktif.
                  </p>
                </div>
              </div>

              <a
                href={englishUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 border-b-4 border-indigo-800 text-white font-display font-bold text-sm btn-tactile cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Buka Bahasa Inggris</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </section>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <BrandLogo size="sm" label="RINTIK FONDASI" colorful showMascot />
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="text-xs">Bagian dari Rintik : Lab · © 2026</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-semibold text-slate-500">
            <a href="#kurikulum" className="hover:text-slate-900 transition-colors whitespace-nowrap">
              Kurikulum
            </a>
            <a href="#pantau" className="hover:text-slate-900 transition-colors whitespace-nowrap">
              Pantau Anak
            </a>
            <a href="#paket" className="hover:text-slate-900 transition-colors whitespace-nowrap">
              Paket
            </a>
            {englishUrl && (
              <a
                href={englishUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-indigo-700 hover:text-indigo-900 transition-colors whitespace-nowrap"
              >
                <span>B. Inggris</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
            >
              Kebijakan Privasi
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
            >
              Syarat &amp; Ketentuan
            </button>
          </div>
        </div>
      </footer>

      {orderPackageId && (
        <PackageOrderModal
          initialPackageId={orderPackageId}
          initialCycle={billingCycle}
          userEmail={userEmail}
          onClose={() => setOrderPackageId(null)}
          onOpenAuth={onOpenAuth}
        />
      )}
    </div>
  );
}
